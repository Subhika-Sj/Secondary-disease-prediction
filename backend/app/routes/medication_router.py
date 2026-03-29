from fastapi import APIRouter, Depends
from app.services.auth_dependency import get_current_user
from app.db.medication import add_medication, list_medications

router = APIRouter(prefix="/api/medications", tags=["Medications"])


@router.post("/")
def create_med(payload: dict, user=Depends(get_current_user)):
    mid = add_medication(
        user["id"],
        payload["name"],
        payload.get("dosage"),
        payload.get("schedule"),
        payload.get("notes"),
    )
    return {"medication_id": mid}


@router.get("/")
def get_med(user=Depends(get_current_user)):
    return list_medications(user["id"])