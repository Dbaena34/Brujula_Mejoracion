"""
MOCK DATABASE
─────────────
Simula exactamente lo que haría SharePoint/Excel en producción.
Cada función aquí tiene el mismo nombre y firma que tendrá su
equivalente en services/sharepoint.py cuando lleguen las credenciales.

Para migrar a producción:
    En routers/planes.py cambiar:
        from app.services import mock_db as db
    Por:
        from app.services import sharepoint as db

Y listo — el resto de la app no cambia nada.
"""

from datetime import date, datetime
from typing import Optional
from app.models.plan import EstadoPlan, Prioridad, TipoHallazgo, TipoAccion, FuenteHallazgo, HerramientaAnalisis
from app.models.accion import EstadoAccion
from app.models.efectividad import ResultadoEfectividad, PeriodoEvaluacion, Reincidencia
from app.utils.id_generator import generar_id_plan, generar_id_accion
from app.utils.fechas import calcular_dias_ejecucion, esta_vencido


# ── DATOS DE EJEMPLO ───────────────────────────────────────────────────────
# Mismos 4 planes que tenía el HTML original

_planes: dict[str, dict] = {
    "PM-2024-0087": {
        "id": "PM-2024-0087",
        "proceso": "Gestión Humana",
        "responsable": "María López",
        "correo_responsable": "maria.lopez@org.com",
        "fuente": FuenteHallazgo.AUDITORIA_INTERNA,
        "descripcion_hallazgo": "No se evidencia un procedimiento documentado para la evaluación de desempeño semestral del personal vinculado en el área de Gestión Humana. Genera incumplimiento de los lineamientos del SGC.",
        "tipo_hallazgo": TipoHallazgo.NO_CONFORMIDAD,
        "prioridad": Prioridad.ALTA,
        "tipo_accion": TipoAccion.CORRECTIVA,
        "requiere_analisis_causas": True,
        "herramienta_analisis": HerramientaAnalisis.ISHIKAWA,
        "causa_raiz": "Ausencia de responsable designado y falta de procedimiento estandarizado en el SGC.",
        "causa_controlable": True,
        "recursos_requeridos": "Coordinador SGC, 2 semanas de dedicación",
        "estado": EstadoPlan.EN_EJECUCION,
        "fecha_radicacion": date(2024, 11, 20),
        "fecha_actualizacion": datetime(2024, 12, 1, 9, 0),
    },
    "PM-2024-0051": {
        "id": "PM-2024-0051",
        "proceso": "Compras",
        "responsable": "Jorge Ruiz",
        "correo_responsable": "jorge.ruiz@org.com",
        "fuente": FuenteHallazgo.CONTROL_INTERNO,
        "descripcion_hallazgo": "Pagos a proveedores sin cumplir el proceso de evaluación y selección establecido en el procedimiento de compras del SGC.",
        "tipo_hallazgo": TipoHallazgo.NO_CONFORMIDAD,
        "prioridad": Prioridad.ALTA,
        "tipo_accion": TipoAccion.CORRECTIVA,
        "requiere_analisis_causas": True,
        "herramienta_analisis": HerramientaAnalisis.CINCO_PORQUES,
        "causa_raiz": "Presión de tiempo en pagos urgentes llevó a omitir el proceso de evaluación.",
        "causa_controlable": True,
        "recursos_requeridos": None,
        "estado": EstadoPlan.VENCIDO,
        "fecha_radicacion": date(2024, 8, 1),
        "fecha_actualizacion": datetime(2024, 11, 10, 14, 0),
    },
    "PM-2024-0038": {
        "id": "PM-2024-0038",
        "proceso": "Financiero",
        "responsable": "Sandra Mora",
        "correo_responsable": "sandra.mora@org.com",
        "fuente": FuenteHallazgo.AUDITORIA_EXTERNA,
        "descripcion_hallazgo": "Diferencias recurrentes entre los registros contables y los saldos reportados en los estados financieros del tercer trimestre.",
        "tipo_hallazgo": TipoHallazgo.NO_CONFORMIDAD,
        "prioridad": Prioridad.MEDIA,
        "tipo_accion": TipoAccion.CORRECTIVA,
        "requiere_analisis_causas": True,
        "herramienta_analisis": HerramientaAnalisis.ARBOL,
        "causa_raiz": "Registro manual de operaciones sin conciliación automática entre módulos del ERP.",
        "causa_controlable": True,
        "recursos_requeridos": "Módulo ERP, área de TI",
        "estado": EstadoPlan.EVALUADO,
        "fecha_radicacion": date(2024, 7, 10),
        "fecha_actualizacion": datetime(2024, 10, 5, 10, 0),
    },
    "PM-2024-0072": {
        "id": "PM-2024-0072",
        "proceso": "Calidad",
        "responsable": "Luis Herrera",
        "correo_responsable": "luis.herrera@org.com",
        "fuente": FuenteHallazgo.INICIATIVA,
        "descripcion_hallazgo": "Tiempos de respuesta a PQRSF superan el estándar de 5 días hábiles definido en el SGC.",
        "tipo_hallazgo": TipoHallazgo.OPORTUNIDAD,
        "prioridad": Prioridad.MEDIA,
        "tipo_accion": TipoAccion.MEJORA,
        "requiere_analisis_causas": True,
        "herramienta_analisis": HerramientaAnalisis.CINCO_PORQUES,
        "causa_raiz": "Ausencia de sistema de priorización automática en la bandeja de PQRSF.",
        "causa_controlable": True,
        "recursos_requeridos": None,
        "estado": EstadoPlan.CERRADO,
        "fecha_radicacion": date(2024, 9, 1),
        "fecha_actualizacion": datetime(2024, 11, 30, 17, 0),
    },
    "PM-2024-0003": {
        "id": "PM-2024-0003",
        "proceso": "Gestión Humana",
        "responsable": "Carlos Mendoza",
        "correo_responsable": "carlos.mendoza@org.com",
        "fuente": FuenteHallazgo.AUDITORIA_INTERNA,
        "descripcion_hallazgo": "Incumplimiento en el registro de asistencia a capacitaciones obligatorias del plan anual de formación. No se evidencia control de firmas ni soporte digital.",
        "tipo_hallazgo": TipoHallazgo.NO_CONFORMIDAD,
        "prioridad": Prioridad.ALTA,
        "tipo_accion": TipoAccion.CORRECTIVA,
        "requiere_analisis_causas": False,
        "herramienta_analisis": None,
        "causa_raiz": None,
        "causa_controlable": None,
        "recursos_requeridos": None,
        "estado": EstadoPlan.RADICADO,
        "fecha_radicacion": date(2024, 1, 2),
        "fecha_actualizacion": None,
    },
}

