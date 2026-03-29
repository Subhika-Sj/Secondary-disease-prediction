from fastapi import APIRouter, Depends

from app.services.auth_dependency import get_current_user
from app.db.postgres import (
    get_user_profile,
    get_recent_predictions,
    get_prediction_stats,
)

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("")
def get_dashboard(user=Depends(get_current_user)):
    user_id = user["id"]

    profile = get_user_profile(user_id)
    recent = get_recent_predictions(user_id)
    stats = get_prediction_stats(user_id)

    # extract risk level safely
    cleaned_recent = []
    for r in recent:
        resp = r.get("response_json", {})
        level = None

        if isinstance(resp, dict):
            level = resp.get("level")

        cleaned_recent.append({
            "id": r["id"],
            "disease_type": r["disease_type"],
            "level": level,
            "created_at": r["created_at"],
        })

    return {
        "user": {
            "id": user["id"],
            "full_name": user["full_name"],
            "email": user["email"],
        },
        "profile": {
            "age": profile.get("age") if profile else None,
            "city": profile.get("city") if profile else None,
            "interested_modules": (
                profile.get("interested_modules", []) if profile else []
            ),
        },
        "stats": {
            "total_predictions": stats.get("total", 0),
            "last_disease": stats.get("last_disease"),
        },
        "recent_predictions": cleaned_recent,
    }