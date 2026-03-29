from typing import Optional
from pydantic import BaseModel
class ParkinsonRequest(BaseModel):
    MDVP_FoHz: float = 0.0  # alias: "MDVP:Fo(Hz)"
    MDVP_FhiHz: float = 0.0  # alias: "MDVP:Fhi(Hz)"
    MDVP_FloHz: float = 0.0  # alias: "MDVP:Flo(Hz)"
    MDVP_Jitterpct: float = 0.0  # alias: "MDVP:Jitter(%)"
    MDVP_JitterAbs: float = 0.0  # alias: "MDVP:Jitter(Abs)"
    MDVP_RAP: float = 0.0  # alias: "MDVP:RAP"
    MDVP_PPQ: float = 0.0  # alias: "MDVP:PPQ"
    Jitter_DDP: float = 0.0  # alias: "Jitter:DDP"
    MDVP_Shimmer: float = 0.0  # alias: "MDVP:Shimmer"
    MDVP_ShimmerdB: float = 0.0  # alias: "MDVP:Shimmer(dB)"
    Shimmer_APQ3: float = 0.0  # alias: "Shimmer:APQ3"
    Shimmer_APQ5: float = 0.0  # alias: "Shimmer:APQ5"
    MDVP_APQ: float = 0.0  # alias: "MDVP:APQ"
    Shimmer_DDA: float = 0.0  # alias: "Shimmer:DDA"
    NHR: float = 0.0  # alias: "NHR"
    HNR: float = 0.0  # alias: "HNR"
    RPDE: float = 0.0  # alias: "RPDE"
    DFA: float = 0.0  # alias: "DFA"
    spread1: float = 0.0  # alias: "spread1"
    spread2: float = 0.0  # alias: "spread2"
    D2: float = 0.0  # alias: "D2"
    PPE: float = 0.0  # alias: "PPE"
    Gender: Optional[str] = "Male"
    Age: Optional[int] = 65


    # Secondary fields for V2
    motor_score: Optional[float] = 35.0
    mmse: Optional[float] = 25.0

    class Config:
        populate_by_name = True
        extra = 'ignore'
