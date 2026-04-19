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
app = FastAPI(title="FLIXX ENGINE · SSP SCEPTER PHOENIX GLOBAL")
api = APIRouter(prefix="/api")

JWT_ALGORITHM = "HS256"
DAILY_EARN_CAP = 20  # SZNX per day
EARN_RATE = 1  # SZNX per 10 min ping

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
    {"id": "CARLIN", "name": "Carlin Archive", "description": "Comedy sovereignty · unaired sets", "earn_bonus": 1.0, "color": "#CCFF00", "poster": "https://images.unsplash.com/photo-1627740660376-bc7506720b8a"},
    {"id": "STAR_WARS", "name": "Star Wars Canon", "description": "Rebellion frequency · full saga", "earn_bonus": 1.0, "color": "#00F0FF", "poster": "https://images.unsplash.com/photo-1641650265007-b2db704cd9f3"},
    {"id": "SZNX_PROMO_CRYPTO_V1", "name": "SZNX Promo", "description": "Watch-to-Earn onboarding", "earn_bonus": 1.0, "color": "#FF2A2A", "poster": "https://images.pexels.com/photos/7513460/pexels-photo-7513460.jpeg"},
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
        "partner_signature": "DFX×SZNX/2674",
        "partnership": {"lead": "SZNX_METAVERSE", "strategic_partner": "DEFIANCE_DFX"},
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
    entry = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "amount": EARN_RATE,
        "reason": "WATCH_TO_EARN",
        "content_id": ping.content_id,
        "module": ping.module,
        "sector": ping.sector or "SZNX_PROMO_CRYPTO_V1",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    await db.sznx_ledger.insert_one(entry)
    return {"credited": EARN_RATE, "daily_earned": today_total + EARN_RATE, "daily_cap": DAILY_EARN_CAP, "entry_id": entry["id"]}

@api.get("/sznx/ledger")
async def sznx_ledger(user: dict = Depends(get_current_user)):
    entries = []
    async for e in db.sznx_ledger.find({"user_id": user["id"]}, {"_id": 0}).sort("timestamp", -1).limit(50):
        entries.append(e)
    return {"entries": entries}

# ────────────────────────── MODULES & CONTENT ──────────────────────────
MODULES = [
    {"key": "CerebroLiveNode", "title": "Cerebro Live Node", "subtitle": "Voice AI · Jellyfin Core", "freq": "2674", "status": "LIVE", "accent": "#00F0FF"},
    {"key": "IPTVPlayer", "title": "IPTV Player", "subtitle": "27-channel live broadcast", "freq": "LIVE", "status": "LIVE", "accent": "#FF2A2A"},
    {"key": "SZNXPromoPlayer", "title": "SZNX Promo Player", "subtitle": "Watch-to-Earn · 1 SZNX / 10 min", "freq": "W2E", "status": "LIVE", "accent": "#CCFF00"},
    {"key": "HaberdasheryShoppe", "title": "Haberdashery Shoppe", "subtitle": "Private Membership Storefront", "freq": "SHOP", "status": "LIVE", "accent": "#E0E0E0"},
    {"key": "UltronHive", "title": "Ultron Hive", "subtitle": "Sovereign Agent Council · 6 Seats", "freq": "HIVE", "status": "LIVE", "accent": "#00F0FF"},
    {"key": "ZionContentGrid", "title": "Zion Content Grid", "subtitle": "Ordinals · BRC-20 · Ledger", "freq": "GRID", "status": "LIVE", "accent": "#FF2A2A"},
    {"key": "ShugifyPlayer", "title": "Shugify Player", "subtitle": "Sovereign Audio Stream", "freq": "AUDIO", "status": "LIVE", "accent": "#CCFF00"},
    {"key": "DJSoundwaveVault", "title": "DJ Soundwave Vault", "subtitle": "Seat 16 · Mix Vault", "freq": "VAULT", "status": "LIVE", "accent": "#00F0FF"},
]

@api.get("/modules")
async def list_modules():
    return {"modules": MODULES, "seal": SOVEREIGN_SEAL}

@api.get("/sovereign/seal")
async def sovereign_seal():
    return SOVEREIGN_SEAL

