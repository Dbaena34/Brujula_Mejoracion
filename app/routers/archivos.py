from fastapi import APIRouter, HTTPException, UploadFile, File
from fastapi.responses import FileResponse
from pathlib import Path
from datetime import datetime
import json

router = APIRouter(prefix="/planes", tags=["Archivos AC"])

CARPETA_AC = Path("data/AC")
CARPETA_AC.mkdir(parents=True, exist_ok=True)

EXTENSIONES_PERMITIDAS = {".pdf", ".xlsx"}


@router.post("/{plan_id}/ac/subir")
async def subir_ac(plan_id: str, archivo: UploadFile = File(...)):
    """Sube el análisis de causas diligenciado de un plan."""
    plan_id = plan_id.upper()
    extension = Path(archivo.filename).suffix.lower()

    if extension not in EXTENSIONES_PERMITIDAS:
        raise HTTPException(
            status_code=400,
            detail=f"Tipo de archivo no permitido. Solo PDF y Excel (.xlsx)."
        )

    # Guardar archivo
    nombre = f"{plan_id}_AC{extension}"
    destino = CARPETA_AC / nombre
    with open(destino, "wb") as f:
        f.write(await archivo.read())

    # Guardar metadatos
    meta = {
        "plan_id":      plan_id,
        "nombre":       archivo.filename,
        "guardado_como": nombre,
        "extension":    extension,
        "subido_en":    datetime.now().isoformat(),
        "subido_por":   "usuario_actual",  # reemplazar con auth real
    }
    with open(CARPETA_AC / f"{plan_id}_AC_meta.json", "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)

    return {"mensaje": f"AC de {plan_id} guardado correctamente", "meta": meta}


@router.get("/{plan_id}/ac/info")
def info_ac(plan_id: str):
    """Retorna metadatos del AC subido para un plan."""
    plan_id = plan_id.upper()
    meta_path = CARPETA_AC / f"{plan_id}_AC_meta.json"

    if not meta_path.exists():
        return {"tiene_ac": False}

    with open(meta_path, encoding="utf-8") as f:
        meta = json.load(f)

    return {"tiene_ac": True, **meta}


@router.get("/{plan_id}/ac/descargar")
def descargar_ac(plan_id: str):
    """Descarga el archivo AC de un plan."""
    plan_id = plan_id.upper()
    meta_path = CARPETA_AC / f"{plan_id}_AC_meta.json"

    if not meta_path.exists():
        raise HTTPException(status_code=404, detail="No hay AC registrado para este plan.")

    with open(meta_path, encoding="utf-8") as f:
        meta = json.load(f)

    archivo = CARPETA_AC / meta["guardado_como"]
    if not archivo.exists():
        raise HTTPException(status_code=404, detail="Archivo no encontrado en el servidor.")

    return FileResponse(
        path=str(archivo),
        filename=meta["nombre"],
        media_type="application/octet-stream"
    )