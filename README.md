# Brújula de Mejoramiento

Aplicación web para gestionar planes de mejoramiento de un Sistema de Gestión de Calidad (SGC): desde la radicación de un hallazgo hasta el seguimiento de acciones, la evaluación de efectividad y el tablero de indicadores.

Backend en **FastAPI** y frontend en **HTML/CSS/JavaScript** sin frameworks. Los datos se persisten en un archivo Excel (`data/brujula.xlsx`) mientras se conecta SharePoint.

## Módulos

| Módulo | Qué hace |
|---|---|
| **Radicación** | Registra un plan con ID automático (`PM-AAAA-NNNN`) y fecha automática. Incluye guía para describir el hallazgo, matriz de priorización (impacto × frecuencia × riesgo) y árbol de decisión que recomienda la herramienta de análisis de causas. |
| **Seguimiento / Cierre** | Carga un plan, gestiona sus acciones (fechas, responsables, estado, prórrogas) y permite cerrarlo cuando todas las acciones están cerradas. Si el plan requiere análisis de causas, las acciones quedan bloqueadas hasta completarlo. |
| **Búsqueda** | Consulta de solo lectura con filtros por estado, prioridad y fuente. |
| **Efectividad** | Evaluación posterior al cierre (módulo del área de Calidad), con lección aprendida. |
| **Medición** | Tablero con planes activos, vencidos, tasa de efectividad y días promedio de cierre. |
| **Más herramientas** | Mi Brújula, aprobación de planes, lecciones aprendidas e historial de cambios. |

### Análisis de causas

- Cuestionario guiado de 4 preguntas que recomienda una de siete herramientas: 5 Por qués, Ishikawa, Pareto, FMEA/AMEF, 8D, Árbol de causas o Lluvia de ideas.
- Descarga del formato en Excel y del instructivo de la herramienta recomendada.
- Subida del análisis diligenciado (PDF o `.xlsx`), que queda guardado en `data/AC/` y se puede descargar desde el plan.


## Endpoints principales

Todos bajo el prefijo `/api/v1`.

| Método | Ruta | Descripción |
|---|---|---|
| GET / POST | `/planes/` | Listar y radicar planes |
| GET / PATCH | `/planes/{id}` | Consultar y actualizar un plan |
| POST | `/planes/{id}/cerrar` | Cerrar plan (todas las acciones cerradas) |
| GET / POST | `/acciones/...` | Acciones por plan |
| GET / POST | `/planes/{id}/causas` | Causas raíz del plan |
| POST | `/planes/{id}/ac/subir` | Subir análisis de causas diligenciado |
| GET | `/planes/{id}/ac/info` · `/ac/descargar` | Consultar y descargar el análisis subido |
| GET | `/dashboard/...` | Métricas y alertas |

## Estado y próximos pasos

- [x] Radicación con fecha automática, guía de hallazgo y matriz de prioridad
- [x] Árbol de decisión de herramientas de análisis y descarga de formatos
- [x] Subida de análisis de causas y bloqueo de acciones
- [ ] Prórrogas 1, 2 y 3 restringidas al área de Calidad (máximo 50 % del plazo inicial)
- [ ] Vincular cada acción con las causas que ataca
- [ ] Roles y autenticación con Microsoft
- [ ] Conexión a SharePoint (reemplaza `mock_db.py`)
- [ ] Instructivos en PDF para todas las herramientas


