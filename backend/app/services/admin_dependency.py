from fastapi import Depends, HTTPException

from app.services.auth_dependency import get_current_user


def get_admin_user(user=Depends(get_current_user)):
    """
    Allow only admin users.
    """

    if user.get("role") != "admin":
        raise HTTPException(
            status_code=403,
            detail="Admin access required"
        )

    return user