from fastapi import APIRouter, HTTPException
from datetime import date
from app.models.accion import AccionCreate, AccionUpdate
from app.services import mock_db as db
from app.utils.serializer import serializar

router = APIRouter(prefix="/acciones", tags=["Acciones"])


def _parsear_fecha(valor):
    """Convierte 'YYYY-MM-DD' a date. Retorna None si está vacío."""
    if valor is None or valor == "":
        return None
    if isinstance(valor, date):
        return valor
    try:
        return date.fromisoformat(str(valor))
    except (ValueError, TypeError):
        return None


def _limpiar_fechas(datos: dict) -> dict:
    """Convierte todos los campos de fecha de string a date."""
    for campo in ("fecha_inicio", "fecha_promesa", "fecha_cierre_real", "nueva_fecha_prorroga"):
        if campo in datos:
            datos[campo] = _parsear_fecha(datos[campo])
    return datos


@router.get("/plan/{plan_id}")
def listar_acciones(plan_id: str):
    plan = db.obtener_plan(plan_id.upper())
    if not plan:
        raise HTTPException(status_code=404, detail=f"Plan {plan_id} no encontrado")
    return serializar(db.listar_acciones(plan_id.upper()))


@router.post("/", status_code=201)
def crear_accion(datos: AccionCreate):
    plan = db.obtener_plan(datos.plan_id.upper())
    if not plan:
        raise HTTPException(status_code=404, detail=f"Plan {datos.plan_id} no encontrado")
    datos_dict = _limpiar_fechas(datos.model_dump())
    datos_dict["plan_id"] = datos.plan_id.upper()
    accion = db.crear_accion(datos_dict)
    return {"mensaje": "Acción creada", "accion": serializar(accion)}


@router.patch("/{accion_id}")
def actualizar_accion(accion_id: int, cambios: AccionUpdate):
    datos = _limpiar_fechas(cambios.model_dump(exclude_none=True))
    accion = db.actualizar_accion(accion_id, datos)
    if not accion:
        raise HTTPException(status_code=404, detail=f"Acción {accion_id} no encontrada")
    return {"mensaje": "Acción actualizada", "accion": serializar(accion)}


@router.delete("/{accion_id}", status_code=200)
def eliminar_accion(accion_id: int):
    eliminada = db.eliminar_accion(accion_id)
    if not eliminada:
        raise HTTPException(status_code=404, detail=f"Acción {accion_id} no encontrada")
    return {"mensaje": f"Acción {accion_id} eliminada correctamente"}