_acciones: list[dict] = [
    {
        "id": 1, "plan_id": "PM-2024-0087",
        "descripcion": "Diseñar y documentar el procedimiento de evaluación de desempeño en el SGC.",
        "responsable": "María López", "correo_responsable": "maria.lopez@org.com",
        "fecha_inicio": date(2024, 11, 20), "fecha_promesa": date(2024, 12, 20),
        "estado": EstadoAccion.CERRADO, "fecha_cierre_real": date(2024, 12, 1),
        "requiere_prorroga": False, "nueva_fecha_prorroga": None,
        "justificacion_prorroga": None, "url_evidencia": None, "observaciones": None,
    },
    {
        "id": 2, "plan_id": "PM-2024-0087",
        "descripcion": "Capacitar al equipo de Gestión Humana en el nuevo procedimiento y aplicar primera evaluación.",
        "responsable": "Ana Torres", "correo_responsable": "ana.torres@org.com",
        "fecha_inicio": date(2024, 12, 2), "fecha_promesa": date(2025, 1, 15),
        "estado": EstadoAccion.EN_EJECUCION, "fecha_cierre_real": None,
        "requiere_prorroga": True, "nueva_fecha_prorroga": date(2025, 1, 15),
        "justificacion_prorroga": "Período vacacional diciembre limitó disponibilidad del personal.",
        "url_evidencia": None, "observaciones": None,
    },
    {
        "id": 3, "plan_id": "PM-2024-0051",
        "descripcion": "Reforzar la política de compras con capacitación obligatoria al área.",
        "responsable": "Jorge Ruiz", "correo_responsable": "jorge.ruiz@org.com",
        "fecha_inicio": date(2024, 8, 5), "fecha_promesa": date(2024, 9, 30),
        "estado": EstadoAccion.CERRADO, "fecha_cierre_real": date(2024, 9, 28),
        "requiere_prorroga": False, "nueva_fecha_prorroga": None,
        "justificacion_prorroga": None, "url_evidencia": None, "observaciones": None,
    },
    {
        "id": 4, "plan_id": "PM-2024-0051",
        "descripcion": "Implementar lista de chequeo obligatoria en el sistema antes de autorizar pagos.",
        "responsable": "Jorge Ruiz", "correo_responsable": "jorge.ruiz@org.com",
        "fecha_inicio": date(2024, 10, 1), "fecha_promesa": date(2024, 11, 10),
        "estado": EstadoAccion.EN_EJECUCION, "fecha_cierre_real": None,
        "requiere_prorroga": False, "nueva_fecha_prorroga": None,
        "justificacion_prorroga": None, "url_evidencia": None, "observaciones": None,
    },
]

