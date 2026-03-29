# backend/app/routes/predictions.py
# ---------------------------------------------------------
# V2 (app2.py) ONLY
# - Removed Unified /api/predict 
# - Removed old predict_proba endpoints 
# - Diabetes / Heart / Parkinson:
#     - PROTECTED (login required)
#     - Uses V2 engine (SHAP + Secondary Rules + Groq Guidance)
#     - Saves to PostgreSQL
# - Feeds user_profile from DB automatically 
# ---------------------------------------------------------

from fastapi import APIRouter, Depends

from app.schemas.requests import DiabetesRequest, HeartRequest
from app.schemas.parkinson_schema_generated import ParkinsonRequest

from app.services.auth_dependency import get_current_user
from app.services.predict_service_v2 import (
    predict_diabetes_v2,
    predict_heart_v2,
    predict_parkinson_v2,
)

from app.db.postgres import get_history, insert_prediction
import app.db.postgres as pg  # used to fetch profile safely (function name may differ across projects)

router = APIRouter(prefix="/api", tags=["Predictions"])


# -------------------- Helper: Fetch User Profile from DB --------------------

def _fetch_user_profile(user_id: int):
    """
    Tries common function names without crashing your app if one doesn't exist.
    Return: dict or None
    """
    # Add/adjust names here if your DB function is different
    candidate_fns = [
        "get_user_profile",
        "get_profile_by_user_id",
        "get_profile",
        "get_user_profile_data",
        "get_onboarding_profile",
        "get_user_onboarding",
    ]

    for fn_name in candidate_fns:
        fn = getattr(pg, fn_name, None)
        if callable(fn):
            try:
                profile = fn(user_id)
                # Ensure dict-like
                return profile if isinstance(profile, dict) else (profile.dict() if hasattr(profile, "dict") else profile)
            except Exception:
                # If this fn exists but fails, try next (or return None)
                continue

    return None


# -------------------- Diabetes (V2) + Save --------------------

@router.post("/predict/diabetes")
def predict_diabetes(req: DiabetesRequest, user=Depends(get_current_user)):
    payload = req.dict()
    user_profile = _fetch_user_profile(user["id"])

    result = predict_diabetes_v2(payload, user_profile=user_profile)

    # Save to PostgreSQL
    try:
        inserted_id = insert_prediction(
            disease_type="diabetes",
            request_json=payload,
            response_json=result,
            user_id=user["id"],
        )
        result["db_id"] = inserted_id
        result["user_id"] = user["id"]
    except Exception as e:
        result["db_error"] = str(e)

    return result


# -------------------- Heart (V2) + Save --------------------

@router.post("/predict/heart")
def predict_heart(req: HeartRequest, user=Depends(get_current_user)):
    payload = req.dict()
    user_profile = _fetch_user_profile(user["id"])

    result = predict_heart_v2(payload, user_profile=user_profile)

    # Save to PostgreSQL
    try:
        inserted_id = insert_prediction(
            disease_type="heart",
            request_json=payload,
            response_json=result,
            user_id=user["id"],
        )
        result["db_id"] = inserted_id
        result["user_id"] = user["id"]
    except Exception as e:
        result["db_error"] = str(e)

    return result


# -------------------- Parkinson (V2) + Save --------------------
# Your schema uses safe names, model expects original names.

@router.post("/predict/parkinson")
def predict_parkinson(req: ParkinsonRequest, user=Depends(get_current_user)):
    user_profile = _fetch_user_profile(user["id"])

    mapping = {
        "MDVP_FoHz": "MDVP:Fo(Hz)",
        "MDVP_FhiHz": "MDVP:Fhi(Hz)",
        "MDVP_FloHz": "MDVP:Flo(Hz)",
        "MDVP_Jitterpct": "MDVP:Jitter(%)",
        "MDVP_JitterAbs": "MDVP:Jitter(Abs)",
        "MDVP_RAP": "MDVP:RAP",
        "MDVP_PPQ": "MDVP:PPQ",
        "Jitter_DDP": "Jitter:DDP",
        "MDVP_Shimmer": "MDVP:Shimmer",
        "MDVP_ShimmerdB": "MDVP:Shimmer(dB)",
        "Shimmer_APQ3": "Shimmer:APQ3",
        "Shimmer_APQ5": "Shimmer:APQ5",
        "MDVP_APQ": "MDVP:APQ",
        "Shimmer_DDA": "Shimmer:DDA",
        "NHR": "NHR",
        "HNR": "HNR",
        "RPDE": "RPDE",
        "DFA": "DFA",
        "spread1": "spread1",
        "spread2": "spread2",
        "D2": "D2",
        "PPE": "PPE",
    }

    safe_dict = req.dict()

    # Primary features in original column names
    features = {orig: float(safe_dict[safe]) for safe, orig in mapping.items()}

    # Secondary fields for V2 rules/AI
    features["motor_score"] = safe_dict.get("motor_score", "")
    features["mmse"] = safe_dict.get("mmse", None)

    result = predict_parkinson_v2(features, user_profile=user_profile)

    # Save to PostgreSQL
    try:
        inserted_id = insert_prediction(
            disease_type="parkinson",
            request_json=safe_dict,   # store exactly what user sent
            response_json=result,     # store v2 output
            user_id=user["id"],
        )
        result["db_id"] = inserted_id
        result["user_id"] = user["id"]
    except Exception as e:
        result["db_error"] = str(e)

    return result


# -------------------- History (Per User) --------------------

@router.get("/history")
def history(limit: int = 10, disease_type: str = None, user=Depends(get_current_user)):
    rows = get_history(limit=limit, disease_type=disease_type, user_id=user["id"])
    return {"count": len(rows), "results": rows}