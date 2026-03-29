# ---------------------------------------------------------
# Simple Prediction Service using V2 Engine (app2.py logic)
# ---------------------------------------------------------

from app.services.predict_service_v2 import (
    predict_diabetes_v2,
    predict_heart_v2,
    predict_parkinson_v2
)

from app.db.postgres import insert_prediction


# -------------------- Diabetes --------------------

def run_diabetes_prediction(payload: dict, user_id: int = None):
    result = predict_diabetes_v2(payload)

    try:
        inserted_id = insert_prediction(
            disease_type="diabetes",
            request_json=payload,
            response_json=result,
            user_id=user_id
        )
        result["db_id"] = inserted_id
        result["user_id"] = user_id
    except Exception as e:
        result["db_error"] = str(e)

    return result


# -------------------- Heart --------------------

def run_heart_prediction(payload: dict, user_id: int = None):
    result = predict_heart_v2(payload)

    try:
        inserted_id = insert_prediction(
            disease_type="heart",
            request_json=payload,
            response_json=result,
            user_id=user_id
        )
        result["db_id"] = inserted_id
        result["user_id"] = user_id
    except Exception as e:
        result["db_error"] = str(e)

    return result


# -------------------- Parkinson --------------------

def run_parkinson_prediction(payload: dict, user_id: int = None):
    result = predict_parkinson_v2(payload)

    try:
        inserted_id = insert_prediction(
            disease_type="parkinson",
            request_json=payload,
            response_json=result,
            user_id=user_id
        )
        result["db_id"] = inserted_id
        result["user_id"] = user_id
    except Exception as e:
        result["db_error"] = str(e)

    return result