import os
import json
import base64
import requests

BASE_URL = "http://127.0.0.1:8000"

OUT_DIR = "test_outputs"
os.makedirs(OUT_DIR, exist_ok=True)


def pretty_print(title: str, data: dict):
    print("\n" + "=" * 60)
    print(title)
    print("=" * 60)
    print(json.dumps(data, indent=2))


def save_shap_png(resp_json: dict, filename: str):
    b64 = resp_json.get("shap_plot_base64_png")
    if not b64:
        print("No shap_plot_base64_png found in response (skipping image save).")
        return

    path = os.path.join(OUT_DIR, filename)
    with open(path, "wb") as f:
        f.write(base64.b64decode(b64))
    print(f" Saved SHAP plot -> {path}")


def test_diabetes():
    url = f"{BASE_URL}/predict/diabetes"
    payload = {
        "Pregnancies": 2,
        "Glucose": 160,
        "BloodPressure": 85,
        "SkinThickness": 20,
        "Insulin": 85,
        "BMI": 31.2,
        "DiabetesPedigreeFunction": 0.45,
        "Age": 45,
        "FBS": 160,      # for secondary rule
        "HbA1c": 6.9     # for secondary rule
    }

    r = requests.post(url, json=payload, timeout=60)
    r.raise_for_status()
    resp = r.json()

    pretty_print("DIABETES RESPONSE", resp)
    save_shap_png(resp, "diabetes_shap.png")


def test_heart():
    url = f"{BASE_URL}/predict/heart"
    payload = {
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

        # secondary rule inputs
        "bp_sys": 168,
        "bp_dia": 102,
        "ldl": 195
    }

    r = requests.post(url, json=payload, timeout=120)  # heart shap slower
    r.raise_for_status()
    resp = r.json()

    pretty_print("HEART RESPONSE", resp)
    save_shap_png(resp, "heart_shap.png")


def test_parkinson():
    url = f"{BASE_URL}/predict/parkinson"
    payload = {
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

        # secondary rule inputs
        "motor_score": "Moderate",
        "mmse": 25
    }

    r = requests.post(url, json=payload, timeout=60)
    r.raise_for_status()
    resp = r.json()

    pretty_print("PARKINSON RESPONSE", resp)
    save_shap_png(resp, "parkinson_shap.png")


def test_root():
    url = f"{BASE_URL}/"
    r = requests.get(url, timeout=10)
    r.raise_for_status()
    pretty_print("ROOT RESPONSE", r.json())


if __name__ == "__main__":
    print("Testing API at:", BASE_URL)
    test_root()
    test_diabetes()
    test_heart()
    test_parkinson()
    print("\n Done. Check 'test_outputs' folder for SHAP images.")