from datetime import date, datetime
from typing import Optional


def calcular_dias_ejecucion(fecha_inicio: date, fecha_fin: Optional[date] = None) -> int:
    """
    Calcula días entre inicio y fin (o hoy si aún no ha cerrado).
    Mismo cálculo que hacía el JS con las fechas.
    """
    fin = fecha_fin or date.today()
    return (fin - fecha_inicio).days


def esta_vencido(fecha_promesa: date, estado: str) -> bool:
    """
    Una acción está vencida si su fecha promesa ya pasó
    y aún no está cerrada.
    """
    if estado == "Cerrado":
        return False
    return date.today() > fecha_promesa


def dias_para_vencer(fecha_promesa: date) -> int:
    """
    Retorna cuántos días faltan para vencer.
    Negativo = ya venció hace N días.
    """
    return (fecha_promesa - date.today()).days


def clasificar_urgencia(fecha_promesa: date, estado: str) -> str:
    """
    Retorna etiqueta de urgencia para las alertas del topbar.
    
    Retorna:
        "vencido"    → ya pasó la fecha
        "urgente"    → vence en ≤ 7 días
        "proximo"    → vence en ≤ 30 días
        "normal"     → más de 30 días
    """
    if estado == "Cerrado":
        return "normal"
    
    dias = dias_para_vencer(fecha_promesa)
    
    if dias < 0:
        return "vencido"
    elif dias <= 7:
        return "urgente"
    elif dias <= 30:
        return "proximo"
    else:
        return "normal"
