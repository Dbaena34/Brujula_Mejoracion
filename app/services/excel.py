"""
excel.py — Lectura y escritura de la matriz Excel
──────────────────────────────────────────────────
Responsabilidades:
  1. generar_excel()   → crea el .xlsx en memoria para descarga
  2. guardar_excel()   → escribe el .xlsx en disco (data/brujula.xlsx)
  3. cargar_excel()    → lee el .xlsx del disco y retorna dicts
                         para poblar mock_db al arrancar el servidor

Flujo de persistencia local (sin SharePoint):
  arrancar servidor → cargar_excel() → poblar _planes/_acciones
  radicar/modificar → guardar_excel() → disco actualizado
  reiniciar         → cargar_excel() → datos persisten ✓

Cuando SharePoint esté conectado:
  guardar_excel() → subir a SharePoint con Graph API
  cargar_excel()  → descargar de SharePoint con Graph API
"""

import io
import os
from datetime import datetime, date
from typing import Optional

try:
    from openpyxl import Workbook, load_workbook
    from openpyxl.styles import PatternFill, Font, Alignment, Border, Side
    from openpyxl.utils import get_column_letter
    OPENPYXL_OK = True
except ImportError:
    OPENPYXL_OK = False

# Ruta del archivo en disco — dentro del proyecto
RUTA_EXCEL = os.path.join(os.path.dirname(__file__), "..", "..", "data", "brujula.xlsx")
RUTA_EXCEL = os.path.normpath(RUTA_EXCEL)


# ── PALETA ─────────────────────────────────────────────────────────────────
COLOR = {
    "header_bg":   "1C1F25",
    "header_font": "D4A832",
    "row_alt":     "16181C",
    "row_normal":  "0E0F11",
    "border":      "2C3140",
    "muted":       "7B8299",
    "white":       "E8EAF0",
    "gold":        "D4A832",
    "teal":        "3AC090",
    "red":         "E85050",
    "amber":       "D4822A",
}

ESTADO_COLORES = {
    "Radicado":     ("2C3140", "7B8299"),
    "En ejecución": ("1E3A5E", "4A90D9"),
    "Cerrado":      ("1A5040", "3AC090"),
    "Evaluado":     ("3C3570", "7C6EE8"),
    "Vencido":      ("5C1E1E", "E85050"),
}

PRIORIDAD_COLORES = {
    "Alta":  ("5C1E1E", "E85050"),
    "Media": ("5A3410", "D4822A"),
    "Baja":  ("1A5040", "3AC090"),
}

# Columnas de la hoja Planes — (nombre_col_excel, clave_dict, ancho)
COLS_PLANES = [
    ("ID",                   "id",                   14),
    ("Fecha Radicación",     "fecha_radicacion",     16),
    ("Proceso",              "proceso",              22),
    ("Responsable",          "responsable",          22),
    ("Correo",               "correo_responsable",   28),
    ("Fuente",               "fuente",               20),
    ("Tipo Hallazgo",        "tipo_hallazgo",        18),
    ("Prioridad",            "prioridad",            10),
    ("Tipo Acción",          "tipo_accion",          14),
    ("Estado",               "estado",               14),
    ("Requiere Análisis",    "requiere_analisis_causas", 14),
    ("Herramienta",          "herramienta_analisis", 20),
    ("Causa Raíz",           "causa_raiz",           40),
    ("Causa Controlable",    "causa_controlable",    14),
    ("Recursos",             "recursos_requeridos",  24),
    ("Total Acciones",       "total_acciones",       14),
    ("Acciones Cerradas",    "acciones_cerradas",    16),
]

COLS_ACCIONES = [
    ("ID Acción",            "id",                   10),
    ("ID Plan",              "plan_id",              14),
    ("Descripción",          "descripcion",          45),
    ("Responsable",          "responsable",          22),
    ("Correo",               "correo_responsable",   28),
    ("Fecha Inicio",         "fecha_inicio",         14),
    ("Fecha Promesa",        "fecha_promesa",        14),
    ("Fecha Cierre Real",    "fecha_cierre_real",    16),
    ("Días Ejecución",       "dias_ejecucion",       14),
    ("Estado",               "estado",               14),
    ("Requiere Prórroga",    "requiere_prorroga",    14),
    ("Nueva Fecha Prórroga", "nueva_fecha_prorroga", 16),
    ("Justificación",        "justificacion_prorroga", 30),
    ("Observaciones",        "observaciones",        30),
]

