from datetime import datetime


def generar_id_plan(planes_existentes: list[str]) -> str:
    """
    Genera el próximo ID correlativo del año en curso.
    
    Ejemplo:
        planes_existentes = ["PM-2024-0001", "PM-2024-0002"]
        → retorna "PM-2024-0003"
    
    Si no hay planes del año actual, empieza desde 0001.
    """
    anio = datetime.now().year
    prefijo = f"PM-{anio}-"

    # Filtrar solo los IDs del año actual
    ids_anio = [
        p for p in planes_existentes
        if p.startswith(prefijo)
    ]

    if not ids_anio:
        siguiente = 1
    else:
        # Extraer el número correlativo y encontrar el máximo
        numerales = []
        for pid in ids_anio:
            try:
                numerales.append(int(pid.replace(prefijo, "")))
            except ValueError:
                continue
        siguiente = max(numerales) + 1 if numerales else 1

    return f"{prefijo}{siguiente:04d}"  # Siempre 4 dígitos: 0001, 0088, etc.


def generar_id_accion(acciones_existentes: list[int]) -> int:
    """Genera el próximo ID entero para una acción."""
    if not acciones_existentes:
        return 1
    return max(acciones_existentes) + 1
