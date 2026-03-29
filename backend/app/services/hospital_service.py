import requests
from typing import List, Dict, Tuple, Optional

from app.db.mongo import cache_hospitals, get_cached_hospitals, hospital_aliases
from app.db.postgres import engine
from sqlalchemy import text


NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"
OVERPASS_URL = "https://overpass-api.de/api/interpreter"


# ============================================================
# GEO CODING
# ============================================================

def geocode_city(city: str) -> Optional[Tuple[float, float]]:
    try:
        r = requests.get(
            NOMINATIM_URL,
            params={"q": city, "format": "json", "limit": 1},
            headers={"User-Agent": "health-app"},
            timeout=10,
        )
        data = r.json()
    except Exception:
        return None

    if not data:
        return None

    return float(data[0]["lat"]), float(data[0]["lon"])


# ============================================================
# HOSPITAL FETCH (OSM)
# ============================================================

def fetch_hospitals(lat: float, lon: float, radius: int = 5000) -> List[Dict]:
    query = f"""
    [out:json][timeout:25];
    (
      node["amenity"="hospital"](around:{radius},{lat},{lon});
      way["amenity"="hospital"](around:{radius},{lat},{lon});
      relation["amenity"="hospital"](around:{radius},{lat},{lon});
    );
    out center;
    """

    try:
        r = requests.post(OVERPASS_URL, data=query, timeout=30)
        data = r.json()
    except Exception:
        return []

    hospitals = []

    for el in data.get("elements", []):
        tags = el.get("tags", {})

        hospitals.append({
            "name": tags.get("name", "Unknown Hospital"),
            "address": tags.get("addr:full")
                or tags.get("addr:street", ""),
            "lat": el.get("lat") or el.get("center", {}).get("lat"),
            "lon": el.get("lon") or el.get("center", {}).get("lon"),
            "verified": False,
            "specialties": [],
        })

    return hospitals


# ============================================================
# ALIAS RESOLUTION
# ============================================================

def resolve_alias(name: str) -> str:
    doc = hospital_aliases.find_one({"alias": name.lower()})
    return doc["canonical"] if doc else name


# ============================================================
# MERGE VERIFIED HOSPITALS (POSTGRES)
# ============================================================

def merge_verified(hospitals: List[Dict]) -> List[Dict]:
    with engine.begin() as conn:
        verified = conn.execute(text("""
            SELECT id, name, specialties, verified
            FROM hospitals
        """)).mappings().all()

    verified_map = {
        v["name"].lower(): dict(v)
        for v in verified
    }

    for h in hospitals:
        canon = resolve_alias(h["name"]).lower()

        if canon in verified_map:
            v = verified_map[canon]

            h["verified"] = True
            h["hospital_id"] = v["id"]
            h["specialties"] = v.get("specialties") or []

    return hospitals


# ============================================================
# MAIN SERVICE
# ============================================================

def get_nearby_hospitals(city: str, radius: int = 5000):

    cache_key = f"{city.lower()}_{radius}"

    # ---------- CACHE ----------
    cached = get_cached_hospitals(cache_key)
    if cached:
        return cached

    # ---------- GEO ----------
    coords = geocode_city(city)
    if not coords:
        return []

    lat, lon = coords

    # ---------- FETCH ----------
    hospitals = fetch_hospitals(lat, lon, radius)

    # ---------- MERGE VERIFIED ----------
    hospitals = merge_verified(hospitals)

    # ---------- CACHE ----------
    cache_hospitals(cache_key, hospitals)

    return hospitals