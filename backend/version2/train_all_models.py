import os
import json
import joblib
import pandas as pd

from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.impute import SimpleImputer
from sklearn.metrics import accuracy_score, classification_report

from sklearn.linear_model import LogisticRegression
from sklearn.svm import SVC


BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "DATASET")
MODEL_DIR = os.path.join(BASE_DIR, "models")

os.makedirs(MODEL_DIR, exist_ok=True)


def save_report(name: str, report: dict):
    path = os.path.join(MODEL_DIR, f"{name}_report.json")
    with open(path, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)


def train_and_save_model(
    name: str,
    df: pd.DataFrame,
    target_col: str,
    model_pipeline: Pipeline,
    test_size: float = 0.2,
    random_state: int = 42,
):
    X = df.drop(columns=[target_col])
    y = df[target_col]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y,
        test_size=test_size,
        random_state=random_state,
        stratify=y if y.nunique() == 2 else None
    )

    model_pipeline.fit(X_train, y_train)
    preds = model_pipeline.predict(X_test)

    acc = accuracy_score(y_test, preds)
    print(f"\n==============================")
    print(f"MODEL: {name}")
    print("==============================")
    print(f"Accuracy: {acc:.4f}")
    print("Classification Report:")
    print(classification_report(y_test, preds))

    # Save model
    model_path = os.path.join(MODEL_DIR, f"{name}_model.pkl")
    joblib.dump(model_pipeline, model_path)

    # Save metadata (feature columns for debugging / backend use)
    meta = {
        "name": name,
        "target_col": target_col,
        "input_columns": list(X.columns),
        "accuracy": float(acc),
        "model_path": model_path
    }
    save_report(name, meta)

    print(f"Saved model -> {model_path}")
    print(f"Saved meta  -> {os.path.join(MODEL_DIR, f'{name}_report.json')}")


def main():
    # =========================
    # 1) DIABETES
    # =========================
    diabetes_path = os.path.join(DATA_DIR, "diabetes.csv")
    diabetes_df = pd.read_csv(diabetes_path)

    # Target: Outcome (0/1)
    # All numeric. We'll scale + Logistic Regression.
    diabetes_pipeline = Pipeline(steps=[
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
        ("clf", LogisticRegression(max_iter=2000))
    ])

    train_and_save_model(
        name="diabetes",
        df=diabetes_df,
        target_col="Outcome",
        model_pipeline=diabetes_pipeline
    )

    # =========================
    # 2) HEART DISEASE
    # =========================
    heart_path = os.path.join(DATA_DIR, "heart_cleveland_upload.csv")
    heart_df = pd.read_csv(heart_path)

    # Target: condition (0/1)
    # We'll use SVM with probability=True so backend can return probabilities.
    heart_pipeline = Pipeline(steps=[
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
        ("clf", SVC(kernel="rbf", probability=True))
    ])

    train_and_save_model(
        name="heart",
        df=heart_df,
        target_col="condition",
        model_pipeline=heart_pipeline
    )

    # =========================
    # 3) PARKINSON
    # =========================
    parkinson_path = os.path.join(DATA_DIR, "parkinsons.data")
    parkinson_df = pd.read_csv(parkinson_path)

    # Drop non-feature column
    if "name" in parkinson_df.columns:
        parkinson_df = parkinson_df.drop(columns=["name"])

    # Target: status (0/1)
    parkinson_pipeline = Pipeline(steps=[
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
        ("clf", LogisticRegression(max_iter=3000))
    ])

    train_and_save_model(
        name="parkinson",
        df=parkinson_df,
        target_col="status",
        model_pipeline=parkinson_pipeline
    )

    # =========================
    # 4) STROKE
    # =========================
    stroke_path = os.path.join(DATA_DIR, "healthcare-dataset-stroke-data.csv")
    stroke_df = pd.read_csv(stroke_path)

    # Drop id (not useful)
    if "id" in stroke_df.columns:
        stroke_df = stroke_df.drop(columns=["id"])

    # Separate columns by type
    target_col = "stroke"
    X = stroke_df.drop(columns=[target_col])
    y = stroke_df[target_col]

    numeric_cols = X.select_dtypes(include=["int64", "float64"]).columns.tolist()
    categorical_cols = X.select_dtypes(include=["object"]).columns.tolist()

    numeric_transformer = Pipeline(steps=[
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler())
    ])

    categorical_transformer = Pipeline(steps=[
        ("imputer", SimpleImputer(strategy="most_frequent")),
        ("onehot", OneHotEncoder(handle_unknown="ignore"))
    ])

    preprocessor = ColumnTransformer(
        transformers=[
            ("num", numeric_transformer, numeric_cols),
            ("cat", categorical_transformer, categorical_cols),
        ],
        remainder="drop"
    )

    # Stroke has class imbalance (usually many 0s, few 1s).
    # class_weight="balanced" helps.
    stroke_pipeline = Pipeline(steps=[
        ("preprocess", preprocessor),
        ("clf", LogisticRegression(max_iter=4000, class_weight="balanced"))
    ])

    # For stroke, we’ll use our common helper but pass pre-built pipeline
    train_and_save_model(
        name="stroke",
        df=stroke_df,
        target_col="stroke",
        model_pipeline=stroke_pipeline
    )

    print("\n All models trained and saved in the 'models' folder.")


if __name__ == "__main__":
    main()