import os
from pathlib import Path
from typing import BinaryIO
from uuid import uuid4
from app.services.encryption_service import encrypt_data, decrypt_data

BASE_STORAGE = Path("storage/users")


def ensure_user_folder(user_id: int) -> Path:
    user_path = BASE_STORAGE / str(user_id)
    user_path.mkdir(parents=True, exist_ok=True)
    return user_path


def ensure_category_folder(user_id: int, category: str) -> Path:
    user_path = ensure_user_folder(user_id)
    cat_path = user_path / category
    cat_path.mkdir(parents=True, exist_ok=True)
    return cat_path


def save_file(
    user_id: int,
    category: str,
    filename: str,
    file: BinaryIO,
) -> str:
    folder = ensure_category_folder(user_id, category)

    ext = os.path.splitext(filename)[1]
    safe_name = f"{uuid4().hex}{ext}"

    path = folder / safe_name

    with open(path, "wb") as f:
        # Encrypt the content before writing
        raw_data = file.read()
        encrypted_data = encrypt_data(raw_data)
        f.write(encrypted_data)

    return str(path)

def read_file(path: str) -> bytes:
    """Read and decrypt file from disk."""
    with open(path, "rb") as f:
        encrypted_data = f.read()
        return decrypt_data(encrypted_data)


def delete_file(path: str):
    if os.path.exists(path):
        os.remove(path)