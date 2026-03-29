import os
import io
import base64
from typing import Optional, Dict, Any, Tuple, List

import numpy as np
import pandas as pd
import joblib

import shap
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

from app.utils.risk_levels import risk_level

from app.services.groq_pipeline import run_health_pipeline
# =====================================================
# Paths
# =====================================================
BASE_DIR = os.path.dirname(os.path.abspath(__file__))          # .../backend/app/services
APP_DIR = os.path.dirname(BASE_DIR)                           # .../backend/app
BACKEND_DIR = os.path.dirname(APP_DIR)                        # .../backend

MODEL_DIR = os.path.join(BACKEND_DIR, "models")
DATA_DIR = os.path.join(BACKEND_DIR, "DATASET")

DIABETES_MODEL_PATH = os.path.join(MODEL_DIR, "diabetes_model.pkl")
HEART_MODEL_PATH = os.path.join(MODEL_DIR, "heart_model.pkl")
PARKINSON_MODEL_PATH = os.path.join(MODEL_DIR, "parkinson_model.pkl")

DIABETES_CSV = os.path.join(DATA_DIR, "diabetes.csv")
HEART_CSV = os.path.join(DATA_DIR, "heart_cleveland_upload.csv")
PARKINSON_CSV = os.path.join(DATA_DIR, "parkinsons.data")


# =====================================================
# Load Models (ONCE)
# =====================================================
diabetes_model = joblib.load(DIABETES_MODEL_PATH)
heart_model = joblib.load(HEART_MODEL_PATH)
parkinson_model = joblib.load(PARKINSON_MODEL_PATH)


# =====================================================
# Background data for SHAP (ONCE)
# =====================================================
def load_background_data() -> Tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    dia_df = pd.read_csv(DIABETES_CSV)
    dia_X = dia_df.drop(columns=["Outcome"], errors="ignore")
    dia_bg = dia_X.sample(min(80, len(dia_X)), random_state=42)

    heart_df = pd.read_csv(HEART_CSV)
    heart_X = heart_df.drop(columns=["condition"], errors="ignore")
    heart_bg = heart_X.sample(min(60, len(heart_X)), random_state=42)

    park_df = pd.read_csv(PARKINSON_CSV)
    if "name" in park_df.columns:
        park_df = park_df.drop(columns=["name"])
    park_X = park_df.drop(columns=["status"], errors="ignore")
    park_bg = park_X.sample(min(80, len(park_X)), random_state=42)

    return dia_bg, heart_bg, park_bg


DIABETES_BG_DF, HEART_BG_DF, PARKINSON_BG_DF = load_background_data()


# =====================================================
# Secondary Rule Engines (with disease tags)
# =====================================================

def diabetes_secondary_rule(fbs: float, hba1c: float) -> Tuple[str, float]:
    if fbs >= 180 and hba1c >= 7.5:
        return "High Stroke Risk (Stroke Risk)", 0.88
    
    if fbs < 100 and hba1c < 5.7:
        return "Normal (No Stroke)", 0.05
    
    if 100 <= fbs <= 125 and 5.7 <= hba1c <= 6.4:
        return "Pre Diabetes (No Stroke)", 0.35
    
    if fbs >= 126 and hba1c >= 6.5:
        return "Diabetes Detected (Stroke Risk)", 0.72
    
    return "Moderate Risk (Possible Stroke Risk)", 0.55


def heart_secondary_rule(bp_sys: float, bp_dia: float, ldl: float) -> Tuple[str, float]:
    
    if bp_sys >= 160 and bp_dia >= 100 and ldl >= 190:
        return "High Kidney Disease Risk (Kidney Disease Risk)", 0.85
    
    if bp_sys < 120 and bp_dia < 80 and ldl < 100:
        return "Normal (No Kidney Disease)", 0.08
    
    if 120 <= bp_sys <= 139 and 80 <= bp_dia <= 89 and ldl >= 100:
        return "Heart Disease Risk (Kidney Risk)", 0.45
    
    if bp_sys >= 140 and bp_dia >= 90 and ldl >= 160:
        return "Heart Disease Detected (Kidney Risk)", 0.76
    
    return "Moderate Risk (Possible Kidney Risk)", 0.58


