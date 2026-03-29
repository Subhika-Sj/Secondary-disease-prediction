import os
import json
import joblib
import numpy as np
import pandas as pd

from sklearn.model_selection import train_test_split
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, roc_auc_score

from sklearn.linear_model import LogisticRegression
from sklearn.svm import SVC
from sklearn.neural_network import MLPClassifier

from imblearn.over_sampling import SMOTE


BASE = r"D:\trichy"
OUT_MODELS_DIR = os.path.join(BASE, r"backend\app\models")
OUT_ARTIFACTS_DIR = os.path.join(BASE, r"backend\ml\artifacts")

os.makedirs(OUT_MODELS_DIR, exist_ok=True)
os.makedirs(OUT_ARTIFACTS_DIR, exist_ok=True)


# =========================
# Metrics
# =========================
def compute_metrics(y_true, y_pred, y_proba=None):
    metrics = {
        "accuracy": float(accuracy_score(y_true, y_pred)),
        "precision": float(precision_score(y_true, y_pred, zero_division=0)),
        "recall": float(recall_score(y_true, y_pred, zero_division=0)),
        "f1": float(f1_score(y_true, y_pred, zero_division=0)),
    }
    if y_proba is not None:
        try:
            metrics["roc_auc"] = float(roc_auc_score(y_true, y_proba))
        except Exception:
            metrics["roc_auc"] = None
    return metrics


# =========================
# Preprocessing
# =========================
def build_preprocessor(numeric_cols, categorical_cols):
    num_pipe = Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
    ])

    cat_pipe = Pipeline([
        ("imputer", SimpleImputer(strategy="most_frequent")),
        ("onehot", OneHotEncoder(handle_unknown="ignore")),
    ])

    return ColumnTransformer([
        ("num", num_pipe, numeric_cols),
        ("cat", cat_pipe, categorical_cols),
    ])


# =========================
# Training
# =========================
def train_one_disease(name, df, target_col, numeric_cols, categorical_cols,
                     use_smote=False, test_size=0.2, random_state=42):

    df = df.copy().drop_duplicates()

    X = df[numeric_cols + categorical_cols]
    y = df[target_col].astype(int)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=test_size, stratify=y, random_state=random_state
    )

    models = {
        "logreg": LogisticRegression(max_iter=2000),
        "svm": SVC(probability=True),
        "dnn_mlp": MLPClassifier(hidden_layer_sizes=(64, 32), max_iter=600, random_state=random_state)
    }

    results = {}
    best_key = None
    best_score = -1

    # =========================
    # SMOTE PATH
    # =========================
    if use_smote:
        pre = build_preprocessor(numeric_cols, categorical_cols)

        Xtr = pre.fit_transform(X_train)
        Xte = pre.transform(X_test)

        sm = SMOTE(random_state=random_state)
        Xtr_res, ytr_res = sm.fit_resample(Xtr, y_train)

        for key, model in models.items():
            model.fit(Xtr_res, ytr_res)
            pred = model.predict(Xte)
            proba = model.predict_proba(Xte)[:, 1]

            metrics = compute_metrics(y_test, pred, proba)
            results[key] = metrics

            score = metrics["roc_auc"] if metrics["roc_auc"] else metrics["f1"]
            if score > best_score:
                best_score = score
                best_key = key

        bundle = {
            "preprocessor": pre,
            "model": models[best_key],
            "numeric_cols": numeric_cols,
            "categorical_cols": categorical_cols
        }

        model_path = os.path.join(OUT_MODELS_DIR, f"{name}_best.joblib")
        joblib.dump(bundle, model_path)

    # =========================
    # NORMAL PIPELINE
    # =========================
    else:
        for key, model in models.items():
            pipe = Pipeline([
                ("preprocess", build_preprocessor(numeric_cols, categorical_cols)),
                ("model", model)
            ])

            pipe.fit(X_train, y_train)

            pred = pipe.predict(X_test)
            proba = pipe.predict_proba(X_test)[:, 1]

            metrics = compute_metrics(y_test, pred, proba)
            results[key] = metrics

            score = metrics["roc_auc"] if metrics["roc_auc"] else metrics["f1"]
            if score > best_score:
                best_score = score
                best_key = key
                best_pipe = pipe

        model_path = os.path.join(OUT_MODELS_DIR, f"{name}_best.joblib")
        joblib.dump(best_pipe, model_path)

    # Save report
    report = {"disease": name, "best_model": best_key, "metrics": results}
    with open(os.path.join(OUT_ARTIFACTS_DIR, f"{name}_metrics.json"), "w") as f:
        json.dump(report, f, indent=2)

    print(f"[{name}] Best: {best_key} | Saved → {model_path}")


