from fastapi import APIRouter, HTTPException
from fastapi.responses import Response
from datetime import datetime
from app.services import mock_db as db
from app.services.excel import generar_excel, guardar_excel
from app.utils.serializer import serializar

router = APIRouter(prefix="/exportar", tags=["Exportar"])


@router.get("/excel")
def exportar_excel():
    """Descarga el Excel con todos los datos actuales."""
    try:
        planes        = serializar(db.listar_planes())
        acciones      = serializar(db._acciones)
        efectividades = serializar(db._efectividades)

        excel_bytes = generar_excel(planes, acciones, efectividades)
        fecha  = datetime.now().strftime("%Y%m%d_%H%M")
        nombre = f"Brujula_Mejoramiento_{fecha}.xlsx"

        return Response(
            content=excel_bytes,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": f'attachment; filename="{nombre}"'},
        )
    except ImportError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error generando Excel: {e}")


@router.post("/guardar")
def guardar_datos():
    """
    Fuerza el guardado inmediato en data/brujula.xlsx.
    Útil para asegurarse de que nada se pierda antes de cerrar el servidor.
    """
    try:
        planes        = serializar(db.listar_planes())
        acciones      = serializar(db._acciones)
        efectividades = serializar(db._efectividades)

        ruta = guardar_excel(planes, acciones, efectividades)
        return {
            "mensaje": "Datos guardados correctamente",
            "archivo": ruta,
            "planes":  len(planes),
            "acciones": len(acciones),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error guardando: {e}")
