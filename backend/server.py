from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import uuid
import logging
import bcrypt
import jwt
from datetime import datetime, timezone, timedelta, date
from typing import Optional, List

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr, ConfigDict

# ────────────────────────── DB ──────────────────────────
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# ────────────────────────── APP ──────────────────────────
app = FastAPI(title="Hustler Haberdashery API")
api = APIRouter(prefix="/api")

JWT_ALGORITHM = "HS256"
DAILY_EARN_CAP = 20  # SZNX per day
EARN_RATE = 1  # SZNX per 10 min ping

FEATURED_STREAM = {
    "id": "BRONG_AHAFO_BADNESS",
    "title": "Brong Ahafo Badness",
    "tagline": "The Streets of Ghana meet the Ghost Node of Philly",
    "starring": "Shug White & The Hood Associates",
    "description": "High-fidelity street gospel from the trenches to the throne. Full uncut frequency now streaming — exclusively on Watu Basic tier and up.",
    "image": "https://images.unsplash.com/photo-1627740660376-bc7506720b8a?w=1920&q=80",
    "backdrop": "https://images.unsplash.com/photo-1641650265007-b2db704cd9f3?w=1920&q=80",
    "duration": "1h 42m",
    "rating": "TV-MA",
    "tier_required": "Watu Basic",
}

INFRASTRUCTURE = {
    "cdn": "Cloudflare Warp Tunnel",
    "roku_dev": "10.0.0.92",
    "roku_channel": "858946",
    "roku_code": "PCRDTJV",
    "regions": ["Kenya", "Tanzania", "South Africa", "USA", "Global"],
}

SOVEREIGN_SEAL = {
    "block": 944418,
    "frequency": 2674,
    "seal": "DUAL_WIELD",
    "project": "FLIXX ENGINE · SSP SCEPTER PHOENIX GLOBAL",
    "referral_anchor": "SZN-2674-858946",
    "chain": "CRONOS",
    "ledger": "D1_SOVEREIGN",
    "partnership": {
        "lead": "SZNX_METAVERSE",
        "strategic_partner": "DEFIANCE_DFX",
        "role": "STRATEGIC_AND_MANAGING_PARTNER",
        "signature": "DFX×SZNX/2674"
    },
    "treasury": {
        "solana": "5AW1ruQwBCfJ8zR5JVk1PH1ZSYZQTzMMsKaeKYW8wbwc",
        "chain_id": 25,
        "dex": "VVS Finance",
        "fiat_policy": "410_GONE"
    }
}

# Watch-to-Earn sectors
WATCH_SECTORS = [
    {"id": "CARLIN", "name": "Carlin Archive", "description": "Comedy archive · unaired sets", "earn_bonus": 1.0, "color": "#CCFF00", "poster": "https://images.unsplash.com/photo-1627740660376-bc7506720b8a"},
    {"id": "STAR_WARS", "name": "Star Wars Canon", "description": "Full saga · rebellion edits", "earn_bonus": 1.0, "color": "#00F0FF", "poster": "https://images.unsplash.com/photo-1641650265007-b2db704cd9f3"},
    {"id": "TREK", "name": "Trek Federation", "description": "Federation logs · TNG to Picard", "earn_bonus": 1.2, "color": "#F5C518", "poster": "https://images.pexels.com/photos/7513460/pexels-photo-7513460.jpeg"},
    {"id": "SZNX_PROMO_CRYPTO_V1", "name": "SZN Promo", "description": "Watch-to-Earn onboarding", "earn_bonus": 1.0, "color": "#FF2A2A", "poster": "https://images.pexels.com/photos/5869890/pexels-photo-5869890.jpeg"},
]

