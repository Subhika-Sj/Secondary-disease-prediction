import os
from datetime import datetime, timedelta
from dotenv import load_dotenv
from jose import jwt, JWTError
from passlib.context import CryptContext

load_dotenv()

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

JWT_SECRET = os.getenv("JWT_SECRET", "dev_secret")
JWT_ALGO = os.getenv("JWT_ALGO", "HS256")
JWT_EXPIRE_MIN = int(os.getenv("JWT_EXPIRE_MIN", "10080"))

def _bcrypt_safe(password: str) -> str:
    # bcrypt works on bytes and has a 72-byte limit
    b = password.encode("utf-8")
    if len(b) > 72:
        raise ValueError("Password too long (bcrypt supports max 72 bytes). Use a shorter password.")
    if len(b) < 8:
        raise ValueError("Password too short (min 8 characters).")
    return password

def hash_password(password: str) -> str:
    password = _bcrypt_safe(password)
    return pwd_context.hash(password)

def verify_password(password: str, password_hash: str) -> bool:
    # verify should also guard long passwords to avoid unexpected behavior
    try:
        password = _bcrypt_safe(password)
    except ValueError:
        return False
    return pwd_context.verify(password, password_hash)

def create_access_token(user_id: int, email: str) -> str:
    exp = datetime.utcnow() + timedelta(minutes=JWT_EXPIRE_MIN)
    payload = {"sub": str(user_id), "email": email, "exp": exp}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGO)

def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGO])
    except JWTError as e:
        raise ValueError("Invalid or expired token") from e
import uuid
from datetime import timedelta


def create_refresh_token():
    return str(uuid.uuid4())


import uuid
from datetime import datetime, timedelta

REFRESH_EXPIRE_DAYS = int(os.getenv("REFRESH_EXPIRE_DAYS", "30"))

def create_refresh_token() -> str:
    return str(uuid.uuid4())

def refresh_expires_at() -> datetime:
    return datetime.utcnow() + timedelta(days=REFRESH_EXPIRE_DAYS)