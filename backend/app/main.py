# app/main.py

import time
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from app.db.mongo import log_event
from app.services.auth_service import decode_token
from app.db.postgres import ensure_admin_seed
from app.utils.security import rate_limit_middleware

from app.routes import auth, health, dashboard, hospitals, profile, records, admin, doctor

from app.routes.medical_vault import router as vault_router


from app.routes.medical_passport import router as passport_router
from app.routes.medication_router import router as med_router
from app.routes.emergency_card import router as emergency_router
from app.routes.share_router import router as share_router
from app.routes.ai_health import router as ai_router

app = FastAPI(title="Multiple Disease Prediction API", version="1.0.0")
 
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]
 
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)



@app.on_event("startup")
def startup_seed_admin():
    ensure_admin_seed()


@app.middleware("http")
async def mongo_logger(request: Request, call_next):
    start = time.time()
    status_code = 500
    user_id = None

    auth_header = request.headers.get("authorization")
    if auth_header and auth_header.lower().startswith("bearer "):
        token = auth_header.split(" ", 1)[1].strip()
        try:
            payload = decode_token(token)
            user_id = int(payload.get("sub"))
        except Exception:
            user_id = None

    body_bytes = await request.body()
    body_text = body_bytes.decode("utf-8", errors="ignore")

    async def receive():
        return {"type": "http.request", "body": body_bytes}

    request2 = Request(request.scope, receive)

    try:
        # Simple Rate Limiting
        rate_limit_middleware(request2)
        
        response = await call_next(request2)
        status_code = response.status_code
        return response
    finally:
        elapsed_ms = int((time.time() - start) * 1000)
        try:
            log_event({
                "method": request.method,
                "path": request.url.path,
                "query": dict(request.query_params),
                "status_code": status_code,
                "latency_ms": elapsed_ms,
                "user_id": user_id,
                "request_body": body_text[:5000],
            })
        except Exception:
            pass


app.include_router(auth.router)
app.include_router(health.router)
app.include_router(dashboard.router)
app.include_router(hospitals.router)
app.include_router(profile.router)
app.include_router(records.router)
app.include_router(admin.router)
app.include_router(doctor.router)

app.include_router(vault_router)





app.include_router(passport_router)
app.include_router(med_router)
app.include_router(emergency_router)
app.include_router(share_router)
app.include_router(ai_router)










@app.get("/")
def root():
    return {"status": "ok", "message": "Backend running"}