MEMBERSHIP_TIERS = {
    "global": [
        {"tier": "SZN Citizen", "price_usd": 2, "price_sznx": 50, "access": "Standard content"},
        {"tier": "SZN Sovereign", "price_usd": 4, "price_sznx": 100, "access": "Full archive"},
        {"tier": "SZN Elite", "price_usd": 6, "price_sznx": 150, "access": "Full archive + Law Library"},
    ],
    "watu_africa": [
        {"tier": "WATU Basic", "price_usd": 2, "price_sznx": 50, "access": "2 Collections"},
        {"tier": "WATU Sovereign", "price_usd": 4, "price_sznx": 100, "access": "5 Collections"},
        {"tier": "WATU Elite", "price_usd": 6, "price_sznx": 150, "access": "Full Archive + Law Library"},
    ],
    "accepted": ["Solana (SOL)", "Cronos / SZN", "USDT via VVS Finance"],
    "rejected": ["Fiat / PayPal / Stripe / M-Pesa direct — 410 Gone"],
    "onramp_watu": [
        "Buy USDT on Binance P2P using Airtel Money",
        "Swap USDT → SZN on VVS Finance (Cronos Chain)",
        "Send SZN to treasury wallet",
        "Paste tx hash → access unlocked instantly"
    ]
}

