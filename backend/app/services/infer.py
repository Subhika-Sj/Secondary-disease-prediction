import pandas as pd
from app.services.model_loader import get_model


def predict_proba(name: str, features: dict) -> float:
    obj = get_model(name)

    # ---- Stroke model (mixed features) ----
    if "num_cols" in obj and "cat_cols" in obj:
        cols = obj["num_cols"] + obj["cat_cols"]
        X = pd.DataFrame([features])[cols]
        Xt = obj["preprocessor"].transform(X)
        proba = obj["model"].predict_proba(Xt)[0, 1]
        return float(proba)

    # ---- Numeric models (diabetes / heart / parkinson) ----
    if "features" in obj:
        cols = obj["features"]
        X = pd.DataFrame([features])[cols]
        Xt = obj["preprocessor"].transform(X)
        proba = obj["model"].predict_proba(Xt)[0, 1]
        return float(proba)

    raise ValueError(f"Unknown model bundle format for '{name}'")