def parkinson_secondary_rule(motor: float, mmse: float) -> Tuple[str, float]:
    
    if motor < 32 and mmse >= 27:
        return "Normal (No Dementia)", 0.12

    if 32 <= motor <= 45 and 24 <= mmse <= 26:
        return "Parkinson (No Dementia)", 0.38

    if 46 <= motor <= 58 and 20 <= mmse <= 23:
        return "Parkinson with Cognitive Decline (Dementia Risk)", 0.72

    if motor > 58 and mmse < 20:
        return "High Dementia Risk (Dementia)", 0.94

    return "Moderate Risk (Possible Dementia Risk)", 0.52
# =====================================================
# SHAP Helpers
# =====================================================
def _plot_to_base64_png() -> str:
    buf = io.BytesIO()
    plt.tight_layout()
    plt.savefig(buf, format="png", dpi=150)
    plt.close()
    buf.seek(0)
    return base64.b64encode(buf.read()).decode("utf-8")


def shap_explain_pipeline_lr(
    pipeline,
    x_row_df: pd.DataFrame,
    bg_df: pd.DataFrame
) -> Tuple[List[Dict[str, float]], str]:
    """
    For pipelines where last step is linear model (e.g. LogisticRegression).
    """
    pre = pipeline[:-1]
    clf = pipeline[-1]

    bg_t = pre.transform(bg_df)
    x_t = pre.transform(x_row_df)

    explainer = shap.LinearExplainer(clf, bg_t, feature_perturbation="interventional")
    shap_values = explainer.shap_values(x_t)

    feature_names = list(x_row_df.columns)
    impacts = shap_values[0]

    pairs = list(zip(feature_names, impacts))
    pairs.sort(key=lambda p: abs(p[1]), reverse=True)
    top = [{"feature": f, "impact": float(v)} for f, v in pairs]

    plt.figure()
    shap.plots.bar(
        shap.Explanation(values=impacts, feature_names=feature_names),
        show=False,
        max_display=10
    )
    img_b64 = _plot_to_base64_png()

    return top, img_b64


def shap_explain_pipeline_svm_kernel(
    pipeline,
    x_row_df: pd.DataFrame,
    bg_df: pd.DataFrame
) -> Tuple[List[Dict[str, float]], str]:
    """
    For pipelines where last step is SVC(probability=True) or similar.
    Uses KernelExplainer (slower).
    """
    pre = pipeline[:-1]
    clf = pipeline[-1]

    bg_small = bg_df.sample(min(40, len(bg_df)), random_state=7)
    bg_t = pre.transform(bg_small)
    x_t = pre.transform(x_row_df)

    def f(X):
        return clf.predict_proba(X)[:, 1]

    explainer = shap.KernelExplainer(f, bg_t)
    shap_vals = explainer.shap_values(x_t, nsamples=200)
    impacts = shap_vals[0]

    feature_names = list(x_row_df.columns)
    pairs = list(zip(feature_names, impacts))
    pairs.sort(key=lambda p: abs(p[1]), reverse=True)
    top = [{"feature": f, "impact": float(v)} for f, v in pairs]

    plt.figure()
    shap.plots.bar(
        shap.Explanation(values=impacts, feature_names=feature_names),
        show=False,
        max_display=10
    )
    img_b64 = _plot_to_base64_png()

    return top, img_b64


# =====================================================
# Patient Profile builder (optional)
# =====================================================
def _default_profile() -> Dict[str, Any]:
    # Safe minimal profile if you don't pass user_profile from DB yet
    return {
        "patient_name": "Patient",
        "age": 0,
        "gender": "unknown",
        "height_cm": 0,
        "weight_kg": 0,
        "bmi": 0,
        "family_history": [],
        "smoking": "no",
        "alcohol": "no",
        "physical_activity": "moderate",
    }


