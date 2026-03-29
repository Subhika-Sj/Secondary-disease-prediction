import os
import json
import base64
import requests

BASE_URL = "http://127.0.0.1:8000"
OUT_DIR = "test_outputs2"
os.makedirs(OUT_DIR, exist_ok=True)


def pretty_print(title: str, data: dict):
    print("\n" + "=" * 70)
    print(title)
    print("=" * 70)
    print(json.dumps(data, indent=2, ensure_ascii=False))


def save_png_from_b64(b64: str, out_path: str):
    with open(out_path, "wb") as f:
        f.write(base64.b64decode(b64))
    print(f" Saved image -> {out_path}")


def save_json(data: dict, out_path: str):
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    print(f" Saved JSON -> {out_path}")


def test_root():
    r = requests.get(f"{BASE_URL}/", timeout=20)
    r.raise_for_status()
    pretty_print("ROOT RESPONSE", r.json())


def test_diabetes():
    url = f"{BASE_URL}/predict/diabetes"
    payload = {
        "profile": {
            "patient_name": "Arun",
            "age": 45,
            "gender": "Male",
            "height_cm": 170,
            "weight_kg": 84,
            "bmi": 29.1,
            "family_history": ["diabetes"],
            "smoking": "yes",
            "alcohol": "occasionally",
            "physical_activity": "low"
        },
        "Pregnancies": 2,
        "Glucose": 160,
        "BloodPressure": 85,
        "SkinThickness": 20,
        "Insulin": 85,
        "BMI": 31.2,
        "DiabetesPedigreeFunction": 0.45,
        "Age": 45,
        "FBS": 160,
        "HbA1c": 6.9
    }

    r = requests.post(url, json=payload, timeout=180)
    r.raise_for_status()
    resp = r.json()

    pretty_print("DIABETES FULL RESPONSE", resp)

    # Save SHAP image
    shap_b64 = resp.get("ml_result", {}).get("shap_plot_base64_png")
    if shap_b64:
        save_png_from_b64(shap_b64, os.path.join(OUT_DIR, "diabetes_shap.png"))

    # Save AI guidance JSON
    ai = resp.get("ai_guidance")
    if ai:
        save_json(ai, os.path.join(OUT_DIR, "diabetes_ai_guidance.json"))

    # Save full response
    save_json(resp, os.path.join(OUT_DIR, "diabetes_full_response.json"))


def test_heart():
    url = f"{BASE_URL}/predict/heart"
    payload = {
        "profile": {
            "patient_name": "Kumar",
            "age": 55,
            "gender": "Male",
            "height_cm": 172,
            "weight_kg": 80,
            "bmi": 27.0,
            "family_history": ["hypertension"],
            "smoking": "former",
            "alcohol": "occasionally",
            "physical_activity": "moderate"
        },
        "age": 55,
        "sex": 1,
        "cp": 0,
        "trestbps": 160,
        "chol": 240,
        "fbs": 0,
        "restecg": 0,
        "thalach": 150,
        "exang": 0,
        "oldpeak": 1.2,
        "slope": 1,
        "ca": 0,
        "thal": 2,
        "bp_sys": 168,
        "bp_dia": 102,
        "ldl": 195
    }

    # Heart endpoint can be slower (SVM SHAP + Groq)
    r = requests.post(url, json=payload, timeout=240)
    r.raise_for_status()
    resp = r.json()

    pretty_print("HEART FULL RESPONSE", resp)

    shap_b64 = resp.get("ml_result", {}).get("shap_plot_base64_png")
    if shap_b64:
        save_png_from_b64(shap_b64, os.path.join(OUT_DIR, "heart_shap.png"))

    ai = resp.get("ai_guidance")
    if ai:
        save_json(ai, os.path.join(OUT_DIR, "heart_ai_guidance.json"))

    save_json(resp, os.path.join(OUT_DIR, "heart_full_response.json"))


def test_parkinson():
    url = f"{BASE_URL}/predict/parkinson"
    payload = {
        "profile": {
            "patient_name": "Siva",
            "age": 62,
            "gender": "Male",
            "height_cm": 168,
            "weight_kg": 73,
            "bmi": 25.9,
            "family_history": ["neurological_disorders"],
            "smoking": "no",
            "alcohol": "no",
            "physical_activity": "low"
        },
        "MDVP_Fo_Hz": 119.992,
        "MDVP_Fhi_Hz": 157.302,
        "MDVP_Flo_Hz": 74.997,
        "MDVP_Jitter_percent": 0.00784,
        "MDVP_Jitter_Abs": 0.00007,
        "MDVP_RAP": 0.00370,
        "MDVP_PPQ": 0.00554,
        "Jitter_DDP": 0.01109,
        "MDVP_Shimmer": 0.04374,
        "MDVP_Shimmer_dB": 0.426,
        "Shimmer_APQ3": 0.02182,
        "Shimmer_APQ5": 0.03130,
        "MDVP_APQ": 0.02971,
        "Shimmer_DDA": 0.06545,
        "NHR": 0.02211,
        "HNR": 21.033,
        "RPDE": 0.414783,
        "DFA": 0.815285,
        "spread1": -4.813031,
        "spread2": 0.266482,
        "D2": 2.301442,
        "PPE": 0.284654,
        "motor_score": "Moderate",
        "mmse": 25
    }

    r = requests.post(url, json=payload, timeout=180)
    r.raise_for_status()
    resp = r.json()

    pretty_print("PARKINSON FULL RESPONSE", resp)

    shap_b64 = resp.get("ml_result", {}).get("shap_plot_base64_png")
    if shap_b64:
        save_png_from_b64(shap_b64, os.path.join(OUT_DIR, "parkinson_shap.png"))

    ai = resp.get("ai_guidance")
    if ai:
        save_json(ai, os.path.join(OUT_DIR, "parkinson_ai_guidance.json"))

    save_json(resp, os.path.join(OUT_DIR, "parkinson_full_response.json"))


if __name__ == "__main__":
    print("Testing integrated API at:", BASE_URL)
    test_root()
    test_diabetes()
    test_heart()
    test_parkinson()
    print("\n Done. Check folder:", OUT_DIR)