_efectividades: list[dict] = [
    {
        "id": 1, "plan_id": "PM-2024-0038",
        "evaluador": "Coordinador Calidad", "cargo_evaluador": "Coordinador SGC",
        "fecha_evaluacion": date(2024, 11, 5),
        "periodo_evaluado": PeriodoEvaluacion.UN_MES,
        "reincidencia": Reincidencia.NO,
        "metodos_verificacion": ["Revisión de indicadores del proceso", "Datos históricos antes vs. después"],
        "descripcion_verificacion": "Se verificó la conciliación automática activa en el ERP y se revisaron los estados financieros del Q4 sin diferencias.",
        "resultado_indicador": "Tasa de error pasó de 8.5% a 0.2%",
        "resultado": ResultadoEfectividad.EFECTIVO,
        "leccion_aprendida": "Configurar conciliación automática en el ERP elimina por completo las diferencias manuales. Replicable en Compras y Tesorería.",
        "aplica_otros_procesos": True,
        "procesos_donde_aplica": "Compras, Tesorería, Contabilidad",
        "observaciones": None, "url_evidencia": None,
    }
]

_causas: list[dict] = []

# ── INICIALIZACIÓN DESDE EXCEL ─────────────────────────────────────────────
# Al importar este módulo (arrancar el servidor), intentamos cargar
# los datos desde data/brujula.xlsx. Si no existe, usamos los datos
# de ejemplo definidos arriba.

def _inicializar():
    global _planes, _acciones, _efectividades
    try:
        from app.services.excel import cargar_excel
        datos = cargar_excel()
        if datos["planes"]:
            _planes = {p["id"]: p for p in datos["planes"] if p.get("id")}
            _acciones = datos["acciones"]
            _efectividades = datos["efectividades"]
            print(f"[DB] Cargado desde Excel: {len(_planes)} planes, {len(_acciones)} acciones")
        else:
            print("[DB] Excel no encontrado o vacío — usando datos de ejemplo")
    except Exception as e:
        print(f"[DB] No se pudo cargar Excel ({e}) — usando datos de ejemplo")

_inicializar()


def _guardar():
    """Guarda el estado actual en disco después de cada modificación."""
    try:
        from app.services.excel import guardar_excel
        from app.utils.serializer import serializar
        guardar_excel(
            serializar(list(_planes.values())),
            serializar(_acciones),
            serializar(_efectividades),
        )
    except Exception as e:
        print(f"[DB] Advertencia: no se pudo guardar Excel ({e})")


# ── FUNCIONES DE ACCESO ────────────────────────────────────────────────────

def listar_planes(
    estado: Optional[str] = None,
    prioridad: Optional[str] = None,
    fuente: Optional[str] = None,
    proceso: Optional[str] = None,
    busqueda: Optional[str] = None,
) -> list[dict]:
    """Retorna lista de planes con filtros opcionales."""
    resultado = list(_planes.values())

    if estado:
        resultado = [p for p in resultado if p["estado"] == estado]
    if prioridad:
        resultado = [p for p in resultado if p["prioridad"] == prioridad]
    if fuente:
        resultado = [p for p in resultado if p["fuente"] == fuente]
    if proceso:
        resultado = [p for p in resultado if proceso.lower() in p["proceso"].lower()]
    if busqueda:
        q = busqueda.lower()
        resultado = [
            p for p in resultado
            if q in p["id"].lower()
            or q in p["proceso"].lower()
            or q in p["responsable"].lower()
            or q in p["descripcion_hallazgo"].lower()
        ]

    # Agregar conteo de acciones a cada plan
    for plan in resultado:
        acc = [a for a in _acciones if a["plan_id"] == plan["id"]]
        plan["total_acciones"] = len(acc)
        plan["acciones_cerradas"] = sum(1 for a in acc if _estado_str(a.get("estado")) == "Cerrado")

    return resultado


