import os
import io
import base64
import numpy as np
import pandas as pd
import joblib

from fastapi import FastAPI
from pydantic import BaseModel

import shap
import matplotlib
matplotlib.use("Agg")  # IMPORTANT for server environments (no GUI)
import matplotlib.pyplot as plt


# =====================================================
# Paths
# =====================================================
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(BASE_DIR, "models")
DATA_DIR = os.path.join(BASE_DIR, "DATASET")

DIABETES_MODEL_PATH = os.path.join(MODEL_DIR, "diabetes_model.pkl")
HEART_MODEL_PATH = os.path.join(MODEL_DIR, "heart_model.pkl")
PARKINSON_MODEL_PATH = os.path.join(MODEL_DIR, "parkinson_model.pkl")

DIABETES_CSV = os.path.join(DATA_DIR, "diabetes.csv")
HEART_CSV = os.path.join(DATA_DIR, "heart_cleveland_upload.csv")
PARKINSON_CSV = os.path.join(DATA_DIR, "parkinsons.data")


# =====================================================
# Load primary models (pipelines)
# (These are the pipelines you saved from train_all_models.py)
# =====================================================
diabetes_model = joblib.load(DIABETES_MODEL_PATH)
heart_model = joblib.load(HEART_MODEL_PATH)
parkinson_model = joblib.load(PARKINSON_MODEL_PATH)


# =====================================================
# Prepare SHAP background data (small sample for speed)
# =====================================================
def load_background_data():
    # Diabetes background
    dia_df = pd.read_csv(DIABETES_CSV)
    dia_X = dia_df.drop(columns=["Outcome"])
    dia_bg = dia_X.sample(min(80, len(dia_X)), random_state=42)

    # Heart background
    heart_df = pd.read_csv(HEART_CSV)
    heart_X = heart_df.drop(columns=["condition"])
    heart_bg = heart_X.sample(min(60, len(heart_X)), random_state=42)

    # Parkinson background
    park_df = pd.read_csv(PARKINSON_CSV)
    if "name" in park_df.columns:
        park_df = park_df.drop(columns=["name"])
    park_X = park_df.drop(columns=["status"])
    park_bg = park_X.sample(min(80, len(park_X)), random_state=42)

    return dia_bg, heart_bg, park_bg


DIABETES_BG_DF, HEART_BG_DF, PARKINSON_BG_DF = load_background_data()


# =====================================================
# Helpers: Secondary Rule Engines (from your tables)
# =====================================================
def diabetes_secondary_rule(fbs: float, hba1c: float) -> str:
    # NOTE: order matters. High Stroke Risk should be checked first.
    if fbs >= 180 and hba1c >= 7.5:
        return "High Stroke Risk (Secondary Disease)"
    if fbs < 100 and hba1c < 5.7:
        return "Normal"
    if 100 <= fbs <= 125 and 5.7 <= hba1c <= 6.4:
        return "Pre Diabetes"
    if fbs >= 126 and hba1c >= 6.5:
        return "Diabetes Detected"
    return "Moderate Risk"


def heart_secondary_rule(bp_sys: float, bp_dia: float, ldl: float) -> str:
    if bp_sys >= 160 and bp_dia >= 100 and ldl >= 190:
        return "High Kidney Disease Risk (Secondary Disease)"
    if bp_sys < 120 and bp_dia < 80 and ldl < 100:
        return "Normal"
    if 120 <= bp_sys <= 139 and 80 <= bp_dia <= 89 and ldl >= 100:
        return "Heart Disease Risk"
    if bp_sys >= 140 and bp_dia >= 90 and ldl >= 160:
        return "Heart Disease Detected"
    return "Moderate Risk"


def parkinson_secondary_rule(motor: str, mmse: float) -> str:
    motor = motor.strip().lower()
    if motor == "mild" and mmse >= 27:
        return "Normal"
    if motor == "moderate" and 24 <= mmse <= 26:
        return "Parkinson"
    if motor == "severe" and 20 <= mmse <= 23:
        return "Parkinson with Cognitive Decline"
    if motor in ["very severe", "verysevere"] and mmse < 20:
        return "High Dementia Risk (Secondary Disease)"
    return "Moderate Risk"


# =====================================================
# Helpers: SHAP
# =====================================================
def _plot_to_base64_png() -> str:
    """Convert current matplotlib figure to base64 PNG string."""
    buf = io.BytesIO()
    plt.tight_layout()
    plt.savefig(buf, format="png", dpi=150)
    plt.close()
    buf.seek(0)
    return base64.b64encode(buf.read()).decode("utf-8")


