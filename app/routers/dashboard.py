from fastapi import APIRouter
from app.services import mock_db as db
from app.utils.serializer import serializar

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/metricas")
def obtener_metricas():
    """
    Métricas para el tablero de medición.
    Alimenta las KPIs, barras por estado y por prioridad.
    """
    return serializar(db.obtener_metricas())


@router.get("/alertas")
def obtener_alertas():
    """
    Alertas activas para el badge del topbar.
    Retorna acciones vencidas o que vencen en <= 7 días.
    """
    alertas = db.obtener_alertas()
    return {
        "total": len(alertas),
        "alertas": serializar(alertas),
    }
