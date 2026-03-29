from fastapi import APIRouter, Depends, HTTPException
from app.services.auth_dependency import get_current_user
from app.db.share_links import create_share_link, get_user_by_token
from app.db.postgres import get_user_profile

router = APIRouter(prefix="/api/share", tags=["Share"])


@router.post("/create")
def create_link(user=Depends(get_current_user)):
    token=create_share_link(user["id"])
    return {"share_url": f"/api/share/{token}"}


@router.get("/{token}")
def open_shared(token:str):
    uid=get_user_by_token(token)
    if not uid:
        raise HTTPException(404,"Invalid link")

    return get_user_profile(uid)