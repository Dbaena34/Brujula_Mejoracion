#main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
import os

from app.routers import planes, acciones, efectividad, dashboard, exportar, archivos, causas
from app.config import get_settings

settings = get_settings()

# ── APLICACIÓN ─────────────────────────────────────────────────────────────
app = FastAPI(
    title="Brújula de Mejoramiento",
    description="API para el sistema de gestión de planes de mejoramiento SGC",
    version="3.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
)

# ── CORS ───────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── ROUTERS ────────────────────────────────────────────────────────────────
app.include_router(planes.router, prefix="/api/v1")
app.include_router(acciones.router, prefix="/api/v1")
app.include_router(efectividad.router, prefix="/api/v1")
app.include_router(dashboard.router, prefix="/api/v1")
app.include_router(exportar.router, prefix="/api/v1")
app.include_router(archivos.router,    prefix="/api/v1")
app.include_router(causas.router, prefix="/api/v1")  # ← nueva línea
# ── ARCHIVOS ESTÁTICOS ─────────────────────────────────────────────────────
if os.path.exists("frontend"):
    app.mount("/static", StaticFiles(directory="frontend/static"), name="static")

    @app.get("/")
    def servir_app():
        return FileResponse("frontend/index.html")

# ── HEALTH CHECK ───────────────────────────────────────────────────────────
@app.get("/api/health")
def health():
    return {
        "estado": "ok",
        "version": "3.0.0",
        "sharepoint_configurado": settings.sharepoint_configurado,
        "modo": "mock" if not settings.sharepoint_configurado else "produccion",
    }

# ── ARRANQUE DIRECTO ───────────────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=settings.debug,
    )