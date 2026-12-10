from fastapi import APIRouter, HTTPException, UploadFile, File
from pathlib import Path
from app.services import mock_db as db
from app.utils.serializer import serializar
import json
from datetime import datetime

router = APIRouter(prefix="/planes", tags=["Causas AC"])

CARPETA_AC = Path("data/AC")
CARPETA_AC.mkdir(parents=True, exist_ok=True)


@router.get("/{plan_id}/causas")
def listar_causas(plan_id: str):
    return serializar(db.listar_causas(plan_id.upper()))


@router.post("/{plan_id}/causas", status_code=201)
def crear_causa(plan_id: str, datos: dict):
    plan_id = plan_id.upper()
    if not db.obtener_plan(plan_id):
        raise HTTPException(404, f"Plan {plan_id} no encontrado")
    causa = db.crear_causa({**datos, "plan_id": plan_id})
    return {"mensaje": "Causa registrada", "causa": serializar(causa)}


@router.patch("/{plan_id}/causas/{causa_id}")
def actualizar_causa(plan_id: str, causa_id: int, cambios: dict):
    causa = db.actualizar_causa(causa_id, cambios)
    if not causa:
        raise HTTPException(404, "Causa no encontrada")
    return {"mensaje": "Causa actualizada", "causa": serializar(causa)}


@router.delete("/{plan_id}/causas/{causa_id}")
def eliminar_causa(plan_id: str, causa_id: int):
    causa = db.eliminar_causa(causa_id)
    if not causa:
        raise HTTPException(404, "Causa no encontrada")
    return {"mensaje": "Causa eliminada"}


@router.get("/{plan_id}/causas/ac-completo")
def verificar_ac_completo(plan_id: str):
    completo = db.ac_completo(plan_id.upper())
    return {"ac_completo": completo}


@router.post("/{plan_id}/causas/evidencia")
async def subir_evidencia_ac(plan_id: str, archivo: UploadFile = File(...)):
    plan_id = plan_id.upper()
    ext = Path(archivo.filename).suffix.lower()
    if ext not in {".pdf", ".xlsx"}:
        raise HTTPException(400, "Solo PDF o Excel (.xlsx)")
    nombre = f"{plan_id}_EVIDENCIA_AC{ext}"
    destino = CARPETA_AC / nombre
    with open(destino, "wb") as f:
        f.write(await archivo.read())
    meta = {
        "plan_id": plan_id,
        "nombre": archivo.filename,
        "guardado_como": nombre,
        "subido_en": datetime.now().isoformat(),
    }
    with open(CARPETA_AC / f"{plan_id}_EVIDENCIA_AC_meta.json", "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)
    db.subir_evidencia_ac(plan_id, str(destino))
    return {"mensaje": "Evidencia AC subida", "meta": meta}