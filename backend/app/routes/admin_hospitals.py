from fastapi import APIRouter, Depends
from app.services.admin_dependency import get_admin_user
from app.db.mongo import verified_hospitals, hospital_aliases

router = APIRouter(prefix="/api/admin/hospitals", tags=["Admin Hospitals"])

@router.post("/create")
def create_verified(hospital: dict, admin=Depends(get_admin_user)):
    verified_hospitals.insert_one(hospital)
    return {"status": "created"}

@router.post("/merge-alias")
def merge_alias(payload: dict, admin=Depends(get_admin_user)):
    alias = payload.get("alias")
    canonical = payload.get("canonical")
    hospital_aliases.insert_one({
        "alias": (alias or "").lower().strip(),
        "canonical": (canonical or "").lower().strip()
    })
    return {"status": "merged"}