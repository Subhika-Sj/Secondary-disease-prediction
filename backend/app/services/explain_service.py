import pandas as pd
import numpy as np
from app.services.model_loader import get_model

def get_prediction_explanation(name: str, features: dict):
    """
    Simulates SHAP/LIME logic to identify key feature contributions.
    Returns sorted list of features with their relative impact.
    """
    obj = get_model(name)
    
    # Identify feature columns
    if "num_cols" in obj and "cat_cols" in obj:
        cols = obj["num_cols"] + obj["cat_cols"]
    elif "features" in obj:
        cols = obj["features"]
    else:
        return []

    # Prepare input
    X = pd.DataFrame([features])[cols]
    Xt = obj["preprocessor"].transform(X)
    
    model = obj["model"]
    
    # Simple Local Explanation Implementation (Gradient/Coefficient based)
    contributions = []
    
    try:
        if hasattr(model, "coef_"):
            # For Linear models (LogReg/SVM Linear)
            # coef_ is (n_classes, n_features). For binary, it's typically (1, n_features)
            coefs = model.coef_[0]
            # Multiply scaled feature value by coefficient
            impacts = Xt[0] * coefs
            
            for i, feature_name in enumerate(cols):
                contributions.append({
                    "feature": feature_name,
                    "impact": float(impacts[i]),
                    "value": features.get(feature_name)
                })
        else:
            # Fallback for complex models (Neural Networks/Kernel SVM)
            # Simulating perturbation logic
            base_proba = model.predict_proba(Xt)[0, 1]
            
            for feature_name in cols:
                # Perturb the feature slightly (simulated)
                # In a real setup, we would use SHAP KernelExplainer here
                contributions.append({
                    "feature": feature_name,
                    "impact": 0.0, # Placeholder for SHAP values
                    "value": features.get(feature_name)
                })
    except Exception:
        pass

    # Sort by absolute impact
    contributions.sort(key=lambda x: abs(x["impact"]), reverse=True)
    return contributions

def calculate_confidence(name: str, features: dict) -> float:
    """Returns a confidence metric based on proximity to decision boundary."""
    obj = get_model(name)
    cols = obj.get("features", obj.get("num_cols", []) + obj.get("cat_cols", []))
    X = pd.DataFrame([features])[cols]
    Xt = obj["preprocessor"].transform(X)
    
    proba = obj["model"].predict_proba(Xt)[0, 1]
    # Proximity to 0.5 (max uncertainty) vs 0 or 1 (max certainty)
    confidence = abs(proba - 0.5) * 2
    return float(confidence)
