import time
from fastapi import Request, HTTPException
from collections import defaultdict

# Simple in-memory rate limiter
# In production, use Redis (e.g., fastapi-limiter)
_rate_limit_store = defaultdict(list)

def rate_limit_middleware(request: Request, max_requests: int = 60, window_seconds: int = 60):
    client_ip = request.client.host
    now = time.time()
    
    # Filter out timestamps outside the window
    _rate_limit_store[client_ip] = [
        ts for ts in _rate_limit_store[client_ip]
        if ts > now - window_seconds
    ]
    
    if len(_rate_limit_store[client_ip]) >= max_requests:
        raise HTTPException(status_code=429, detail="Too many requests. Please try again later.")
    
    _rate_limit_store[client_ip].append(now)
