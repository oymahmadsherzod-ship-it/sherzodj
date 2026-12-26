from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.config import ROOT, get_settings
from app.database import SessionLocal, init_db
from app.routers import admin, auth, learn
from app.seed import seed_all

DIST = ROOT / "frontend" / "dist"
MEDIA = ROOT / "storage"
MEDIA.mkdir(parents=True, exist_ok=True)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    MEDIA.mkdir(parents=True, exist_ok=True)
    db = SessionLocal()
    try:
        seed_all(db)
    finally:
        db.close()
    yield


app = FastAPI(title="MULTI LANGUAGE MASTER PRO", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=get_settings().cors_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(auth.router, prefix="/api")
app.include_router(learn.router, prefix="/api")
app.include_router(admin.router, prefix="/api/admin")
app.mount("/media", StaticFiles(directory=MEDIA), name="media")


@app.get("/api/health")
def health():
    return {"ok": True, "name": "MULTI LANGUAGE MASTER PRO"}


@app.get("/")
def root():
    index = DIST / "index.html"
    if index.exists():
        return FileResponse(index)
    return {"name": "MULTI LANGUAGE MASTER PRO", "health": "/api/health", "docs": "/docs"}


@app.get("/{full_path:path}")
def spa(full_path: str):
    if full_path.startswith("api") or full_path.startswith("media") or full_path.startswith("docs"):
        raise HTTPException(404, "not found")
    index = DIST / "index.html"
    if index.exists() and not (DIST / full_path).is_file():
        return FileResponse(index)
    asset = DIST / full_path
    if asset.is_file():
        return FileResponse(asset)
    raise HTTPException(404, "not found")