def obtener_plan(plan_id: str) -> Optional[dict]:
    """Retorna un plan por ID, o None si no existe."""
    plan = _planes.get(plan_id)
    if plan:
        acc = [a for a in _acciones if a["plan_id"] == plan_id]
        plan["total_acciones"] = len(acc)
        plan["acciones_cerradas"] = sum(1 for a in acc if _estado_str(a.get("estado")) == "Cerrado")
    return plan


def crear_plan(datos: dict) -> dict:
    """Crea un plan nuevo con ID autogenerado."""
    nuevo_id = generar_id_plan(list(_planes.keys()))
    plan = {
        **datos,
        "id": nuevo_id,
        "estado": EstadoPlan.RADICADO,
        "fecha_radicacion": date.today(),
        "fecha_actualizacion": datetime.now(),
        "total_acciones": 0,
        "acciones_cerradas": 0,
    }
    _planes[nuevo_id] = plan
    _guardar()
    return plan


def actualizar_plan(plan_id: str, cambios: dict) -> Optional[dict]:
    """Actualiza campos de un plan existente."""
    if plan_id not in _planes:
        return None
    _planes[plan_id].update({k: v for k, v in cambios.items() if v is not None})
    _planes[plan_id]["fecha_actualizacion"] = datetime.now()
    _guardar()
    return _planes[plan_id]


def listar_acciones(plan_id: str) -> list[dict]:
    return [a for a in _acciones if a["plan_id"] == plan_id]


def crear_accion(datos: dict) -> dict:
    ids_existentes = [a["id"] for a in _acciones]
    nueva = {
        **datos,
        "id": generar_id_accion(ids_existentes),
        "estado": EstadoAccion.EN_EJECUCION,
        "fecha_cierre_real": None,
        "requiere_prorroga": False,
        "nueva_fecha_prorroga": None,
        "justificacion_prorroga": None,
        "url_evidencia": None,
    }
    _acciones.append(nueva)
    _guardar()
    return nueva


def actualizar_accion(accion_id: int, cambios: dict) -> Optional[dict]:
    for i, a in enumerate(_acciones):
        if a["id"] == accion_id:
            _acciones[i].update({k: v for k, v in cambios.items() if v is not None})
            fecha_inicio = _acciones[i].get("fecha_inicio")
            fecha_cierre = cambios.get("fecha_cierre_real") or _acciones[i].get("fecha_cierre_real")
            estado_nuevo = cambios.get("estado", _acciones[i].get("estado"))
            estado_str   = estado_nuevo.value if hasattr(estado_nuevo, "value") else str(estado_nuevo)
            if estado_str == "Cerrado" and fecha_inicio and fecha_cierre:
                _acciones[i]["dias_ejecucion"] = calcular_dias_ejecucion(fecha_inicio, fecha_cierre)
            _guardar()
            return _acciones[i]
    return None


def eliminar_accion(accion_id: int) -> Optional[dict]:
    global _acciones
    for a in _acciones:
        if a["id"] == accion_id:
            _acciones = [x for x in _acciones if x["id"] != accion_id]
            _guardar()
            return a
    return None


def crear_efectividad(datos: dict) -> dict:
    nueva = {
        **datos,
        "id": len(_efectividades) + 1,
        "url_evidencia": None,
    }
    _efectividades.append(nueva)
    actualizar_plan(datos["plan_id"], {"estado": EstadoPlan.EVALUADO})
    _guardar()
    return nueva


def obtener_efectividad(plan_id: str) -> Optional[dict]:
    for e in _efectividades:
        if e["plan_id"] == plan_id:
            return e
    return None


