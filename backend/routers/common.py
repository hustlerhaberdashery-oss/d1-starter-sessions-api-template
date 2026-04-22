"""
Diplomatic Pouch · Common Dependencies
======================================
Shared FastAPI dependency shims so sub-bureaus can access the Mongo handle and
the authenticated user **via `Depends(...)`** — no more lazy imports inside
handler bodies.

Usage in a bureau router::

    from routers.common import get_db, get_current_user, get_optional_user

    @router.get("/resource")
    async def handler(db=Depends(get_db), user=Depends(get_current_user)):
        return await db.resource.find_one({...})

Both `get_db` and `get_current_user` delegate to the monolith
(`server.db` / `server.get_current_user`) via lazy import so the import graph
stays acyclic during uvicorn startup. Swapping to a true `dependencies.py` in
a future phase is a one-liner per bureau (update the import path).
"""
from __future__ import annotations

import jwt
from fastapi import Depends, HTTPException, Request


def get_db():
    """Yield the module-level Motor Mongo handle owned by server.py."""
    from server import db  # lazy — breaks circular at startup
    return db


async def get_current_user(request: Request) -> dict:
    """Hard-required authentication. Raises 401 if the request has no valid
    access token (cookie OR Authorization: Bearer). Mirrors the monolith's
    `get_current_user` exactly so bureau routes inherit identical behaviour."""
    from server import get_current_user as _monolith_auth
    return await _monolith_auth(request)


async def get_optional_user(request: Request):
    """Soft-auth variant — returns a user dict if the token is valid, else
    None. Used by endpoints that should work for both anonymous and
    authenticated callers (e.g. the Sovereign Vigil SOS button)."""
    from server import _secret, JWT_ALGORITHM, db
    token = request.cookies.get("access_token")
    auth = request.headers.get("authorization") or ""
    if auth.lower().startswith("bearer "):
        token = auth.split(" ", 1)[1]
    if not token:
        return None
    try:
        payload = jwt.decode(token, _secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            return None
        return await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
    except jwt.PyJWTError:
        return None


__all__ = ["get_db", "get_current_user", "get_optional_user"]
