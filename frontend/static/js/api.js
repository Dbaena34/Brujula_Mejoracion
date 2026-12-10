/**
 * api.js — Brújula de Mejoramiento
 * ─────────────────────────────────
 * Centraliza TODAS las llamadas al backend FastAPI.
 * El HTML nunca llama a fetch() directamente — siempre pasa por aquí.
 *
 * Equivalente en Python a tener un archivo requests_helper.py
 * que envuelve todas las llamadas HTTP.
 */

// API_BASE dinámico — detecta el entorno automáticamente:
//   localhost           → agrega :8000 (desarrollo local)
//   IP local            → agrega :8000 (red interna)
//   devtunnels.ms       → usa la URL tal cual, sin puerto (el tunnel ya lo maneja)
const _host = window.location.hostname;
const _esTunnel = _host.includes("devtunnels.ms") || _host.includes("tunnel");
const API_BASE = _esTunnel
  ? `${window.location.protocol}//${_host}/api/v1`
  : `${window.location.protocol}//${_host}:8000/api/v1`;

// ── UTILIDAD BASE ──────────────────────────────────────────────────────────

/**
 * Función base que envuelve fetch con manejo de errores consistente.
 * Todos los métodos de abajo usan esta función internamente.
 *
 * @param {string} endpoint  - Ruta relativa, ej. "/planes/"
 * @param {object} opciones  - Opciones de fetch (method, body, etc.)
 * @returns {Promise<any>}   - JSON de respuesta o lanza error
 */
async function llamarAPI(endpoint, opciones = {}) {
  const url = `${API_BASE}${endpoint}`;

  const config = {
    headers: { "Content-Type": "application/json" },
    ...opciones,
  };

  try {
    const response = await fetch(url, config);

    // Si el servidor retornó un error (4xx, 5xx), lanzarlo como excepción
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      // FastAPI puede retornar detail como string o como lista de objetos de validación
      let mensaje;
      if (typeof errorData.detail === "string") {
        mensaje = errorData.detail;
      } else if (Array.isArray(errorData.detail)) {
        // Errores de validación Pydantic: [{loc, msg, type}, ...]
        mensaje = errorData.detail.map(e => `${e.loc?.join("→") || ""}: ${e.msg}`).join(" | ");
      } else {
        mensaje = `Error ${response.status}`;
      }
      throw new Error(mensaje);
    }

    return await response.json();

  } catch (err) {
    // Si es error de red (servidor apagado, CORS, etc.)
    if (err.name === "TypeError") {
      throw new Error("No se puede conectar al servidor. ¿Está corriendo Python?");
    }
    throw err;
  }
}


// ── PLANES ─────────────────────────────────────────────────────────────────

const Planes = {

  /**
   * Lista todos los planes con filtros opcionales.
   * Reemplaza el array hardcodeado `planes[]` del HTML original.
   *
   * @param {object} filtros - { estado, prioridad, fuente, proceso, q }
   */
  async listar(filtros = {}) {
    const params = new URLSearchParams();
    if (filtros.estado)    params.append("estado", filtros.estado);
    if (filtros.prioridad) params.append("prioridad", filtros.prioridad);
    if (filtros.fuente)    params.append("fuente", filtros.fuente);
    if (filtros.proceso)   params.append("proceso", filtros.proceso);
    if (filtros.q)         params.append("q", filtros.q);

    const query = params.toString() ? `?${params}` : "";
    return llamarAPI(`/planes/${query}`);
  },

  /**
   * Obtiene el detalle completo de un plan por su ID.
   * @param {string} planId - ej. "PM-2024-0087"
   */
  async obtener(planId) {
    return llamarAPI(`/planes/${planId}`);
  },

  /**
   * Radica un nuevo plan de mejoramiento.
   * @param {object} datos - Campos del formulario de radicación
   */
  async crear(datos) {
    return llamarAPI("/planes/", {
      method: "POST",
      body: JSON.stringify(datos),
    });
  },

  /**
   * Actualiza campos de un plan (estado, prioridad, etc.).
   * @param {string} planId
   * @param {object} cambios - Solo los campos que cambian
   */
  async actualizar(planId, cambios) {
    return llamarAPI(`/planes/${planId}`, {
      method: "PATCH",
      body: JSON.stringify(cambios),
    });
  },

  /**
   * Cierra formalmente un plan (requiere todas las acciones cerradas).
   * @param {string} planId
   */
  async cerrar(planId) {
    return llamarAPI(`/planes/${planId}/cerrar`, { method: "POST" });
  },
};


// ── ACCIONES ───────────────────────────────────────────────────────────────