def shap_explain_pipeline_lr(pipeline, x_row_df: pd.DataFrame, bg_df: pd.DataFrame):
    """
    Fast SHAP for LogisticRegression pipelines:
    - pipeline is sklearn Pipeline: imputer -> scaler -> LogisticRegression
    """
    # Separate preprocessor and estimator
    pre = pipeline[:-1]
    clf = pipeline[-1]

    # Transform background + row
    bg_t = pre.transform(bg_df)
    x_t = pre.transform(x_row_df)

    # LinearExplainer works best for linear models
    explainer = shap.LinearExplainer(clf, bg_t, feature_perturbation="interventional")
    shap_values = explainer.shap_values(x_t)  # for binary, returns array shape (1, n_features)

    # Build top features
    feature_names = list(x_row_df.columns)
    impacts = shap_values[0]
    pairs = list(zip(feature_names, impacts))
    pairs.sort(key=lambda p: abs(p[1]), reverse=True)
    top = [{"feature": f, "impact": float(v)} for f, v in pairs[:8]]

    # Plot (bar plot for 1 row)
    plt.figure()
    shap.plots.bar(
        shap.Explanation(values=impacts, feature_names=feature_names),
        show=False,
        max_display=10
    )
    img_b64 = _plot_to_base64_png()

    return top, img_b64


def shap_explain_pipeline_svm_kernel(pipeline, x_row_df: pd.DataFrame, bg_df: pd.DataFrame):
    """
    SHAP for SVM RBF (probability=True) using KernelExplainer:
    - Slower than LR SHAP.
    - We keep background small for speed.
    """
    pre = pipeline[:-1]
    clf = pipeline[-1]

    bg_small = bg_df.sample(min(40, len(bg_df)), random_state=7)
    bg_t = pre.transform(bg_small)
    x_t = pre.transform(x_row_df)

    # function that returns probability of class 1
    def f(X):
        return clf.predict_proba(X)[:, 1]

    # KernelExplainer
    explainer = shap.KernelExplainer(f, bg_t)
    shap_vals = explainer.shap_values(x_t, nsamples=200)  # nsamples controls speed
    impacts = shap_vals[0]  # (n_features,)

    feature_names = list(x_row_df.columns)
    pairs = list(zip(feature_names, impacts))
    pairs.sort(key=lambda p: abs(p[1]), reverse=True)
    top = [{"feature": f, "impact": float(v)} for f, v in pairs[:8]]

    plt.figure()
    shap.plots.bar(
        shap.Explanation(values=impacts, feature_names=feature_names),
        show=False,
        max_display=10
    )
    img_b64 = _plot_to_base64_png()

    return top, img_b64


# =====================================================
# API Schemas (Inputs)
# =====================================================
class DiabetesInput(BaseModel):
    # Primary model fields (match diabetes.csv minus Outcome)
    Pregnancies: float
    Glucose: float
    BloodPressure: float
    SkinThickness: float
    Insulin: float
    BMI: float
    DiabetesPedigreeFunction: float
    Age: float

    # Secondary rule fields (your table)
    FBS: float
    HbA1c: float


class HeartInput(BaseModel):
    # Primary model fields (match heart dataset minus condition)
    age: float
    sex: int
    cp: int
    trestbps: float
    chol: float
    fbs: int
    restecg: int
    thalach: float
    exang: int
    oldpeak: float
    slope: int
    ca: int
    thal: int

    # Secondary rule fields
    bp_sys: float
    bp_dia: float
    ldl: float


class ParkinsonInput(BaseModel):
    # Primary model fields (match parkinsons.data minus name/status)
    MDVP_Fo_Hz: float
    MDVP_Fhi_Hz: float
    MDVP_Flo_Hz: float
    MDVP_Jitter_percent: float
    MDVP_Jitter_Abs: float
    MDVP_RAP: float
    MDVP_PPQ: float
    Jitter_DDP: float
    MDVP_Shimmer: float
    MDVP_Shimmer_dB: float
    Shimmer_APQ3: float
    Shimmer_APQ5: float
    MDVP_APQ: float
    Shimmer_DDA: float
    NHR: float
    HNR: float
    RPDE: float
    DFA: float
    spread1: float
    spread2: float
    D2: float
    PPE: float

    # Secondary rule fields
    motor_score: str
    mmse: float


# =====================================================
# FastAPI app
# =====================================================
app = FastAPI(title="Hybrid Disease Prediction + SHAP Explainability")


@app.get("/")
def home():
    return {"message": "API running: Primary ML + Secondary Rules + SHAP explainability"}