COLS_EFECTIVIDAD = [
    ("ID Plan",              "plan_id",              14),
    ("Evaluador",            "evaluador",            22),
    ("Cargo",                "cargo_evaluador",      20),
    ("Fecha Evaluación",     "fecha_evaluacion",     16),
    ("Período",              "periodo_evaluado",     22),
    ("Reincidencia",         "reincidencia",         14),
    ("Métodos",              "metodos_verificacion", 40),
    ("Descripción",          "descripcion_verificacion", 45),
    ("Indicador",            "resultado_indicador",  30),
    ("Resultado",            "resultado",            14),
    ("Lección Aprendida",    "leccion_aprendida",    50),
    ("Aplica Otros",         "aplica_otros_procesos", 12),
    ("Procesos",             "procesos_donde_aplica", 30),
    ("Observaciones",        "observaciones",        30),
]


# ── HELPERS DE ESTILO ───────────────────────────────────────────────────────

def _fill(hex_color: str) -> PatternFill:
    return PatternFill("solid", fgColor=hex_color)

def _font(color: str = "E8EAF0", bold: bool = False, size: int = 10) -> Font:
    return Font(name="Calibri", color=color, bold=bold, size=size)

def _border() -> Border:
    s = Side(style="thin", color=COLOR["border"])
    return Border(left=s, right=s, top=s, bottom=s)

def _center() -> Alignment:
    return Alignment(horizontal="center", vertical="center", wrap_text=True)

def _left() -> Alignment:
    return Alignment(horizontal="left", vertical="center", wrap_text=True)

def _str(val) -> str:
    """Convierte cualquier valor a string seguro para Excel."""
    if val is None:
        return ""
    if isinstance(val, bool):
        return "Sí" if val else "No"
    if isinstance(val, list):
        return ", ".join(str(x) for x in val)
    if hasattr(val, "value"):      # Enum
        return str(val.value)
    return str(val)


# ── CONSTRUCCIÓN DE HOJAS ──────────────────────────────────────────────────

def _escribir_hoja(wb: Workbook, titulo: str, columnas: list, filas: list[dict]):
    """
    Escribe una hoja completa: título, headers y filas de datos.
    columnas = [(header_texto, clave_dict, ancho), ...]
    """
    ws = wb.create_sheet(titulo)
    ws.sheet_view.showGridLines = False
    ws.freeze_panes = "A3"

    # Fila 1: título del documento
    n_cols = len(columnas)
    ws.merge_cells(f"A1:{get_column_letter(n_cols)}1")
    c = ws["A1"]
    c.value     = f"{titulo.upper()}  ·  Actualizado: {datetime.now().strftime('%d/%m/%Y %H:%M')}"
    c.fill      = _fill(COLOR["header_bg"])
    c.font      = _font(COLOR["gold"], bold=True, size=12)
    c.alignment = _center()
    ws.row_dimensions[1].height = 28

    # Fila 2: encabezados
    for col_i, (header, _, ancho) in enumerate(columnas, 1):
        cell = ws.cell(row=2, column=col_i, value=header)
        cell.fill      = _fill(COLOR["header_bg"])
        cell.font      = _font(COLOR["header_font"], bold=True)
        cell.alignment = _center()
        cell.border    = _border()
        ws.column_dimensions[get_column_letter(col_i)].width = ancho
    ws.row_dimensions[2].height = 22

    # Filas de datos
    for row_i, fila in enumerate(filas):
        bg = COLOR["row_alt"] if row_i % 2 == 0 else COLOR["row_normal"]
        for col_i, (_, clave, _) in enumerate(columnas, 1):
            val   = _str(fila.get(clave))
            cell  = ws.cell(row=row_i + 3, column=col_i, value=val)
            cell.fill      = _fill(bg)
            cell.font      = _font(COLOR["white"])
            cell.alignment = _left()
            cell.border    = _border()
        ws.row_dimensions[row_i + 3].height = 18

    return ws