const Acciones = {

  /**
   * Lista todas las acciones de un plan.
   * @param {string} planId
   */
  async listar(planId) {
    return llamarAPI(`/acciones/plan/${planId}`);
  },

  /**
   * Crea una nueva acción dentro de un plan.
   * @param {object} datos - { plan_id, descripcion, responsable, fecha_inicio, fecha_promesa }
   */
  async crear(datos) {
    return llamarAPI("/acciones/", {
      method: "POST",
      body: JSON.stringify(datos),
    });
  },

  /**
   * Actualiza una acción existente (estado, prórroga, cierre).
   * @param {number} accionId
   * @param {object} cambios
   */
  async actualizar(accionId, cambios) {
    return llamarAPI(`/acciones/${accionId}`, {
      method: "PATCH",
      body: JSON.stringify(cambios),
    });
  },

  /**
   * Elimina una acción permanentemente.
   * @param {number} accionId
   */
  async eliminar(accionId) {
    return llamarAPI(`/acciones/${accionId}`, { method: "DELETE" });
  },
};


// ── EFECTIVIDAD ─────────────────────────────────────────────────────────────

const Efectividad = {

  /**
   * Obtiene la evaluación de efectividad de un plan.
   * @param {string} planId
   */
  async obtener(planId) {
    return llamarAPI(`/efectividad/${planId}`);
  },

  /**
   * Registra una nueva evaluación de efectividad.
   * @param {object} datos - Campos del formulario de efectividad
   */
  async registrar(datos) {
    return llamarAPI("/efectividad/", {
      method: "POST",
      body: JSON.stringify(datos),
    });
  },
};


// ── DASHBOARD ──────────────────────────────────────────────────────────────

const Dashboard = {

  /**
   * Métricas generales para el tablero de medición.
   */
  async metricas() {
    return llamarAPI("/dashboard/metricas");
  },

  /**
   * Alertas activas para el badge del topbar.
   */
  async alertas() {
    return llamarAPI("/dashboard/alertas");
  },
};


// ── ARCHIVOS ───────────────────────────────────────────────────────────────
// Esta sección se activa en Fase 3 (cuando lleguen las credenciales de SharePoint).

const Archivos = {

  /**
   * Sube un archivo de evidencia a SharePoint.
   * Usa FormData porque es un archivo binario, no JSON.
   *
   * @param {string} planId
   * @param {number} accionId
   * @param {File}   archivo   - Objeto File del input[type=file]
   */
  async subir(planId, accionId, archivo) {
    const formData = new FormData();
    formData.append("plan_id", planId);
    formData.append("accion_id", accionId);
    formData.append("archivo", archivo);

    // No pasar Content-Type — el browser lo pone automáticamente con el boundary
    const response = await fetch(`${API_BASE}/archivos/subir`, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || "Error al subir archivo");
    }

    return response.json();
  },
};


// ── EXPORTAR ───────────────────────────────────────────────────────────────

const Exportar = {

  /**
   * Descarga la matriz Excel completa.
   * Abre el archivo directamente en el navegador — el usuario ve el
   * diálogo "Guardar como" o se descarga automáticamente según el browser.
   */
  excel() {
    // Redirigir directo al endpoint — el browser maneja la descarga
    window.open(`${API_BASE}/exportar/excel`, "_blank");
  },
};
// Mini sistema de toast para mostrar éxito/error sin usar alert()

const Toast = {
  _contenedor: null,

  _init() {
    if (this._contenedor) return;
    this._contenedor = document.createElement("div");
    this._contenedor.style.cssText = `
      position: fixed; bottom: 40px; right: 20px; z-index: 9999;
      display: flex; flex-direction: column; gap: 8px; pointer-events: none;
    `;
    document.body.appendChild(this._contenedor);
  },

  _mostrar(mensaje, tipo) {
    this._init();
    const colores = {
      exito:    { bg: "var(--teal-bg)",   border: "var(--teal-dim)",   color: "var(--teal)" },
      error:    { bg: "var(--red-bg)",    border: "var(--red-dim)",    color: "var(--red)" },
      aviso:    { bg: "var(--amber-bg)",  border: "var(--amber-dim)",  color: "var(--amber)" },
      info:     { bg: "var(--blue-bg)",   border: "var(--blue-dim)",   color: "var(--blue)" },
    };
    const c = colores[tipo] || colores.info;

    const toast = document.createElement("div");
    toast.style.cssText = `
      background: ${c.bg}; border: 1px solid ${c.border}; color: ${c.color};
      padding: 10px 16px; border-radius: 8px; font-size: 13px; font-family: 'DM Sans', sans-serif;
      max-width: 360px; line-height: 1.5; pointer-events: auto;
      animation: slideIn .2s ease; box-shadow: 0 4px 16px rgba(0,0,0,.4);
    `;
    toast.textContent = mensaje;
    this._contenedor.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transition = "opacity .3s";
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  },

  exito: (msg) => Toast._mostrar(msg, "exito"),
  error: (msg) => Toast._mostrar(msg, "error"),
  aviso: (msg) => Toast._mostrar(msg, "aviso"),
  info:  (msg) => Toast._mostrar(msg, "info"),
};

// CSS de animación para los toasts
const _style = document.createElement("style");
_style.textContent = `@keyframes slideIn { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }`;
document.head.appendChild(_style);
