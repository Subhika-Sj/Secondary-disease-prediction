from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from io import BytesIO
import json

from app.services.auth_dependency import get_current_user
from app.db.postgres import upsert_user_profile, get_user_profile

from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.pagesizes import A4

router = APIRouter(prefix="/api/profile", tags=["Profile"])


@router.post("/onboarding")
def save_onboarding(payload: dict, user=Depends(get_current_user)):
    profile_id = upsert_user_profile(
        user_id=user["id"],
        age=payload.get("age"),
        gender=payload.get("gender"),
        height_cm=payload.get("height_cm"),
        weight_kg=payload.get("weight_kg"),
        city=payload.get("city"),
        location_enabled=bool(payload.get("location_enabled", False)),
        interested_modules=payload.get("interested_modules") or [],
        # optional extended bio-data fields if present:
        phone=payload.get("phone"),
        address_line1=payload.get("address_line1"),
        address_line2=payload.get("address_line2"),
        state=payload.get("state"),
        pincode=payload.get("pincode"),
        emergency_name=payload.get("emergency_name"),
        emergency_phone=payload.get("emergency_phone"),
        emergency_relation=payload.get("emergency_relation"),
        blood_group=payload.get("blood_group"),
        allergies=payload.get("allergies"),
        chronic_conditions=payload.get("chronic_conditions"),
    )
    return {"message": "Profile saved", "profile_id": profile_id}


@router.put("/me")
def update_me(payload: dict, user=Depends(get_current_user)):
    existing = get_user_profile(user["id"]) or {}

    def pick(key, default=None):
        return payload[key] if key in payload else existing.get(key, default)

    profile_id = upsert_user_profile(
        user_id=user["id"],
        age=pick("age"),
        gender=pick("gender"),
        height_cm=pick("height_cm"),
        weight_kg=pick("weight_kg"),
        city=pick("city"),
        location_enabled=bool(pick("location_enabled", False)),
        interested_modules=pick("interested_modules") or [],

        phone=pick("phone"),
        address_line1=pick("address_line1"),
        address_line2=pick("address_line2"),
        state=pick("state"),
        pincode=pick("pincode"),

        emergency_name=pick("emergency_name"),
        emergency_phone=pick("emergency_phone"),
        emergency_relation=pick("emergency_relation"),

        blood_group=pick("blood_group"),
        allergies=pick("allergies"),
        chronic_conditions=pick("chronic_conditions"),
    )

    return {"message": "Profile updated", "profile_id": profile_id}


@router.get("/me")
def get_my_profile(user=Depends(get_current_user)):
    """
    IMPORTANT: return BOTH user + profile so frontend can read role.
    """
    prof = get_user_profile(user["id"]) or {}
    prof.pop("id", None)  # optional cleanup
    return {"user": user, "profile": prof}


def _profile_pdf(user_obj: dict, prof: dict) -> BytesIO:
    buf = BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4)
    styles = getSampleStyleSheet()
    story = []

    story.append(Paragraph("User Bio Data", styles["Title"]))
    story.append(Spacer(1, 12))

    story.append(Paragraph(f"Full Name: {user_obj.get('full_name')}", styles["Normal"]))
    story.append(Paragraph(f"Email: {user_obj.get('email')}", styles["Normal"]))
    story.append(Paragraph(f"Role: {user_obj.get('role')}", styles["Normal"]))
    story.append(Spacer(1, 12))

    story.append(Paragraph("Profile", styles["Heading2"]))
    fields = [
        ("Age", prof.get("age")),
        ("Gender", prof.get("gender")),
        ("Phone", prof.get("phone")),
        ("Blood Group", prof.get("blood_group")),
        ("Height (cm)", prof.get("height_cm")),
        ("Weight (kg)", prof.get("weight_kg")),
        ("Address Line 1", prof.get("address_line1")),
        ("Address Line 2", prof.get("address_line2")),
        ("City", prof.get("city")),
        ("State", prof.get("state")),
        ("Pincode", prof.get("pincode")),
        ("Emergency Name", prof.get("emergency_name")),
        ("Emergency Phone", prof.get("emergency_phone")),
        ("Emergency Relation", prof.get("emergency_relation")),
        ("Allergies", prof.get("allergies")),
        ("Chronic Conditions", prof.get("chronic_conditions")),
    ]
    for k, v in fields:
        story.append(Paragraph(f"{k}: {v if v not in (None, '') else '-'}", styles["Normal"]))

    modules = prof.get("interested_modules") or []
    if isinstance(modules, str):
        try:
            modules = json.loads(modules)
        except Exception:
            modules = []

    story.append(Paragraph(f"Interested Modules: {', '.join(modules) if modules else '-'}", styles["Normal"]))

    doc.build(story)
    buf.seek(0)
    return buf


@router.get("/export")
def export_profile(user=Depends(get_current_user)):
    prof = get_user_profile(user["id"])
    if not prof:
        raise HTTPException(status_code=404, detail="Profile not found")

    pdf = _profile_pdf(user, prof)

    return StreamingResponse(
        pdf,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=bio_data.pdf"}
    )