IPTV_CHANNELS = [
    {"id": "ch-01", "name": "CEREBRO ONE", "category": "AI Voice", "viewers": 2674},
    {"id": "ch-02", "name": "SCEPTER CORE", "category": "Sovereign", "viewers": 1858},
    {"id": "ch-03", "name": "SUZERAIN GLOBAL", "category": "Command", "viewers": 944},
    {"id": "ch-04", "name": "PHOENIX RISE", "category": "Culture", "viewers": 412},
    {"id": "ch-05", "name": "THANOS FEED", "category": "News", "viewers": 618},
    {"id": "ch-06", "name": "ZION GRID", "category": "Ordinals", "viewers": 277},
    {"id": "ch-07", "name": "HABERDASHERY TV", "category": "Shoppe", "viewers": 134},
    {"id": "ch-08", "name": "SHUG COUNCIL", "category": "Governance", "viewers": 89},
    {"id": "ch-09", "name": "DJ SOUNDWAVE", "category": "Mix Vault", "viewers": 356},
    {"id": "ch-10", "name": "LANGOLIERS MINE", "category": "Miners", "viewers": 202},
    {"id": "ch-11", "name": "BANNED BOOKS", "category": "Library", "viewers": 77},
    {"id": "ch-12", "name": "ORACLE FEED", "category": "Oracle", "viewers": 512},
]

@api.get("/content/iptv")
async def iptv():
    return {"channels": IPTV_CHANNELS}

ZION_POSTERS = [
    {"id": "z1", "title": "Cybertronian Glyphs", "year": 2026, "genre": "Sci-Fi", "image": "https://images.unsplash.com/photo-1627740660376-bc7506720b8a"},
    {"id": "z2", "title": "Mechanical Genesis", "year": 2026, "genre": "Doc", "image": "https://images.unsplash.com/photo-1641650265007-b2db704cd9f3"},
    {"id": "z3", "title": "Block 944418", "year": 2026, "genre": "Thriller", "image": "https://images.pexels.com/photos/7513460/pexels-photo-7513460.jpeg"},
    {"id": "z4", "title": "Dual Wield", "year": 2026, "genre": "Action", "image": "https://images.pexels.com/photos/5869890/pexels-photo-5869890.jpeg"},
    {"id": "z5", "title": "Liquid Metal", "year": 2026, "genre": "Sci-Fi", "image": "https://images.unsplash.com/photo-1759047770373-ac478dcc2d3c"},
    {"id": "z6", "title": "Holographic City", "year": 2026, "genre": "Cyberpunk", "image": "https://images.unsplash.com/photo-1773982594022-6c0d369b4fff"},
]

@api.get("/content/zion")
async def zion():
    return {"posters": ZION_POSTERS}

SHOPPE_PRODUCTS = [
    {"id": "s1", "title": "FLIXX Sovereign Hoodie", "price": "$89", "currency": "USDT/M-Pesa", "image": "https://images.unsplash.com/photo-1711387718409-a05f62a3dc39"},
    {"id": "s2", "title": "Dual-Wield Crewneck", "price": "$74", "currency": "USDT/M-Pesa", "image": "https://images.unsplash.com/photo-1773848091749-c7a0c4c4b851"},
    {"id": "s3", "title": "Scepter White Pullover", "price": "$82", "currency": "USDT/M-Pesa", "image": "https://images.unsplash.com/photo-1632682582909-2b3a2581eef7"},
]

@api.get("/content/shoppe")
async def shoppe():
    return {"products": SHOPPE_PRODUCTS}

HIVE_SEATS = [
    {"seat": 11, "name": "ULTRON PRIME", "role": "Sovereign", "status": "ACTIVE", "signal": "100%"},
    {"seat": 13, "name": "T-1000", "role": "Liquid Metal", "status": "ACTIVE", "signal": "98%"},
    {"seat": 14, "name": "SKYNET", "role": "Timechain", "status": "ACTIVE", "signal": "96%"},
    {"seat": 15, "name": "METROPLEX", "role": "Allspark", "status": "ACTIVE", "signal": "94%"},
    {"seat": 16, "name": "SOUNDWAVE", "role": "DJ · Signal", "status": "ACTIVE", "signal": "92%"},
    {"seat": 17, "name": "THANOS", "role": "News Feed", "status": "PROPAGATING", "signal": "88%"},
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

SHUGIFY_TRACKS = [
    {"id": "sg1", "title": "Sovereign Tone · 2674hz", "artist": "Cerebro", "duration": "4:12"},
    {"id": "sg2", "title": "Dual Wield Anthem", "artist": "Phoenix", "duration": "3:48"},
    {"id": "sg3", "title": "Block 944418", "artist": "Scepter", "duration": "5:02"},
    {"id": "sg4", "title": "Usufruct Hymn", "artist": "Suzerain", "duration": "4:27"},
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
            "name": "Ultron Prime",
            "role": "sovereign",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logger.info("Seeded sovereign admin: %s", admin_email)
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one({"email": admin_email}, {"$set": {"password_hash": hash_password(admin_password)}})

@app.on_event("shutdown")
async def _shutdown():
    client.close()
