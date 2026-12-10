"""
serializer.py
─────────────
El mock_db guarda objetos Python (Enum, date, datetime) en los dicts.
FastAPI no sabe serializar esos tipos automáticamente cuando retornamos
dicts crudos (sin response_model).

Esta utilidad los convierte a tipos básicos (str, int, None) antes de
que FastAPI los envíe como JSON al navegador.

Equivalente Python a hacer json.dumps con un encoder personalizado,
pero aplicado a dicts/listas de forma recursiva.
"""

from datetime import date, datetime
from enum import Enum
from typing import Any


def serializar(obj: Any) -> Any:
    """
    Convierte recursivamente un objeto a tipos JSON-serializables.

    Casos que maneja:
        Enum        → su .value (str)
        date        → "YYYY-MM-DD"
        datetime    → "YYYY-MM-DDTHH:MM:SS"
        dict        → procesa cada valor recursivamente
        list        → procesa cada elemento recursivamente
        None/str/int/float/bool → sin cambios
    """
    if isinstance(obj, Enum):
        return obj.value

    if isinstance(obj, datetime):
        return obj.strftime("%Y-%m-%dT%H:%M:%S")

    if isinstance(obj, date):
        return obj.strftime("%Y-%m-%d")

    if isinstance(obj, dict):
        return {k: serializar(v) for k, v in obj.items()}

    if isinstance(obj, list):
        return [serializar(item) for item in obj]

    return obj
