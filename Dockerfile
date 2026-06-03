# ─────────────────────────────────────────────────────────────────────
# FLIXX ENGINE · Backend Container
# Drop-in image for Railway, Fly.io, Render, DigitalOcean App Platform,
# AWS App Runner, or any Docker-capable host. Frontend deploys separately
# (Vercel/Cloudflare Pages). Frontend already has vercel.json config.
# ─────────────────────────────────────────────────────────────────────
FROM python:3.11-slim

# System deps (httpx + cryptography + pillow + bcrypt benefit from these)
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential libssl-dev libffi-dev curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install Python deps first so layer caches when only code changes
COPY backend/requirements.txt /app/backend/requirements.txt
RUN pip install --upgrade pip && pip install --no-cache-dir -r /app/backend/requirements.txt

# Copy backend code
COPY backend /app/backend

WORKDIR /app/backend

# Honor the platform's $PORT (Railway sets it, Fly sets it). Default 8001 for local.
ENV PORT=8001
ENV PYTHONUNBUFFERED=1

# Lightweight health probe — `/api/cerebro/council` returns 200 with the 24-seat roster
HEALTHCHECK --interval=30s --timeout=10s --start-period=15s --retries=3 \
  CMD curl -fsS "http://127.0.0.1:${PORT}/api/cerebro/council" >/dev/null || exit 1

EXPOSE 8001

CMD ["sh", "-c", "uvicorn server:app --host 0.0.0.0 --port ${PORT:-8001} --workers 2 --timeout-keep-alive 75"]
