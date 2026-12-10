from pydantic import BaseModel, Field
from typing import Optional
from datetime import date, datetime
from enum import Enum


class EstadoPlan(str, Enum):
    RADICADO     = "Radicado"
    EN_EJECUCION = "En ejecución"
    CERRADO      = "Cerrado"
    EVALUADO     = "Evaluado"
    VENCIDO      = "Vencido"

class Prioridad(str, Enum):
    ALTA  = "Alta"
    MEDIA = "Media"
    BAJA  = "Baja"

class TipoHallazgo(str, Enum):
    NO_CONFORMIDAD = "No conformidad"
    HALLAZGO       = "Hallazgo"
    OPORTUNIDAD    = "Oportunidad de mejora"
    OBSERVACION    = "Observación"

class TipoAccion(str, Enum):
    CORRECTIVA = "Correctiva"
    PREVENTIVA = "Preventiva"
    MEJORA     = "De mejora"

class FuenteHallazgo(str, Enum):
    AUDITORIA_INTERNA  = "Auditoría interna"
    AUDITORIA_EXTERNA  = "Auditoría externa"
    CONTROL_INTERNO    = "Control interno"
    INICIATIVA         = "Iniciativa de mejora"
    COMPROMISO         = "Compromiso de área"
    REVISION_GERENCIAL = "Revisión gerencial"
    PQRSF              = "PQRSF"

class HerramientaAnalisis(str, Enum):
    CINCO_PORQUES = "5 Por qués"
    ISHIKAWA      = "Ishikawa (6M)"
    PARETO        = "Análisis de Pareto"
    FMEA          = "FMEA / AMEF"
    OCHO_D        = "8 Disciplinas (8D)"
    ARBOL         = "Árbol de causas"
    LLUVIA        = "Lluvia de ideas"


class PlanCreate(BaseModel):
    """
    Todos los campos son Optional para tolerar formularios incompletos.
    La validación de campos obligatorios la hace el frontend antes de enviar.
    Pydantic solo valida tipos — no bloquea por campos vacíos.
    """
    proceso:               Optional[str] = None
    responsable:           Optional[str] = None
    correo_responsable:    Optional[str] = None   # str, no EmailStr — evita 422 por correo vacío
    fuente:                Optional[str] = None   # str, no Enum — evita 422 por valor no mapeado
    descripcion_hallazgo:  Optional[str] = None
    tipo_hallazgo:         Optional[str] = None
    prioridad:             Optional[str] = None
    tipo_accion:           Optional[str] = None
    requiere_analisis_causas: bool = False
    herramienta_analisis:  Optional[str] = None
    causa_raiz:            Optional[str] = None
    causa_controlable:     Optional[bool] = None
    recursos_requeridos:   Optional[str] = None


class PlanUpdate(BaseModel):
    estado:               Optional[str] = None
    prioridad:            Optional[str] = None
    descripcion_hallazgo: Optional[str] = None
    causa_raiz:           Optional[str] = None


class PlanResumen(BaseModel):
    """Para la lista de búsqueda — campos que siempre existen en mock_db."""
    id:                str
    proceso:           Optional[str] = None
    responsable:       Optional[str] = None
    estado:            Optional[str] = None
    prioridad:         Optional[str] = None
    fuente:            Optional[str] = None
    fecha_radicacion:  Optional[str] = None
    total_acciones:    int = 0
    acciones_cerradas: int = 0
