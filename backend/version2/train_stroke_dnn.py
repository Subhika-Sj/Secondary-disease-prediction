import os
import json
import numpy as np
import pandas as pd
import joblib

from sklearn.model_selection import train_test_split
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.utils.class_weight import compute_class_weight
from sklearn.metrics import classification_report, confusion_matrix, roc_auc_score

import tensorflow as tf
from tensorflow import keras
from tensorflow.keras import layers


BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "DATASET")
MODEL_DIR = os.path.join(BASE_DIR, "models")
os.makedirs(MODEL_DIR, exist_ok=True)

STROKE_CSV = os.path.join(DATA_DIR, "healthcare-dataset-stroke-data.csv")
PREPROCESSOR_PATH = os.path.join(MODEL_DIR, "stroke_preprocessor.pkl")
MODEL_PATH = os.path.join(MODEL_DIR, "stroke_dnn.keras")
COLS_PATH = os.path.join(MODEL_DIR, "stroke_dnn_columns.json")


def main():
    df = pd.read_csv(STROKE_CSV)

    # Drop id
    if "id" in df.columns:
        df = df.drop(columns=["id"])

    # Target
    target_col = "stroke"
    X = df.drop(columns=[target_col])
    y = df[target_col].astype(int)

    # Column types
    numeric_cols = X.select_dtypes(include=["int64", "float64"]).columns.tolist()
    categorical_cols = X.select_dtypes(include=["object"]).columns.tolist()

    # Preprocess pipelines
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

    # Split
    X_train, X_test, y_train, y_test = train_test_split(
        X, y,
        test_size=0.2,
        random_state=42,
        stratify=y
    )

    # Fit preprocess on train
    X_train_t = preprocessor.fit_transform(X_train)
    X_test_t = preprocessor.transform(X_test)

    # Convert sparse -> dense (Keras needs dense arrays)
    if hasattr(X_train_t, "toarray"):
        X_train_t = X_train_t.toarray()
        X_test_t = X_test_t.toarray()

    input_dim = X_train_t.shape[1]
    print(f"Stroke DNN input_dim = {input_dim}")

    # Class weights for imbalance
    classes = np.array([0, 1])
    cw = compute_class_weight(class_weight="balanced", classes=classes, y=y_train.to_numpy())
    class_weight = {0: float(cw[0]), 1: float(cw[1])}
    print("Class weights:", class_weight)

    # Build DNN
    model = keras.Sequential([
        layers.Input(shape=(input_dim,)),
        layers.Dense(128, activation="relu"),
        layers.Dropout(0.30),
        layers.Dense(64, activation="relu"),
        layers.Dropout(0.25),
        layers.Dense(1, activation="sigmoid")
    ])

    model.compile(
        optimizer=keras.optimizers.Adam(learning_rate=1e-3),
        loss="binary_crossentropy",
        metrics=[
            keras.metrics.AUC(name="auc"),
            keras.metrics.Precision(name="precision"),
            keras.metrics.Recall(name="recall")
        ]
    )

    callbacks = [
        keras.callbacks.EarlyStopping(
            monitor="val_auc",
            mode="max",
            patience=8,
            restore_best_weights=True
        )
    ]

    history = model.fit(
        X_train_t, y_train.to_numpy(),
        validation_split=0.2,
        epochs=60,
        batch_size=64,
        class_weight=class_weight,
        callbacks=callbacks,
        verbose=1
    )

    # Evaluate
    probs = model.predict(X_test_t).reshape(-1)
    preds = (probs >= 0.5).astype(int)

    print("\nConfusion Matrix:")
    print(confusion_matrix(y_test, preds))

    print("\nClassification Report (threshold=0.5):")
    print(classification_report(y_test, preds, digits=4))

    try:
        auc = roc_auc_score(y_test, probs)
        print("ROC-AUC:", round(float(auc), 4))
    except Exception as e:
        print("ROC-AUC calc failed:", e)

    # Save preprocessor + model
    joblib.dump(preprocessor, PREPROCESSOR_PATH)
    model.save(MODEL_PATH)

    # Save columns info (optional)
    info = {
        "numeric_cols": numeric_cols,
        "categorical_cols": categorical_cols,
        "target": target_col,
        "input_dim_after_transform": int(input_dim)
    }
    with open(COLS_PATH, "w", encoding="utf-8") as f:
        json.dump(info, f, indent=2)

    print("\n Saved:")
    print("Preprocessor:", PREPROCESSOR_PATH)
    print("DNN Model   :", MODEL_PATH)
    print("Info JSON   :", COLS_PATH)


if __name__ == "__main__":
    main()