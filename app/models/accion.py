from pydantic import BaseModel
from typing import Optional, Any
from datetime import date
from enum import Enum


class EstadoAccion(str, Enum):
    EN_EJECUCION = "En ejecución"
    CERRADO      = "Cerrado"


class AccionCreate(BaseModel):
    """
    Todos los campos de fecha aceptan str o date.
    La conversión real la hace _limpiar_fechas en el router.
    """
    plan_id:            str
    descripcion:        Optional[str] = None
    responsable:        Optional[str] = None
    correo_responsable: Optional[str] = None
    fecha_inicio:       Optional[Any] = None   # Any: acepta "2026-03-16" o date(2026,3,16)
    fecha_promesa:      Optional[Any] = None
    observaciones:      Optional[str] = None


class AccionUpdate(BaseModel):
    descripcion:            Optional[str] = None
    responsable:            Optional[str] = None
    correo_responsable:     Optional[str] = None
    fecha_inicio:           Optional[Any] = None
    fecha_promesa:          Optional[Any] = None
    estado:                 Optional[str] = None
    fecha_cierre_real:      Optional[Any] = None
    requiere_prorroga:      Optional[bool] = None
    nueva_fecha_prorroga:   Optional[Any] = None
    justificacion_prorroga: Optional[str] = None
    observaciones:          Optional[str] = None
    url_evidencia:          Optional[str] = None
