from fastapi import APIRouter, Depends, HTTPException
from app.services.auth_dependency import get_current_user
from app.db.postgres import get_pending_validations, get_doctor_stats

router = APIRouter(prefix="/api/doctor", tags=["Doctor"])

def get_doctor_user(user=Depends(get_current_user)):
    if user.get("role") not in ["doctor", "admin"]:
        raise HTTPException(status_code=403, detail="Doctor access required")
    return user

@router.get("/dashboard")
def doctor_dashboard(doctor=Depends(get_doctor_user)):
    """
    Get statistics and recent activity for the logged-in doctor.
    """
    return get_doctor_stats(doctor["id"])

@router.get("/pending-records")
def list_pending_records(limit: int = 50, doctor=Depends(get_doctor_user)):
    """
    Get a list of prediction results that require clinical validation.
    """
    records = get_pending_validations(limit)
    return {"count": len(records), "results": [dict(r) for r in records]}
