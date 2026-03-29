from fastapi import APIRouter, Depends, Query, HTTPException

from app.services.auth_dependency import get_current_user
from app.services.hospital_service import get_nearby_hospitals
from app.db.postgres import get_user_profile, get_history, list_verified_hospitals

router = APIRouter(prefix="/api/hospitals", tags=["Hospitals"])


@router.get("/list")
def list_hospitals_simple(user=Depends(get_current_user)):
    """
    Returns a simple list of verified hospitals for record linking.
    """
    return list_verified_hospitals()


@router.get("/nearby")
def nearby_hospitals(
    city: str = Query(...),
    radius: int = Query(5000),
    user=Depends(get_current_user),
):
    hospitals = get_nearby_hospitals(city, radius)

    return {
        "city": city,
        "count": len(hospitals),
        "results": hospitals,
    }


@router.get("/for-you")
def hospitals_for_you(
    radius: int = Query(5000),
    limit: int = Query(20),
    user=Depends(get_current_user),
):
    prof = get_user_profile(user["id"]) or {}
    city = (prof.get("city") or "").strip()

    if not city:
        return {
            "city": "",
            "radius": radius,
            "modules": [],
            "recent_diseases": [],
            "count": 0,
            "results": [],
        }

    modules = prof.get("interested_modules") or []
    if isinstance(modules, str):
        try:
            import json
            modules = json.loads(modules)
        except Exception:
            modules = []

    recent = get_history(user_id=user["id"], limit=10)
    diseases = []
    for r in recent:
        dt = r.get("disease_type")
        if dt and dt not in diseases:
            diseases.append(dt)

    hospitals = get_nearby_hospitals(city, radius)

    # simple ordering: verified first, then by specialty match (if your hospital_service returns specialties)
    def score(h):
        v = 1 if h.get("verified") else 0
        spec = h.get("specialties") or []
        if isinstance(spec, str):
            try:
                import json
                spec = json.loads(spec)
            except Exception:
                spec = []
        match = 0
        for m in modules:
            if any(str(m).lower() in str(s).lower() for s in spec):
                match += 1
        for d in diseases:
            if any(str(d).lower() in str(s).lower() for s in spec):
                match += 1
        return (v, match)

    hospitals = sorted(hospitals, key=score, reverse=True)
    hospitals = hospitals[:limit]

    return {
        "city": city,
        "radius": radius,
        "modules": modules,
        "recent_diseases": diseases,
        "count": len(hospitals),
        "results": hospitals,
    }