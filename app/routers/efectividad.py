from fastapi import APIRouter, HTTPException
from app.models.efectividad import EfectividadCreate
from app.services import mock_db as db
from app.utils.serializer import serializar

router = APIRouter(prefix="/efectividad", tags=["Efectividad"])


@router.get("/{plan_id}")
def obtener_efectividad(plan_id: str):
    """Retorna la evaluación de efectividad de un plan cerrado."""
    ef = db.obtener_efectividad(plan_id.upper())
    if not ef:
        raise HTTPException(status_code=404, detail=f"No hay evaluación para el plan {plan_id}")
    return serializar(ef)


@router.post("/", status_code=201)
def registrar_efectividad(datos: EfectividadCreate):
    """
    Guarda la evaluación de efectividad y cambia el estado del plan a Evaluado.
    Solo disponible para planes en estado Cerrado.
    """
    plan = db.obtener_plan(datos.plan_id.upper())
    if not plan:
        raise HTTPException(status_code=404, detail=f"Plan {datos.plan_id} no encontrado")

    estado_plan = serializar(plan["estado"])
    if estado_plan != "Cerrado":
        raise HTTPException(
            status_code=400,
            detail=f"Solo se pueden evaluar planes en estado Cerrado. Estado actual: {estado_plan}"
        )

    if len(datos.metodos_verificacion) < 2:
        raise HTTPException(
            status_code=400,
            detail="Se requieren al menos 2 métodos de verificación"
        )

    datos_dict = datos.model_dump()
    datos_dict["plan_id"] = datos.plan_id.upper()
    ef = db.crear_efectividad(datos_dict)
    return {
        "mensaje": f"Efectividad registrada. Plan {datos.plan_id} pasa a estado Evaluado.",
        "efectividad": serializar(ef)
    }