# =========================
# Load Datasets
# =========================
def load_datasets():

    BASE_DS = os.path.join(BASE, r"backend\DATASET")

    # ---------- Diabetes ----------
    diabetes = pd.read_csv(os.path.join(BASE_DS, "diabetes.csv"))
    diabetes.columns = [c.strip().lower().replace(" ", "_") for c in diabetes.columns]

    d_target = "outcome"
    d_numeric = ["pregnancies", "glucose", "bloodpressure", "skinthickness",
                 "insulin", "bmi", "diabetespedigreefunction", "age"]

    # ---------- Heart ----------
    heart = pd.read_csv(os.path.join(BASE_DS, "heart_cleveland_upload.csv"))
    heart.columns = [c.strip().lower().replace(" ", "_") for c in heart.columns]

    h_target = "condition" if "condition" in heart.columns else "target"
    h_numeric = ["age", "sex", "cp", "trestbps", "chol", "fbs", "restecg",
                 "thalach", "exang", "oldpeak", "slope", "ca", "thal"]

    # ---------- Parkinson ----------
    park = pd.read_csv(os.path.join(BASE_DS, "parkinsons.data"))
    park.columns = [c.strip().lower().replace(" ", "_") for c in park.columns]

    p_target = "status"
    p_numeric = [c for c in park.columns if c not in ("name", p_target)]

    # ---------- Stroke ----------
    stroke = pd.read_csv(os.path.join(BASE_DS, "healthcare-dataset-stroke-data.csv"))
    stroke.columns = [c.strip().lower().replace(" ", "_") for c in stroke.columns]

    stroke.drop(columns=["id"], inplace=True, errors="ignore")

    s_target = "stroke"
    s_numeric = ["age", "hypertension", "heart_disease", "avg_glucose_level", "bmi"]
    s_categorical = ["gender", "ever_married", "work_type", "residence_type", "smoking_status"]

    # ---------- Kidney ----------
    kidney = pd.read_csv(os.path.join(BASE_DS, "kidney_dataset.csv"))
    kidney.columns = [c.strip().lower() for c in kidney.columns]

    k_target = "ckd_status"
    k_numeric = [
        'creatinine', 'bun', 'gfr', 'urine_output',
        'age', 'protein_in_urine', 'water_intake',
        'diabetes', 'hypertension'
    ]
    k_categorical = ['medication']

    # ---------- Dementia ----------
    dementia = pd.read_csv(os.path.join(BASE_DS, "dementia_dataset.csv"))
    dementia.columns = [c.strip().lower().replace(" ", "_") for c in dementia.columns]

    dementia.drop(columns=["subject_id", "mri_id"], inplace=True)

    dementia['group'] = dementia['group'].replace({
        'Nondemented': 0,
        'Demented': 1,
        'Converted': 1
    })

    dem_target = "group"
    dem_numeric = ['visit', 'mr_delay', 'age', 'educ',
                   'ses', 'mmse', 'cdr', 'etiv', 'nwbv', 'asf']
    dem_categorical = ['m/f', 'hand']

    return (
        (diabetes, d_target, d_numeric, []),
        (heart, h_target, h_numeric, []),
        (park, p_target, p_numeric, []),
        (stroke, s_target, s_numeric, s_categorical),
        (kidney, k_target, k_numeric, k_categorical),
        (dementia, dem_target, dem_numeric, dem_categorical),
    )


# =========================
# MAIN
# =========================
def main():

    datasets = load_datasets()

    for name, data in zip(
        ["diabetes", "heart", "parkinson", "stroke", "kidney", "dementia"],
        datasets
    ):
        df, target, num_cols, cat_cols = data

        train_one_disease(
            name=name,
            df=df,
            target_col=target,
            numeric_cols=num_cols,
            categorical_cols=cat_cols,
            use_smote=(name in ["stroke", "kidney"])  # imbalanced ones
        )


if __name__ == "__main__":
    main()