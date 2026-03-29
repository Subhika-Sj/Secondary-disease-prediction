import os
import joblib

APP_DIR = os.path.dirname(os.path.dirname(__file__))  # .../app
MODELS_DIR = os.path.join(APP_DIR, "models")

_cache = {}

def get_model_version(name: str) -> str:
    # In a real setup, this would come from a model registry or file metadata
    return "v1.0.0"

def get_model(name: str):
    if name in _cache:
        return _cache[name]
    path = os.path.join(MODELS_DIR, f"{name}_best.joblib")
    if not os.path.exists(path):
        raise FileNotFoundError(f"Model not found: {path}")
    obj = joblib.load(path)
    _cache[name] = obj
    return obj
