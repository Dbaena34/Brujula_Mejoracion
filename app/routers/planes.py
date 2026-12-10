# planes.py
from fastapi import APIRouter, HTTPException, Query
from typing import Optional
from app.models.plan import PlanCreate, PlanUpdate
from app.services import mock_db as db
from app.utils.serializer import serializar

router = APIRouter(prefix="/planes", tags=["Planes"])


@router.get("/")
def listar_planes(
    estado: Optional[str] = Query(None),
    prioridad: Optional[str] = Query(None),
    fuente: Optional[str] = Query(None),
    proceso: Optional[str] = Query(None),
    q: Optional[str] = Query(None, description="Búsqueda libre"),
):
    """Lista todos los planes con filtros opcionales."""
    planes = db.listar_planes(
        estado=estado, prioridad=prioridad,
        fuente=fuente, proceso=proceso, busqueda=q,
    )
    return serializar(planes)


@router.get("/{plan_id}")
def obtener_plan(plan_id: str):
    """Retorna el detalle completo de un plan por su ID."""
    plan = db.obtener_plan(plan_id.upper())
    if not plan:
        raise HTTPException(status_code=404, detail=f"Plan {plan_id} no encontrado")
    return serializar(plan)


@router.post("/", status_code=201)
def crear_plan(datos: PlanCreate):
    """Radica un nuevo plan. El ID se genera automáticamente (PM-YYYY-NNNN)."""
    plan = db.crear_plan(datos.model_dump())
    return {"mensaje": f"Plan {plan['id']} radicado correctamente", "plan": serializar(plan)}


@router.patch("/{plan_id}")
def actualizar_plan(plan_id: str, cambios: PlanUpdate):
    """Actualiza campos específicos de un plan."""
    plan = db.actualizar_plan(plan_id.upper(), cambios.model_dump(exclude_none=True))
    if not plan:
        raise HTTPException(status_code=404, detail=f"Plan {plan_id} no encontrado")
    return {"mensaje": "Plan actualizado", "plan": serializar(plan)}


@router.post("/{plan_id}/cerrar")
def cerrar_plan(plan_id: str):
    """Cierra un plan si todas sus acciones están cerradas."""
    plan = db.obtener_plan(plan_id.upper())
    if not plan:
        raise HTTPException(status_code=404, detail=f"Plan {plan_id} no encontrado")

    acciones = db.listar_acciones(plan_id.upper())
    abiertas = [
        a for a in acciones
        if serializar(a["estado"]) not in ("Cerrado",)
    ]

    if abiertas:
        raise HTTPException(
            status_code=400,
            detail=f"No se puede cerrar: {len(abiertas)} acción(es) aún en ejecución"
        )

    plan_actualizado = db.actualizar_plan(plan_id.upper(), {"estado": "Cerrado"})
    return {"mensaje": f"Plan {plan_id} cerrado correctamente", "plan": serializar(plan_actualizado)}