# ────────────────────────── MODELS ──────────────────────────
class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    name: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserOut(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    email: str
    name: Optional[str] = None
    role: str = "citizen"
    created_at: datetime

class WatchPing(BaseModel):
    content_id: str
    module: str = "SZNXPromoPlayer"
    sector: Optional[str] = None

class LedgerEntry(BaseModel):
    id: str
    user_id: str
    amount: int
    reason: str
    content_id: str
    module: str
    timestamp: datetime

# ────────────────────────── AUTH HELPERS ──────────────────────────
def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

def verify_password(pw: str, hashed: str) -> bool:
    return bcrypt.checkpw(pw.encode("utf-8"), hashed.encode("utf-8"))

def _secret() -> str:
    return os.environ["JWT_SECRET"]

def create_access_token(user_id: str, email: str) -> str:
    payload = {"sub": user_id, "email": email,
               "exp": datetime.now(timezone.utc) + timedelta(minutes=60 * 24),
               "type": "access",
               "partner_sig": "DFX×SZNX/2674",
               "partner_lead": "SZNX_METAVERSE",
               "strategic_partner": "DEFIANCE_DFX"}
    return jwt.encode(payload, _secret(), algorithm=JWT_ALGORITHM)

def create_refresh_token(user_id: str) -> str:
    payload = {"sub": user_id,
               "exp": datetime.now(timezone.utc) + timedelta(days=7),
               "type": "refresh"}
    return jwt.encode(payload, _secret(), algorithm=JWT_ALGORITHM)

def set_auth_cookies(response: Response, access: str, refresh: str):
    response.set_cookie("access_token", access, httponly=True, secure=True, samesite="none", max_age=86400, path="/")
    response.set_cookie("refresh_token", refresh, httponly=True, secure=True, samesite="none", max_age=604800, path="/")

def clear_auth_cookies(response: Response):
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")

async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            token = auth[7:]
    if not token:
        raise HTTPException(401, "Not authenticated")
    try:
        payload = jwt.decode(token, _secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(401, "Invalid token type")
        user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
        if not user:
            raise HTTPException(401, "User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(401, "Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(401, "Invalid token")

def serialize_user(u: dict) -> dict:
    return {
        "id": u["id"],
        "email": u["email"],
        "name": u.get("name"),
        "role": u.get("role", "citizen"),
        "created_at": u["created_at"] if isinstance(u["created_at"], str) else u["created_at"].isoformat(),
    }

# ────────────────────────── AUTH ROUTES ──────────────────────────
@api.post("/auth/register")
async def register(data: UserRegister, response: Response):
    email = data.email.lower().strip()
    if await db.users.find_one({"email": email}):
        raise HTTPException(400, "Email already registered")
    user_doc = {
        "id": str(uuid.uuid4()),
        "email": email,
        "password_hash": hash_password(data.password),
        "name": data.name or email.split("@")[0],
        "role": "citizen",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.users.insert_one(user_doc)
    access = create_access_token(user_doc["id"], email)
    refresh = create_refresh_token(user_doc["id"])
    set_auth_cookies(response, access, refresh)
    return {"user": serialize_user(user_doc), "access_token": access}

@api.post("/auth/login")
async def login(data: UserLogin, response: Response):
    email = data.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(401, "Invalid credentials")
    access = create_access_token(user["id"], email)
    refresh = create_refresh_token(user["id"])
    set_auth_cookies(response, access, refresh)
    return {"user": serialize_user(user), "access_token": access}

@api.post("/auth/logout")
async def logout(response: Response):
    clear_auth_cookies(response)
    return {"ok": True}

@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return serialize_user(user)

@api.post("/auth/refresh")
async def refresh_token(request: Request, response: Response):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(401, "No refresh token")
    try:
        payload = jwt.decode(token, _secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "refresh":
            raise HTTPException(401, "Invalid token type")
        user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
        if not user:
            raise HTTPException(401, "User not found")
        access = create_access_token(user["id"], user["email"])
        response.set_cookie("access_token", access, httponly=True, secure=True, samesite="none", max_age=86400, path="/")
        return {"access_token": access}
    except jwt.InvalidTokenError:
        raise HTTPException(401, "Invalid refresh token")

# ────────────────────────── SZNX LEDGER (MOCKED on MongoDB) ──────────────────────────
def _today_key() -> str:
    return datetime.now(timezone.utc).date().isoformat()

@api.get("/sznx/balance")
async def sznx_balance(user: dict = Depends(get_current_user)):
    total = 0
    today_total = 0
    today = _today_key()
    async for entry in db.sznx_ledger.find({"user_id": user["id"]}, {"_id": 0}):
        total += entry.get("amount", 0)
        ts = entry.get("timestamp", "")
        if isinstance(ts, str) and ts.startswith(today):
            today_total += entry.get("amount", 0)
    return {
        "balance": total,
        "daily_earned": today_total,
        "daily_cap": DAILY_EARN_CAP,
        "rate": f"+{EARN_RATE} SZNX / 10 min",
        "chain": SOVEREIGN_SEAL["chain"],
        "ledger": SOVEREIGN_SEAL["ledger"],
    }

@api.post("/sznx/watch-ping")
async def watch_ping(ping: WatchPing, user: dict = Depends(get_current_user)):
    today = _today_key()
    today_total = 0
    async for entry in db.sznx_ledger.find({"user_id": user["id"]}, {"_id": 0}):
        ts = entry.get("timestamp", "")
        if isinstance(ts, str) and ts.startswith(today):
            today_total += entry.get("amount", 0)
    if today_total >= DAILY_EARN_CAP:
        return {"credited": 0, "reason": "DAILY_CAP_REACHED", "daily_earned": today_total, "daily_cap": DAILY_EARN_CAP}

    # Zeus Overclock multiplier
    multiplier = 1
    user_doc = await db.users.find_one({"id": user["id"]}, {"_id": 0}) or {}
    until = user_doc.get("overclock_until")
    if until:
        try:
            if datetime.fromisoformat(until) > datetime.now(timezone.utc):
                multiplier = 2
        except Exception:
            pass

    amount = EARN_RATE * multiplier
    # respect cap
    if today_total + amount > DAILY_EARN_CAP:
        amount = DAILY_EARN_CAP - today_total

    entry = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "amount": amount,
        "reason": "WATCH_TO_EARN",
        "content_id": ping.content_id,
        "module": ping.module,
        "sector": ping.sector or "SZNX_PROMO_CRYPTO_V1",
        "multiplier": multiplier,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    await db.sznx_ledger.insert_one(entry)
    return {"credited": amount, "multiplier": multiplier, "daily_earned": today_total + amount, "daily_cap": DAILY_EARN_CAP, "entry_id": entry["id"]}

@api.get("/sznx/ledger")
async def sznx_ledger(user: dict = Depends(get_current_user)):
    entries = []
    async for e in db.sznx_ledger.find({"user_id": user["id"]}, {"_id": 0}).sort("timestamp", -1).limit(50):
        entries.append(e)
    return {"entries": entries}

# ────────────────────────── MODULES & CONTENT ──────────────────────────
MODULES = [
    {"key": "CerebroLiveNode", "title": "Live Stream", "subtitle": "Your home stream node", "freq": "HOME", "status": "LIVE", "accent": "#29ABE2"},
    {"key": "IPTVPlayer", "title": "Free Live TV", "subtitle": "12 channels streaming now", "freq": "LIVE", "status": "LIVE", "accent": "#E50914"},
    {"key": "SZNXPromoPlayer", "title": "Watch & Earn", "subtitle": "Earn 1 SZN every 10 minutes", "freq": "W2E", "status": "LIVE", "accent": "#22C55E"},
    {"key": "HaberdasheryShoppe", "title": "Shop", "subtitle": "Hustler Haberdashery retail", "freq": "SHOP", "status": "LIVE", "accent": "#F5C518"},
    {"key": "UltronHive", "title": "Creators", "subtitle": "Featured talent & crew", "freq": "TEAM", "status": "LIVE", "accent": "#29ABE2"},
    {"key": "ZionContentGrid", "title": "On Demand", "subtitle": "Movies & series library", "freq": "VOD", "status": "LIVE", "accent": "#E50914"},
    {"key": "ShugifyPlayer", "title": "Shugify", "subtitle": "Music & street gospel", "freq": "AUDIO", "status": "LIVE", "accent": "#F5C518"},
    {"key": "DJSoundwaveVault", "title": "DJ Mixes", "subtitle": "Live sets & mixtapes", "freq": "MIXES", "status": "LIVE", "accent": "#29ABE2"},
]

@api.get("/modules")
async def list_modules():
    return {"modules": MODULES, "seal": SOVEREIGN_SEAL}

@api.get("/sovereign/seal")
async def sovereign_seal():
    return SOVEREIGN_SEAL

IPTV_CHANNELS = [
    {"id": "ch-01", "name": "HH Live", "category": "Featured", "viewers": 2674},
    {"id": "ch-02", "name": "Africa 24", "category": "News", "viewers": 1858},
    {"id": "ch-03", "name": "Kung Fu Kingdom", "category": "Action", "viewers": 944},
    {"id": "ch-04", "name": "Cinema Noir", "category": "Classics", "viewers": 412},
    {"id": "ch-05", "name": "Nairobi Today", "category": "Local", "viewers": 618},
    {"id": "ch-06", "name": "Black Cinema", "category": "Films", "viewers": 277},
    {"id": "ch-07", "name": "HH Shop TV", "category": "Retail", "viewers": 134},
    {"id": "ch-08", "name": "Talk Africa", "category": "Talk", "viewers": 89},
    {"id": "ch-09", "name": "DJ Live", "category": "Music", "viewers": 356},
    {"id": "ch-10", "name": "Street Food", "category": "Food", "viewers": 202},
    {"id": "ch-11", "name": "Reading Room", "category": "Literature", "viewers": 77},
    {"id": "ch-12", "name": "Sports 24/7", "category": "Sports", "viewers": 512},
]

@api.get("/content/iptv")
async def iptv():
    return {"channels": IPTV_CHANNELS}

ZION_POSTERS = [
    {"id": "z1", "title": "Brong Ahafo Badness", "year": 2026, "genre": "Drama", "image": "https://images.unsplash.com/photo-1627740660376-bc7506720b8a"},
    {"id": "z2", "title": "Black History: Uncut", "year": 2026, "genre": "Documentary", "image": "https://images.unsplash.com/photo-1641650265007-b2db704cd9f3"},
    {"id": "z3", "title": "Kung Fu Classics", "year": 2025, "genre": "Action", "image": "https://images.pexels.com/photos/7513460/pexels-photo-7513460.jpeg"},
    {"id": "z4", "title": "Cinema Noir", "year": 2024, "genre": "Thriller", "image": "https://images.pexels.com/photos/5869890/pexels-photo-5869890.jpeg"},
    {"id": "z5", "title": "Nairobi Nights", "year": 2026, "genre": "Drama", "image": "https://images.unsplash.com/photo-1759047770373-ac478dcc2d3c"},
    {"id": "z6", "title": "The Hustle Diaries", "year": 2026, "genre": "Reality", "image": "https://images.unsplash.com/photo-1773982594022-6c0d369b4fff"},
]

@api.get("/content/zion")
async def zion():
    return {"posters": ZION_POSTERS}

SHOPPE_PRODUCTS = [
    {"id": "s1", "title": "HH Signature Hoodie", "price": "$89", "currency": "USDT / M-Pesa / SZN", "image": "https://images.unsplash.com/photo-1711387718409-a05f62a3dc39"},
    {"id": "s2", "title": "Haberdashery Crewneck", "price": "$74", "currency": "USDT / M-Pesa / SZN", "image": "https://images.unsplash.com/photo-1773848091749-c7a0c4c4b851"},
    {"id": "s3", "title": "Classic White Pullover", "price": "$82", "currency": "USDT / M-Pesa / SZN", "image": "https://images.unsplash.com/photo-1632682582909-2b3a2581eef7"},
]

@api.get("/content/shoppe")
async def shoppe():
    return {"products": SHOPPE_PRODUCTS}

HIVE_SEATS = [
    {"seat": 11, "name": "Shug White", "role": "Founder · Creator", "status": "ACTIVE", "signal": "100%"},
    {"seat": 13, "name": "The Hood Associates", "role": "Cast · Brong Ahafo", "status": "ACTIVE", "signal": "98%"},
    {"seat": 14, "name": "DJ Nightsky", "role": "Resident DJ", "status": "ACTIVE", "signal": "96%"},
    {"seat": 15, "name": "Amina K.", "role": "Nairobi Correspondent", "status": "ACTIVE", "signal": "94%"},
    {"seat": 16, "name": "Brother Malik", "role": "Host · Talk Africa", "status": "ACTIVE", "signal": "92%"},
    {"seat": 17, "name": "Priya S.", "role": "Editor · Cinema Noir", "status": "ACTIVE", "signal": "88%"},
]

@api.get("/content/hive")
async def hive():
    return {"seats": HIVE_SEATS}

DJ_MIXES = [
    {"id": "dj1", "title": "Soundwave · Signal 2674", "duration": "62:14", "plays": 8946, "image": "https://images.unsplash.com/photo-1550520115-e9b95e845e4c"},
    {"id": "dj2", "title": "Denon Glow · Dual Wield", "duration": "48:02", "plays": 5122, "image": "https://images.pexels.com/photos/11900602/pexels-photo-11900602.jpeg"},
    {"id": "dj3", "title": "Low Light Prophecy", "duration": "71:30", "plays": 3302, "image": "https://images.pexels.com/photos/33253282/pexels-photo-33253282.jpeg"},
]

@api.get("/content/dj-vault")
async def dj_vault():
    return {"mixes": DJ_MIXES}

@api.get("/content/sectors")
async def sectors():
    return {"sectors": WATCH_SECTORS, "rate": f"+{EARN_RATE} SZNX / 10 min", "daily_cap": DAILY_EARN_CAP}

@api.get("/membership/tiers")
async def membership_tiers():
    return MEMBERSHIP_TIERS

@api.get("/partnership")
async def partnership():
    return {
        "lead": "SZNX_METAVERSE",
        "strategic_partner": "DEFIANCE_DFX",
        "role": "STRATEGIC_AND_MANAGING_PARTNER",
        "signature": "DFX×SZNX/2674",
        "dfx_directives": [
            "MAP_TACTICAL_MARKET_EXPANSION",
            "OVERSEE_CITIZEN_RECRUITMENT_DRIVE",
            "VALIDATE_FORCE_MULTIPLIED_EXTRACTION"
        ],
        "status": "OPERATIONAL_EXCELLENCE"
    }

@api.get("/content/featured")
async def featured():
    return {"featured": FEATURED_STREAM, "infrastructure": INFRASTRUCTURE}

# ────────────────────────── COUNCIL · BOND · I2E · REFERRAL ──────────────────────────
COUNCIL = [
    {"id": "SOLOMON", "name": "King Solomon", "role": "The Architect",
     "utility": "Provides the geometric framework for the 8 sectors. Build custom data ziggurats.",
     "action": "REORDER_SECTORS", "icon": "Crown", "color": "#F5C518"},
    {"id": "ZEUS", "name": "Zeus", "role": "The System Admin",
     "utility": "Overclock utility: temporary surge to W2E accrual via lightning multipliers.",
     "action": "OVERCLOCK", "icon": "Zap", "color": "#29ABE2"},
    {"id": "MERCURY", "name": "Mercury", "role": "The Hyper-Courier",
     "utility": "1% Lifetime Golden Handshake — automated commissions on every direct referral.",
     "action": "REFERRAL_PORTAL", "icon": "Send", "color": "#22C55E"},
]

BOND = {
    "guarantee_usd": 15_570_000_000,        # $15.57B sovereign guarantee bond
    "btc_anchor_units": 217_303,            # 217,303 BTC L1 Anchor
    "title": "Sovereign Guarantee",
    "underwriter": "DFX × SZNX Strategic Partnership",
    "anchor_chain": "Bitcoin L1",
    "label": "$15.57B Bond · 217,303 BTC L1 Anchor",
}

@api.get("/council")
async def council():
    return {"council": COUNCIL, "bond": BOND}

@api.get("/sovereign/bond")
async def sovereign_bond():
    return BOND

# ────────────────────────── DFX Hourly BTC Reconciliation ──────────────────────────
DECREE_TEXT = (
    "WATU TV AFRICA IS LIVE — STRINGS SEVERED.\n"
    "Sovereign Guarantee: $15.57B · Bitcoin L1 Anchor: 217,303 BTC.\n"
    "Watch-to-Earn live · 1% Lifetime via SZN-2674-858946.\n"
    "Pay in USDT, SZN on Cronos, or Airtel→USDT→SZN. No banks. No gatekeepers.\n"
    "Roku PCRDTJV · thehustlerhaberdashery.com\n"
    "#WatuTV #SZN #BrongAhafoBadness #SovereignStack"
)

@api.get("/dfx/reconciliation")
async def dfx_reconciliation():
    """Hourly BTC audit pulse. Returns last reconciled timestamp + next reconcile in seconds."""
    now = datetime.now(timezone.utc)
    epoch_hour = int(now.timestamp() // 3600)
    last_reconciled = datetime.fromtimestamp(epoch_hour * 3600, tz=timezone.utc)
    next_reconcile = datetime.fromtimestamp((epoch_hour + 1) * 3600, tz=timezone.utc)
    return {
        "btc_anchor_units": BOND["btc_anchor_units"],
        "stat_label": "217,303 BTC L1",
        "status": "RECONCILED",
        "auditor": "DFX Strategic Arm",
        "interval_sec": 3600,
        "last_reconciled_at": last_reconciled.isoformat(),
        "next_reconcile_at": next_reconcile.isoformat(),
        "decree_text": DECREE_TEXT,
        "war_chest_usd": BOND["guarantee_usd"],
        "anchor_id": "SZN-2674-858946",
    }

class I2EAction(BaseModel):
    action: str  # "like" | "share" | "survey"
    target: str  # what was liked/shared (e.g., "DFX_PARTNERSHIP" or content_id)

I2E_RATES = {"like": 1, "share": 2, "survey": 3}
I2E_DAILY_CAP = 5  # extra cap on top of W2E

def _is_today(ts: str) -> bool:
    return isinstance(ts, str) and ts.startswith(_today_key())

@api.post("/i2e/credit")
async def i2e_credit(payload: I2EAction, user: dict = Depends(get_current_user)):
    amount = I2E_RATES.get(payload.action.lower())
    if amount is None:
        raise HTTPException(400, "Invalid I2E action")
    today_total = 0
    async for entry in db.sznx_ledger.find({"user_id": user["id"], "reason": "I2E"}, {"_id": 0}):
        if _is_today(entry.get("timestamp", "")):
            today_total += entry.get("amount", 0)
    if today_total + amount > I2E_DAILY_CAP:
        return {"credited": 0, "reason": "I2E_DAILY_CAP_REACHED", "i2e_today": today_total, "i2e_cap": I2E_DAILY_CAP}
    entry = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "amount": amount,
        "reason": "I2E",
        "action": payload.action.lower(),
        "target": payload.target,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    await db.sznx_ledger.insert_one(entry)
    return {"credited": amount, "i2e_today": today_total + amount, "i2e_cap": I2E_DAILY_CAP, "entry_id": entry["id"]}

@api.post("/sznx/overclock")
async def sznx_overclock(user: dict = Depends(get_current_user)):
    """Zeus overclock — 60-second 2x multiplier. Limited to once per 6h."""
    now = datetime.now(timezone.utc)
    user_doc = await db.users.find_one({"id": user["id"]}, {"_id": 0}) or {}
    last_overclock = user_doc.get("last_overclock_at")
    if last_overclock:
        try:
            elapsed = (now - datetime.fromisoformat(last_overclock)).total_seconds()
        except Exception:
            elapsed = 1e9
        if elapsed < 6 * 3600:
            return {"activated": False, "reason": "COOLDOWN", "next_available_in_sec": int(6*3600 - elapsed)}
    until = (now + timedelta(seconds=60)).isoformat()
    await db.users.update_one({"id": user["id"]}, {"$set": {"overclock_until": until, "last_overclock_at": now.isoformat()}})
    return {"activated": True, "multiplier": 2, "until": until, "duration_sec": 60}

@api.get("/sznx/overclock/status")
async def overclock_status(user: dict = Depends(get_current_user)):
    user_doc = await db.users.find_one({"id": user["id"]}, {"_id": 0}) or {}
    until = user_doc.get("overclock_until")
    last = user_doc.get("last_overclock_at")
    now = datetime.now(timezone.utc)
    active = False
    remaining = 0
    if until:
        try:
            t = datetime.fromisoformat(until)
            if t > now:
                active = True
                remaining = int((t - now).total_seconds())
        except Exception:
            pass
    cooldown_remaining = 0
    if last:
        try:
            elapsed = (now - datetime.fromisoformat(last)).total_seconds()
            cooldown_remaining = max(0, int(6*3600 - elapsed))
        except Exception:
            pass
    return {"active": active, "remaining_sec": remaining, "multiplier": 2, "cooldown_remaining_sec": cooldown_remaining}

@api.get("/referral")
async def referral_info(user: dict = Depends(get_current_user)):
    code = f"SZN-2674-{user['id'][:8].upper()}"
    refs = []
    async for r in db.referrals.find({"referrer_id": user["id"]}, {"_id": 0}):
        refs.append(r)
    earned = sum(r.get("commission_credited", 0) for r in refs)
    return {
        "referral_code": code,
        "share_url": f"https://app.thehustlerhaberdashery.com/r/{code}",
        "lifetime_pct": 1,
        "total_referrals": len(refs),
        "lifetime_commission_sznx": earned,
        "anchor": "SZN-2674-858946",
    }

class ReferralCredit(BaseModel):
    referrer_code: str
    activity_amount: int  # SZN earned by referee — 1% goes to referrer

@api.post("/referral/credit")
async def referral_credit(p: ReferralCredit, user: dict = Depends(get_current_user)):
    """Mock 1% Lifetime — when a referee earns N SZN, referrer gets max(1, floor(N * 0.01))."""
    suffix = p.referrer_code.split("-")[-1].lower()
    referrer = None
    async for u in db.users.find({}, {"_id": 0, "id": 1}):
        if u["id"][:8] == suffix:
            referrer = u
            break
    if not referrer:
        raise HTTPException(404, "Referrer not found")
    if referrer["id"] == user["id"]:
        raise HTTPException(400, "Self-referral not allowed")
    # one-time per referrer/referee pair
    existing = await db.referrals.find_one({"referrer_id": referrer["id"], "referee_id": user["id"]})
    if existing:
        raise HTTPException(409, "Referral already credited")
    commission = max(1, int(p.activity_amount * 0.01))
    entry = {
        "id": str(uuid.uuid4()),
        "user_id": referrer["id"],
        "amount": commission,
        "reason": "REFERRAL_1PCT",
        "from_user": user["id"],
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    await db.sznx_ledger.insert_one(entry)
    await db.referrals.insert_one({
        "id": str(uuid.uuid4()),
        "referrer_id": referrer["id"],
        "referee_id": user["id"],
        "activity_amount": p.activity_amount,
        "commission_credited": commission,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    })
    return {"credited_to_referrer": commission, "referrer_id": referrer["id"]}

SHUGIFY_TRACKS = [
    {"id": "sg1", "title": "Street Gospel, Vol. 1", "artist": "Shug White", "duration": "4:12"},
    {"id": "sg2", "title": "Brong Ahafo Badness (Intro)", "artist": "Shug White & Hood Associates", "duration": "3:48"},
    {"id": "sg3", "title": "Philly to Accra", "artist": "Shug White", "duration": "5:02"},
    {"id": "sg4", "title": "Trenches to Throne", "artist": "Shug White", "duration": "4:27"},
]

@api.get("/content/shugify")
async def shugify():
    return {"tracks": SHUGIFY_TRACKS}

CEREBRO_STATUS = {
    "node": "CEREBRO_NODE",
    "host": "cerebro.thehustlerhaberdashery.com",
    "port": 7860,
    "status": "LIVE",
    "voice_ai": "ARMED",
    "frequency": "2674hz",
    "voice_id": "weA4Q36twV5kwSaTEL0Q",
    "webxr": "ARMED",
    "uptime_pct": 99.87,
    "last_beacon": datetime.now(timezone.utc).isoformat(),
}

@api.get("/content/cerebro")
async def cerebro():
    # refresh last_beacon
    CEREBRO_STATUS["last_beacon"] = datetime.now(timezone.utc).isoformat()
    return CEREBRO_STATUS

# ────────────────────────── HEALTH ──────────────────────────
@api.get("/")
async def root():
    return {"project": SOVEREIGN_SEAL["project"], "status": "LIVE", "seal": SOVEREIGN_SEAL["seal"]}

# ────────────────────────── MOUNT + CORS ──────────────────────────
app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ────────────────────────── STARTUP ──────────────────────────
@app.on_event("startup")
async def _startup():
    await db.users.create_index("email", unique=True)
    await db.sznx_ledger.create_index([("user_id", 1), ("timestamp", -1)])
    admin_email = os.environ.get("ADMIN_EMAIL", "sovereign@flixx.engine")
    admin_password = os.environ.get("ADMIN_PASSWORD", "FLIXX2674")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "name": "Admin",
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logger.info("Seeded admin: %s", admin_email)
    else:
        # keep existing user but update name & role to mainstream
        await db.users.update_one({"email": admin_email}, {"$set": {"name": "Admin", "role": "admin"}})
        if not verify_password(admin_password, existing["password_hash"]):
            await db.users.update_one({"email": admin_email}, {"$set": {"password_hash": hash_password(admin_password)}})

@app.on_event("shutdown")
async def _shutdown():
    client.close()
