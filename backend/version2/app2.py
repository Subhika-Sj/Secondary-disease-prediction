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
matplotlib.use("Agg")
import matplotlib.pyplot as plt

from groq_pipeline import run_health_pipeline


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
# Load Models
# =====================================================
diabetes_model = joblib.load(DIABETES_MODEL_PATH)
heart_model = joblib.load(HEART_MODEL_PATH)
parkinson_model = joblib.load(PARKINSON_MODEL_PATH)


# =====================================================
# Background data for SHAP
# =====================================================
def load_background_data():

    dia_df = pd.read_csv(DIABETES_CSV)
    dia_X = dia_df.drop(columns=["Outcome"])
    dia_bg = dia_X.sample(min(80, len(dia_X)), random_state=42)

    heart_df = pd.read_csv(HEART_CSV)
    heart_X = heart_df.drop(columns=["condition"])
    heart_bg = heart_X.sample(min(60, len(heart_X)), random_state=42)

    park_df = pd.read_csv(PARKINSON_CSV)
    if "name" in park_df.columns:
        park_df = park_df.drop(columns=["name"])
    park_X = park_df.drop(columns=["status"])
    park_bg = park_X.sample(min(80, len(park_X)), random_state=42)

    return dia_bg, heart_bg, park_bg


DIABETES_BG_DF, HEART_BG_DF, PARKINSON_BG_DF = load_background_data()


# =====================================================
# Extract Secondary Condition
# =====================================================
def extract_secondary_condition(text: str):

    if "(" in text and ")" in text:
        return text.split("(")[1].split(")")[0]

    return None


# =====================================================
# Secondary Rule Engines
# =====================================================
def diabetes_secondary_rule(fbs: float, hba1c: float):

    if fbs >= 180 and hba1c >= 7.5:
        return "Diabetes Detected (Stroke Risk)"

    if fbs < 100 and hba1c < 5.7:
        return "Normal"

    if 100 <= fbs <= 125 and 5.7 <= hba1c <= 6.4:
        return "Pre Diabetes"

    if fbs >= 126 and hba1c >= 6.5:
        return "Diabetes Detected"

    return "Moderate Risk"


def heart_secondary_rule(bp_sys: float, bp_dia: float, ldl: float):

    if bp_sys >= 160 and bp_dia >= 100 and ldl >= 190:
        return "Heart Disease Detected (Kidney Disease Risk)"

    if bp_sys < 120 and bp_dia < 80 and ldl < 100:
        return "Normal"

    if 120 <= bp_sys <= 139 and 80 <= bp_dia <= 89 and ldl >= 100:
        return "Heart Disease Risk"

    if bp_sys >= 140 and bp_dia >= 90 and ldl >= 160:
        return "Heart Disease Detected"

    return "Moderate Risk"


def parkinson_secondary_rule(motor: str, mmse: float):

    motor = motor.strip().lower()

    if motor == "mild" and mmse >= 27:
        return "Normal"

    if motor == "moderate" and 24 <= mmse <= 26:
        return "Parkinson"

    if motor == "severe" and 20 <= mmse <= 23:
        return "Parkinson with Cognitive Decline"

    if motor in ["very severe", "verysevere"] and mmse < 20:
        return "Parkinson Detected (Dementia Risk)"

    return "Moderate Risk"


# =====================================================
# SHAP Helper
# =====================================================
def _plot_to_base64_png():

    buf = io.BytesIO()
    plt.tight_layout()
    plt.savefig(buf, format="png", dpi=150)
    plt.close()

    buf.seek(0)

    return base64.b64encode(buf.read()).decode("utf-8")


def shap_explain_pipeline_lr(pipeline, x_row_df, bg_df):

    pre = pipeline[:-1]
    clf = pipeline[-1]

    bg_t = pre.transform(bg_df)
    x_t = pre.transform(x_row_df)

    explainer = shap.LinearExplainer(clf, bg_t)

    shap_values = explainer.shap_values(x_t)

    feature_names = list(x_row_df.columns)

    impacts = shap_values[0]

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
# Patient Profile
# =====================================================
class PatientProfile(BaseModel):

    patient_name: str
    age: float
    gender: str
    height_cm: float
    weight_kg: float
    bmi: float
    family_history: list[str] = []
    smoking: str = "no"
    alcohol: str = "no"
    physical_activity: str = "moderate"


# =====================================================
# Diabetes Request
# =====================================================
class DiabetesRequest(BaseModel):

    profile: PatientProfile

    Pregnancies: float
    Glucose: float
    BloodPressure: float
    SkinThickness: float
    Insulin: float
    BMI: float
    DiabetesPedigreeFunction: float
    Age: float

    FBS: float
    HbA1c: float


# =====================================================
# FastAPI App
# =====================================================
app = FastAPI(title="Hybrid Disease Prediction + SHAP + Groq AI Guidance")


@app.get("/")
def home():

    return {"message": "API running"}


# =====================================================
# Diabetes Endpoint
# =====================================================
@app.post("/predict/diabetes")
def predict_diabetes(req: DiabetesRequest):

    x_df = pd.DataFrame([{

        "Pregnancies": req.Pregnancies,
        "Glucose": req.Glucose,
        "BloodPressure": req.BloodPressure,
        "SkinThickness": req.SkinThickness,
        "Insulin": req.Insulin,
        "BMI": req.BMI,
        "DiabetesPedigreeFunction": req.DiabetesPedigreeFunction,
        "Age": req.Age

    }])

    pred = int(diabetes_model.predict(x_df)[0])
    prob = float(diabetes_model.predict_proba(x_df)[0][1])

    secondary_decision = diabetes_secondary_rule(req.FBS, req.HbA1c)

    shap_top, shap_plot_b64 = shap_explain_pipeline_lr(
        diabetes_model,
        x_df,
        DIABETES_BG_DF
    )

    ml_result = {

        "primary_disease": "Diabetes",
        "prediction": pred,
        "probability": prob,
        "secondary_decision": secondary_decision,
        "shap_top_features": shap_top,
        "shap_plot_base64_png": shap_plot_b64

    }

    user_profile = req.profile.model_dump()

    model_outputs_for_ai = {

        "primary_disease": "Diabetes",
        "prediction": pred,
        "probability": prob,
        "secondary_decision": secondary_decision,
        "shap_top_features": shap_top,
        "key_medical_values": {

            "FBS": req.FBS,
            "HbA1c": req.HbA1c

        }
    }

    ai_guidance = run_health_pipeline(
        user_profile=user_profile,
        model_outputs=model_outputs_for_ai
    )

    secondary_condition = extract_secondary_condition(secondary_decision)

    secondary_condition_guidance = None

    if secondary_condition:

        secondary_outputs = {

            "primary_disease": secondary_condition,
            "prediction": pred,
            "probability": prob,
            "shap_top_features": shap_top

        }

        secondary_condition_guidance = run_health_pipeline(

            user_profile=user_profile,
            model_outputs=secondary_outputs

        )

    return {

        "ml_result": ml_result,
        "ai_guidance": ai_guidance,
        "secondary_condition_guidance": secondary_condition_guidance

    }