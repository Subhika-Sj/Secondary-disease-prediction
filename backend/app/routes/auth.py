from fastapi import APIRouter, HTTPException
from app.schemas.auth import RegisterRequest, LoginRequest
from app.db.postgres import (
    create_user, get_user_by_email, get_user_by_id,
    save_refresh_token, get_refresh_token, delete_refresh_token
)
from app.services.auth_service import (
    hash_password, verify_password,
    create_access_token,
    create_refresh_token, refresh_expires_at
)
from datetime import datetime

router = APIRouter(prefix="/api/auth", tags=["Auth"])


@router.post("/register")
def register(req: RegisterRequest):
    existing = get_user_by_email(req.email)
    if existing:
        raise HTTPException(status_code=409, detail="Email already registered")

    user_id = create_user(req.full_name, req.email, hash_password(req.password))
    user = get_user_by_id(user_id)

    access_token = create_access_token(user_id=user_id, email=req.email)

    rt = create_refresh_token()
    save_refresh_token(user_id=user_id, token=rt, expires_at=refresh_expires_at())

    return {
        "user_id": user_id,
        "token": access_token,
        "refresh_token": rt,
        "role": user.get("role", "user") if user else "user",  #  added
    }


@router.post("/login")
def login(req: LoginRequest):
    user = get_user_by_email(req.email)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    if not verify_password(req.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    access_token = create_access_token(user_id=user["id"], email=user["email"])

    rt = create_refresh_token()
    save_refresh_token(user_id=user["id"], token=rt, expires_at=refresh_expires_at())

    return {
        "user_id": user["id"],
        "token": access_token,
        "refresh_token": rt,
        "role": user.get("role", "user"),  #  added
    }


@router.post("/refresh")
def refresh(payload: dict):
    refresh_token = payload.get("refresh_token")
    if not refresh_token:
        raise HTTPException(status_code=400, detail="refresh_token is required")

    doc = get_refresh_token(refresh_token)
    if not doc:
        raise HTTPException(status_code=401, detail="Invalid refresh token")

    expires_at = doc.get("expires_at")
    if not expires_at:
        raise HTTPException(status_code=401, detail="Invalid refresh token")

    if hasattr(expires_at, "timestamp") and expires_at < datetime.utcnow():
        delete_refresh_token(refresh_token)
        raise HTTPException(status_code=401, detail="Refresh token expired")

    user_id = int(doc["user_id"])
    user = get_user_by_id(user_id)
    if not user:
        delete_refresh_token(refresh_token)
        raise HTTPException(status_code=401, detail="User not found")

    new_access = create_access_token(user_id=user_id, email=user["email"])
    return {"token": new_access}