def _merge_profile(user_profile: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    base = _default_profile()
    if isinstance(user_profile, dict):
        base.update({k: v for k, v in user_profile.items() if v is not None})
    return base


# =====================================================
# Public V2 Functions (call these from router / unified)
# =====================================================

def predict_diabetes_v2(payload: Dict[str, Any], user_profile: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    """
    payload must include diabetes primary model fields:
      Pregnancies, Glucose, BloodPressure, SkinThickness, Insulin, BMI, DiabetesPedigreeFunction, Age
    and secondary fields:
      FBS, HbA1c

    Returns dict with:
      score, level, ml_result, ai_guidance
    """
    x_df = pd.DataFrame([{
        "Pregnancies": float(payload["Pregnancies"]),
        "Glucose": float(payload["Glucose"]),
        "BloodPressure": float(payload["BloodPressure"]),
        "SkinThickness": float(payload["SkinThickness"]),
        "Insulin": float(payload["Insulin"]),
        "BMI": float(payload["BMI"]),
        "DiabetesPedigreeFunction": float(payload["DiabetesPedigreeFunction"]),
        "Age": float(payload["Age"])
    }])

    pred = int(diabetes_model.predict(x_df)[0])
    prob = float(diabetes_model.predict_proba(x_df)[0][1])

    fbs = float(payload.get("FBS", np.nan))
    hba1c = float(payload.get("HbA1c", np.nan))
    
    if np.isfinite(fbs) and np.isfinite(hba1c):
        secondary_decision, secondary_probability = diabetes_secondary_rule(fbs, hba1c)
    else:
        secondary_decision, secondary_probability = "Unknown", 0.0

    shap_top, shap_plot_b64 = shap_explain_pipeline_lr(diabetes_model, x_df, DIABETES_BG_DF)

    ml_result = {
        "primary_disease": "Diabetes",
        "prediction": pred,
        "probability": prob,
        "secondary_decision": secondary_decision,
        "secondary_probability": secondary_probability,
        "shap_top_features": shap_top,
        "shap_plot_base64_png": shap_plot_b64,
    }

    model_outputs_for_ai = {
        "primary_disease": ml_result["primary_disease"],
        "prediction": ml_result["prediction"],
        "probability": ml_result["probability"],
        "secondary_decision": ml_result["secondary_decision"],
        "secondary_probability": ml_result["secondary_probability"],
        "shap_top_features": ml_result["shap_top_features"],
        "key_medical_values": {"FBS": fbs, "HbA1c": hba1c},
    }

    profile = _merge_profile(user_profile)
    ai_guidance = run_health_pipeline(user_profile=profile, model_outputs=model_outputs_for_ai)

    return {
        "score": prob,
        "level": risk_level(prob),
        "ml_result": ml_result,
        "ai_guidance": ai_guidance,
    }


def predict_heart_v2(payload: Dict[str, Any], user_profile: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    """
    payload must include heart primary model fields:
      age, sex, cp, trestbps, chol, fbs, restecg, thalach, exang, oldpeak, slope, ca, thal
    and secondary fields:
      bp_sys, bp_dia, ldl
    """
    # IMPORTANT: include "ca" (fix compared to your pasted app2)
    x_df = pd.DataFrame([{
        "age": float(payload["age"]),
        "sex": int(payload["sex"]),
        "cp": int(payload["cp"]),
        "trestbps": float(payload["trestbps"]),
        "chol": float(payload["chol"]),
        "fbs": int(payload["fbs"]),
        "restecg": int(payload["restecg"]),
        "thalach": float(payload["thalach"]),
        "exang": int(payload["exang"]),
        "oldpeak": float(payload["oldpeak"]),
        "slope": int(payload["slope"]),
        "ca": int(payload["ca"]),
        "thal": int(payload["thal"]),
    }])

    pred = int(heart_model.predict(x_df)[0])
    prob = float(heart_model.predict_proba(x_df)[0][1])

    bp_sys = float(payload.get("bp_sys", np.nan))
    bp_dia = float(payload.get("bp_dia", np.nan))
    ldl = float(payload.get("ldl", np.nan))
    if np.isfinite(bp_sys) and np.isfinite(bp_dia) and np.isfinite(ldl):
        secondary_decision, secondary_probability = heart_secondary_rule(bp_sys, bp_dia, ldl)
    else:
        secondary_decision, secondary_probability = "Unknown", 0.0

    shap_top, shap_plot_b64 = shap_explain_pipeline_svm_kernel(heart_model, x_df, HEART_BG_DF)

    ml_result = {
        "primary_disease": "Heart Disease",
        "prediction": pred,
        "probability": prob,
        "secondary_decision": secondary_decision,
        "secondary_probability": secondary_probability,
        "shap_top_features": shap_top,
        "shap_plot_base64_png": shap_plot_b64,
    }

    model_outputs_for_ai = {
        "primary_disease": ml_result["primary_disease"],
        "prediction": ml_result["prediction"],
        "probability": ml_result["probability"],
        "secondary_decision": ml_result["secondary_decision"],
        "secondary_probability": ml_result["secondary_probability"],
        "shap_top_features": ml_result["shap_top_features"],
        "key_medical_values": {"BP_SYS": bp_sys, "BP_DIA": bp_dia, "LDL": ldl},
    }

    profile = _merge_profile(user_profile)
    ai_guidance = run_health_pipeline(user_profile=profile, model_outputs=model_outputs_for_ai)

    return {
        "score": prob,
        "level": risk_level(prob),
        "ml_result": ml_result,
        "ai_guidance": ai_guidance,
    }


def predict_parkinson_v2(payload: Dict[str, Any], user_profile: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    """
    payload must include parkinson primary model fields (original column names):
      MDVP:Fo(Hz), MDVP:Fhi(Hz), MDVP:Flo(Hz), MDVP:Jitter(%), MDVP:Jitter(Abs),
      MDVP:RAP, MDVP:PPQ, Jitter:DDP, MDVP:Shimmer, MDVP:Shimmer(dB),
      Shimmer:APQ3, Shimmer:APQ5, MDVP:APQ, Shimmer:DDA, NHR, HNR,
      RPDE, DFA, spread1, spread2, D2, PPE

    and secondary fields:
      motor_score, mmse
    """
    x_df = pd.DataFrame([{
        "MDVP:Fo(Hz)": float(payload["MDVP:Fo(Hz)"]),
        "MDVP:Fhi(Hz)": float(payload["MDVP:Fhi(Hz)"]),
        "MDVP:Flo(Hz)": float(payload["MDVP:Flo(Hz)"]),
        "MDVP:Jitter(%)": float(payload["MDVP:Jitter(%)"]),
        "MDVP:Jitter(Abs)": float(payload["MDVP:Jitter(Abs)"]),
        "MDVP:RAP": float(payload["MDVP:RAP"]),
        "MDVP:PPQ": float(payload["MDVP:PPQ"]),
        "Jitter:DDP": float(payload["Jitter:DDP"]),
        "MDVP:Shimmer": float(payload["MDVP:Shimmer"]),
        "MDVP:Shimmer(dB)": float(payload["MDVP:Shimmer(dB)"]),
        "Shimmer:APQ3": float(payload["Shimmer:APQ3"]),
        "Shimmer:APQ5": float(payload["Shimmer:APQ5"]),
        "MDVP:APQ": float(payload["MDVP:APQ"]),
        "Shimmer:DDA": float(payload["Shimmer:DDA"]),
        "NHR": float(payload["NHR"]),
        "HNR": float(payload["HNR"]),
        "RPDE": float(payload["RPDE"]),
        "DFA": float(payload["DFA"]),
        "spread1": float(payload["spread1"]),
        "spread2": float(payload["spread2"]),
        "D2": float(payload["D2"]),
        "PPE": float(payload["PPE"]),
    }])

    pred = int(parkinson_model.predict(x_df)[0])
    prob = float(parkinson_model.predict_proba(x_df)[0][1])

    motor_score = float(payload.get("motor_score", 0.0))
    mmse = float(payload.get("mmse", np.nan))
    
    if np.isfinite(mmse):
        secondary_decision, secondary_probability = parkinson_secondary_rule(motor_score, mmse)
    else:
        secondary_decision, secondary_probability = "Unknown", 0.0

    shap_top, shap_plot_b64 = shap_explain_pipeline_lr(parkinson_model, x_df, PARKINSON_BG_DF)

    ml_result = {
        "primary_disease": "Parkinson",
        "prediction": pred,
        "probability": prob,
        "secondary_decision": secondary_decision,
        "secondary_probability": secondary_probability,
        "shap_top_features": shap_top,
        "shap_plot_base64_png": shap_plot_b64,
    }

    model_outputs_for_ai = {
        "primary_disease": ml_result["primary_disease"],
        "prediction": ml_result["prediction"],
        "probability": ml_result["probability"],
        "secondary_decision": ml_result["secondary_decision"],
        "secondary_probability": ml_result["secondary_probability"],
        "shap_top_features": ml_result["shap_top_features"],
        "key_medical_values": {"motor_score": motor_score, "mmse": mmse},
    }

    profile = _merge_profile(user_profile)
    ai_guidance = run_health_pipeline(user_profile=profile, model_outputs=model_outputs_for_ai)

    return {
        "score": prob,
        "level": risk_level(prob),
        "ml_result": ml_result,
        "ai_guidance": ai_guidance,
    }