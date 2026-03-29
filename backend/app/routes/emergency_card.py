import qrcode
from io import BytesIO
from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse

from app.services.auth_dependency import get_current_user
from app.db.postgres import get_user_profile

router = APIRouter(prefix="/api/emergency", tags=["Emergency"])


@router.get("/qr")
def emergency_qr(user=Depends(get_current_user)):
    profile = get_user_profile(user["id"]) or {}

    data = {
        "name": user["full_name"],
        "blood_group": profile.get("blood_group"),
        "emergency_contact": profile.get("emergency_phone"),
    }

    img = qrcode.make(str(data))
    buf = BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)

    return StreamingResponse(buf, media_type="image/png")