# ── GENERAR (escritura en memoria para descarga) ───────────────────────────

def generar_excel(planes: list[dict], acciones: list[dict], efectividades: list[dict]) -> bytes:
    """Genera el .xlsx en memoria y retorna bytes para descarga."""
    if not OPENPYXL_OK:
        raise ImportError("openpyxl no está instalado. Ejecuta: pip install openpyxl")

    wb = Workbook()
    wb.remove(wb.active)   # quitar hoja vacía por defecto

    _escribir_hoja(wb, "Planes de Mejoramiento", COLS_PLANES,       planes)
    _escribir_hoja(wb, "Acciones",               COLS_ACCIONES,     acciones)
    _escribir_hoja(wb, "Efectividad",            COLS_EFECTIVIDAD,  efectividades)

    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    return buf.getvalue()


# ── GUARDAR EN DISCO ───────────────────────────────────────────────────────

def guardar_excel(planes: list[dict], acciones: list[dict], efectividades: list[dict]) -> str:
    """
    Escribe el .xlsx en disco en data/brujula.xlsx.
    Retorna la ruta absoluta del archivo guardado.
    En producción este mismo archivo se subirá a SharePoint.
    """
    if not OPENPYXL_OK:
        raise ImportError("openpyxl no está instalado.")

    os.makedirs(os.path.dirname(RUTA_EXCEL), exist_ok=True)

    wb = Workbook()
    wb.remove(wb.active)
    _escribir_hoja(wb, "Planes de Mejoramiento", COLS_PLANES,       planes)
    _escribir_hoja(wb, "Acciones",               COLS_ACCIONES,     acciones)
    _escribir_hoja(wb, "Efectividad",            COLS_EFECTIVIDAD,  efectividades)

    wb.save(RUTA_EXCEL)
    return RUTA_EXCEL


# ── CARGAR DESDE DISCO ─────────────────────────────────────────────────────

def _leer_fecha(val) -> Optional[date]:
    """Convierte celda de Excel a date de Python."""
    if val is None or val == "":
        return None
    if isinstance(val, (date, datetime)):
        return val.date() if isinstance(val, datetime) else val
    try:
        return date.fromisoformat(str(val).split("T")[0].split(" ")[0])
    except (ValueError, AttributeError):
        return None

def _leer_bool(val) -> bool:
    if isinstance(val, bool):
        return val
    return str(val).strip().lower() in ("sí", "si", "true", "1", "yes")


