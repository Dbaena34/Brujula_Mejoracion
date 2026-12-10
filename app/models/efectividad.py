from pydantic import BaseModel
from typing import Optional, List
from datetime import date
from enum import Enum


class ResultadoEfectividad(str, Enum):
    EFECTIVO    = "Efectivo"
    PARCIAL     = "Parcial"
    NO_EFECTIVO = "No efectivo"

class PeriodoEvaluacion(str, Enum):
    UN_MES      = "1 mes después del cierre"
    TRES_MESES  = "3 meses después del cierre"
    SEIS_MESES  = "6 meses después del cierre"

class Reincidencia(str, Enum):
    NO      = "No"
    SI      = "Sí"
    PARCIAL = "Parcialmente"


class EfectividadCreate(BaseModel):
    plan_id:                  str
    evaluador:                Optional[str]       = None
    cargo_evaluador:          Optional[str]       = None
    fecha_evaluacion:         Optional[date]      = None
    periodo_evaluado:         Optional[str]       = None
    reincidencia:             Optional[str]       = None
    metodos_verificacion:     List[str]           = []
    descripcion_verificacion: Optional[str]       = None
    resultado_indicador:      Optional[str]       = None
    resultado:                Optional[str]       = None
    leccion_aprendida:        Optional[str]       = None
    aplica_otros_procesos:    bool                = False
    procesos_donde_aplica:    Optional[str]       = None
    observaciones:            Optional[str]       = None