# =====================================================
# DIABETES (Primary LR + Secondary Rule + SHAP)
# =====================================================
@app.post("/predict/diabetes")
def predict_diabetes(data: DiabetesInput):
    x_df = pd.DataFrame([{
        "Pregnancies": data.Pregnancies,
        "Glucose": data.Glucose,
        "BloodPressure": data.BloodPressure,
        "SkinThickness": data.SkinThickness,
        "Insulin": data.Insulin,
        "BMI": data.BMI,
        "DiabetesPedigreeFunction": data.DiabetesPedigreeFunction,
        "Age": data.Age
    }])

    pred = int(diabetes_model.predict(x_df)[0])
    prob = float(diabetes_model.predict_proba(x_df)[0][1])

    secondary_decision = diabetes_secondary_rule(data.FBS, data.HbA1c)

    shap_top, shap_plot_b64 = shap_explain_pipeline_lr(
        diabetes_model, x_df, DIABETES_BG_DF
    )

    return {
        "primary_disease": "Diabetes",
        "prediction": pred,
        "probability": prob,
        "secondary_decision": secondary_decision,
        "shap_top_features": shap_top,
        "shap_plot_base64_png": shap_plot_b64
    }


# =====================================================
# HEART (Primary SVM + Secondary Rule + SHAP)
# =====================================================
@app.post("/predict/heart")
def predict_heart(data: HeartInput):
    x_df = pd.DataFrame([{
        "age": data.age,
        "sex": data.sex,
        "cp": data.cp,
        "trestbps": data.trestbps,
        "chol": data.chol,
        "fbs": data.fbs,
        "restecg": data.restecg,
        "thalach": data.thalach,
        "exang": data.exang,
        "oldpeak": data.oldpeak,
        "slope": data.slope,
        "ca": data.ca,
        "thal": data.thal
    }])

    pred = int(heart_model.predict(x_df)[0])
    prob = float(heart_model.predict_proba(x_df)[0][1])

    secondary_decision = heart_secondary_rule(data.bp_sys, data.bp_dia, data.ldl)

    # SVM SHAP is slower (KernelExplainer)
    shap_top, shap_plot_b64 = shap_explain_pipeline_svm_kernel(
        heart_model, x_df, HEART_BG_DF
    )

    return {
        "primary_disease": "Heart Disease",
        "prediction": pred,
        "probability": prob,
        "secondary_decision": secondary_decision,
        "shap_top_features": shap_top,
        "shap_plot_base64_png": shap_plot_b64
    }


# =====================================================
# PARKINSON (Primary LR + Secondary Rule + SHAP)
# =====================================================
@app.post("/predict/parkinson")
def predict_parkinson(data: ParkinsonInput):
    x_df = pd.DataFrame([{
        "MDVP:Fo(Hz)": data.MDVP_Fo_Hz,
        "MDVP:Fhi(Hz)": data.MDVP_Fhi_Hz,
        "MDVP:Flo(Hz)": data.MDVP_Flo_Hz,
        "MDVP:Jitter(%)": data.MDVP_Jitter_percent,
        "MDVP:Jitter(Abs)": data.MDVP_Jitter_Abs,
        "MDVP:RAP": data.MDVP_RAP,
        "MDVP:PPQ": data.MDVP_PPQ,
        "Jitter:DDP": data.Jitter_DDP,
        "MDVP:Shimmer": data.MDVP_Shimmer,
        "MDVP:Shimmer(dB)": data.MDVP_Shimmer_dB,
        "Shimmer:APQ3": data.Shimmer_APQ3,
        "Shimmer:APQ5": data.Shimmer_APQ5,
        "MDVP:APQ": data.MDVP_APQ,
        "Shimmer:DDA": data.Shimmer_DDA,
        "NHR": data.NHR,
        "HNR": data.HNR,
        "RPDE": data.RPDE,
        "DFA": data.DFA,
        "spread1": data.spread1,
        "spread2": data.spread2,
        "D2": data.D2,
        "PPE": data.PPE
    }])

    pred = int(parkinson_model.predict(x_df)[0])
    prob = float(parkinson_model.predict_proba(x_df)[0][1])

    secondary_decision = parkinson_secondary_rule(data.motor_score, data.mmse)

    shap_top, shap_plot_b64 = shap_explain_pipeline_lr(
        parkinson_model, x_df, PARKINSON_BG_DF
    )

    return {
        "primary_disease": "Parkinson",
        "prediction": pred,
        "probability": prob,
        "secondary_decision": secondary_decision,
        "shap_top_features": shap_top,
        "shap_plot_base64_png": shap_plot_b64
    }