def obtener_metricas() -> dict:
    """Datos para el tablero de medición."""
    todos = list(_planes.values())

    # Comparar siempre como string — funciona con datos del Excel y con Enums
    estados_activos = {"Radicado", "En ejecución", "Vencido"}

    efectivos = [e for e in _efectividades if _estado_str(e.get("resultado")) == "Efectivo"]
    tasa = round(len(efectivos) / len(_efectividades) * 100) if _efectividades else 0

    dias_lista = [a["dias_ejecucion"] for a in _acciones if a.get("dias_ejecucion")]
    dias_prom = round(sum(dias_lista) / len(dias_lista)) if dias_lista else 0

    return {
        "total_activos": sum(1 for p in todos if _estado_str(p.get("estado")) in estados_activos),
        "vencidos":      sum(1 for p in todos if _estado_str(p.get("estado")) == "Vencido"),
        "tasa_efectividad":    tasa,
        "dias_promedio_cierre": dias_prom,
        "por_estado": {
            estado.value: sum(1 for p in todos if _estado_str(p.get("estado")) == estado.value)
            for estado in EstadoPlan
        },
        "por_prioridad": {
            prio.value: sum(1 for p in todos if _estado_str(p.get("prioridad")) == prio.value)
            for prio in Prioridad
        },
    }


def _estado_str(valor) -> str:
    """Convierte un estado a string sin importar si es Enum o str."""
    if hasattr(valor, "value"):
        return valor.value
    return str(valor)


def obtener_alertas() -> list[dict]:
    """Lista de alertas activas para el topbar con mensaje legible."""
    from app.utils.fechas import clasificar_urgencia, dias_para_vencer
    alertas = []
    for a in _acciones:
        # Comparar siempre como string — funciona con Enum y con str
        if _estado_str(a.get("estado")) == "En ejecución":
            fecha_promesa = a.get("fecha_promesa")
            if not fecha_promesa:
                continue
            urgencia = clasificar_urgencia(fecha_promesa, "En ejecución")
            if urgencia in ("vencido", "urgente"):
                plan  = _planes.get(a["plan_id"], {})
                dias  = dias_para_vencer(fecha_promesa)
                if dias < 0:
                    subtitulo = f"Acción {a['id']} · {plan.get('proceso','')} · {abs(dias)} días de retraso"
                else:
                    subtitulo = f"Acción {a['id']} sin evidencia · {a.get('responsable','')}"
                alertas.append({
                    "plan_id":      a["plan_id"],
                    "proceso":      plan.get("proceso", ""),
                    "accion_id":    a["id"],
                    "responsable":  a.get("responsable", ""),
                    "fecha_promesa": str(fecha_promesa),
                    "urgencia":     urgencia,
                    "titulo":       f"{a['plan_id']} {'vencido' if dias < 0 else f'vence en {dias} días'}",
                    "subtitulo":    subtitulo,
                })
    return alertas


def listar_causas(plan_id: str) -> list[dict]:
    """Retorna las causas registradas para un plan, ordenadas por consecutivo."""
    return sorted(
        [c for c in _causas if c["plan_id"] == plan_id],
        key=lambda x: x["consecutivo"]
    )

def crear_causa(datos: dict) -> dict:
    """Crea una nueva causa con consecutivo automático dentro del plan."""
    causas_plan = listar_causas(datos["plan_id"])
    consecutivo = len(causas_plan) + 1
    nueva = {
        **datos,
        "id": len(_causas) + 1,
        "consecutivo": consecutivo,
        "controlable": datos.get("controlable", None),
        "descripcion": datos.get("descripcion", ""),
        "url_evidencia_ac": None,
    }
    _causas.append(nueva)
    _guardar()
    return nueva

def actualizar_causa(causa_id: int, cambios: dict) -> Optional[dict]:
    for i, c in enumerate(_causas):
        if c["id"] == causa_id:
            _causas[i].update({k: v for k, v in cambios.items() if v is not None})
            _guardar()
            return _causas[i]
    return None

def eliminar_causa(causa_id: int) -> Optional[dict]:
    global _causas
    for c in _causas:
        if c["id"] == causa_id:
            _causas = [x for x in _causas if x["id"] != causa_id]
            # Reordenar consecutivos del plan
            plan_id = c["plan_id"]
            for idx, ca in enumerate(sorted(
                [x for x in _causas if x["plan_id"] == plan_id],
                key=lambda x: x["consecutivo"]
            )):
                ca["consecutivo"] = idx + 1
            _guardar()
            return c
    return None

def subir_evidencia_ac(plan_id: str, url: str) -> bool:
    """Registra la URL del archivo de evidencia AC del plan."""
    if plan_id not in _planes:
        return False
    _planes[plan_id]["url_evidencia_ac"] = url
    _guardar()
    return True

def ac_completo(plan_id: str) -> bool:
    """Verifica si el Momento 1 está completo: al menos 1 causa guardada."""
    causas = listar_causas(plan_id)
    return len(causas) > 0