def cargar_excel() -> dict:
    """
    Lee data/brujula.xlsx y retorna:
        {
          "planes":       [dict, ...],
          "acciones":     [dict, ...],
          "efectividades":[dict, ...],
        }
    Retorna dicts vacíos si el archivo no existe.
    """
    if not OPENPYXL_OK:
        return {"planes": [], "acciones": [], "efectividades": []}

    if not os.path.exists(RUTA_EXCEL):
        return {"planes": [], "acciones": [], "efectividades": []}

    wb = load_workbook(RUTA_EXCEL, data_only=True)
    resultado = {"planes": [], "acciones": [], "efectividades": []}

    # ── Hoja Planes ────────────────────────────────────────────────────────
    if "Planes de Mejoramiento" in wb.sheetnames:
        ws = wb["Planes de Mejoramiento"]
        headers = [cell.value for cell in ws[2]]   # fila 2 = encabezados
        for row in ws.iter_rows(min_row=3, values_only=True):
            if not row[0]:   # fila vacía
                continue
            fila = dict(zip(headers, row))
            resultado["planes"].append({
                "id":                      _str(fila.get("ID")) or None,
                "fecha_radicacion":        _leer_fecha(fila.get("Fecha Radicación")),
                "proceso":                 _str(fila.get("Proceso")) or None,
                "responsable":             _str(fila.get("Responsable")) or None,
                "correo_responsable":      _str(fila.get("Correo")) or None,
                "fuente":                  _str(fila.get("Fuente")) or None,
                "tipo_hallazgo":           _str(fila.get("Tipo Hallazgo")) or None,
                "prioridad":               _str(fila.get("Prioridad")) or None,
                "tipo_accion":             _str(fila.get("Tipo Acción")) or None,
                "estado":                  _str(fila.get("Estado")) or "Radicado",
                "requiere_analisis_causas":_leer_bool(fila.get("Requiere Análisis")),
                "herramienta_analisis":    _str(fila.get("Herramienta")) or None,
                "causa_raiz":              _str(fila.get("Causa Raíz")) or None,
                "causa_controlable":       _leer_bool(fila.get("Causa Controlable")),
                "recursos_requeridos":     _str(fila.get("Recursos")) or None,
                "total_acciones":          int(fila.get("Total Acciones") or 0),
                "acciones_cerradas":       int(fila.get("Acciones Cerradas") or 0),
                "fecha_actualizacion":     None,
            })

    # ── Hoja Acciones ──────────────────────────────────────────────────────
    if "Acciones" in wb.sheetnames:
        ws = wb["Acciones"]
        headers = [cell.value for cell in ws[2]]
        for row in ws.iter_rows(min_row=3, values_only=True):
            if not row[0]:
                continue
            fila = dict(zip(headers, row))
            resultado["acciones"].append({
                "id":                      int(fila.get("ID Acción") or 0),
                "plan_id":                 _str(fila.get("ID Plan")) or None,
                "descripcion":             _str(fila.get("Descripción")) or None,
                "responsable":             _str(fila.get("Responsable")) or None,
                "correo_responsable":      _str(fila.get("Correo")) or None,
                "fecha_inicio":            _leer_fecha(fila.get("Fecha Inicio")),
                "fecha_promesa":           _leer_fecha(fila.get("Fecha Promesa")),
                "fecha_cierre_real":       _leer_fecha(fila.get("Fecha Cierre Real")),
                "dias_ejecucion":          int(fila.get("Días Ejecución") or 0) or None,
                "estado":                  _str(fila.get("Estado")) or "En ejecución",
                "requiere_prorroga":       _leer_bool(fila.get("Requiere Prórroga")),
                "nueva_fecha_prorroga":    _leer_fecha(fila.get("Nueva Fecha Prórroga")),
                "justificacion_prorroga":  _str(fila.get("Justificación")) or None,
                "observaciones":           _str(fila.get("Observaciones")) or None,
                "url_evidencia":           None,
            })

    # ── Hoja Efectividad ───────────────────────────────────────────────────
    if "Efectividad" in wb.sheetnames:
        ws = wb["Efectividad"]
        headers = [cell.value for cell in ws[2]]
        for i, row in enumerate(ws.iter_rows(min_row=3, values_only=True)):
            if not row[0]:
                continue
            fila = dict(zip(headers, row))
            metodos_raw = _str(fila.get("Métodos"))
            resultado["efectividades"].append({
                "id":                       i + 1,
                "plan_id":                  _str(fila.get("ID Plan")) or None,
                "evaluador":                _str(fila.get("Evaluador")) or None,
                "cargo_evaluador":          _str(fila.get("Cargo")) or None,
                "fecha_evaluacion":         _leer_fecha(fila.get("Fecha Evaluación")),
                "periodo_evaluado":         _str(fila.get("Período")) or None,
                "reincidencia":             _str(fila.get("Reincidencia")) or None,
                "metodos_verificacion":     [m.strip() for m in metodos_raw.split(",") if m.strip()],
                "descripcion_verificacion": _str(fila.get("Descripción")) or None,
                "resultado_indicador":      _str(fila.get("Indicador")) or None,
                "resultado":                _str(fila.get("Resultado")) or None,
                "leccion_aprendida":        _str(fila.get("Lección Aprendida")) or None,
                "aplica_otros_procesos":    _leer_bool(fila.get("Aplica Otros")),
                "procesos_donde_aplica":    _str(fila.get("Procesos")) or None,
                "observaciones":            _str(fila.get("Observaciones")) or None,
                "url_evidencia":            None,
            })

    return resultado
