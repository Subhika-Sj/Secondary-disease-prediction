from pydantic import BaseModel
from typing import Optional, List


class ProfileOnboardingRequest(BaseModel):
    age: Optional[int] = None
    gender: Optional[str] = None
    height_cm: Optional[float] = None
    weight_kg: Optional[float] = None
    city: Optional[str] = None
    location_enabled: bool = False
    interested_modules: List[str] = []


class ProfileResponse(BaseModel):
    user_id: int
    age: Optional[int]
    gender: Optional[str]
    height_cm: Optional[float]
    weight_kg: Optional[float]
    city: Optional[str]
    location_enabled: bool
    interested_modules: List[str]