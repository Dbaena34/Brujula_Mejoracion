/**
 * app.js — Brújula de Mejoramiento
 * ─────────────────────────────────
 * Lógica de interfaz conectada al backend FastAPI.
 * Reemplaza el bloque <script> original del HTML.
 *
 * Estructura:
 *   1. Estado global de la app
 *   2. Navegación y dropdowns
 *   3. Radicación
 *   4. Seguimiento / Cierre
 *   5. Búsqueda
 *   6. Efectividad
 *   7. Dashboard / Medición
 *   8. Topbar (alertas, reloj)
 *   9. Inicialización
 */


// ══════════════════════════════════════════════════════════════════════════
// 1. ESTADO GLOBAL
// ══════════════════════════════════════════════════════════════════════════

const Estado = {
  planSeleccionadoBus: null,   // ID del plan seleccionado en Búsqueda
  accionesSeg: [],             // Acciones cargadas en Seguimiento
  planSegId: null,             // ID del plan cargado en Seguimiento
  efResultado: null,           // Resultado seleccionado en Efectividad
  metodos: [],                 // Datos de métodos de verificación
};


// ══════════════════════════════════════════════════════════════════════════
// 2. NAVEGACIÓN Y DROPDOWNS
// ══════════════════════════════════════════════════════════════════════════

function showPanel(id, btn) {
  document.querySelectorAll(".panel").forEach(p => p.classList.remove("active"));
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));

  const pnl = document.getElementById("pnl-" + id);
  if (pnl) pnl.classList.add("active");
  if (btn && btn.classList) btn.classList.add("active");

  // Acciones específicas al activar cada panel
  if (id === "bus")    cargarBusqueda();
  if (id === "seg")    inicializarSeguimiento();
  if (id === "med")    cargarMetricas();
  if (id === "inicio") cargarMisBrujula();
  if (id === "efe")    inicializarMetodos();

  closeAllDrops();
}

function toggleDrop(id) {
  const d = document.getElementById(id);
  const wasOpen = d.classList.contains("open");
  closeAllDrops();
  if (!wasOpen) d.classList.add("open");
}

function closeDrop(id) { document.getElementById(id).classList.remove("open"); }
function closeAllDrops() { document.querySelectorAll(".dropdown").forEach(d => d.classList.remove("open")); }

document.addEventListener("click", (e) => {
  if (!e.target.closest(".dropdown-wrap")) closeAllDrops();
});


// ══════════════════════════════════════════════════════════════════════════
// 3. RADICACIÓN
// ══════════════════════════════════════════════════════════════════════════

function setFechaHoy() {
  const hoy = new Date();
  const yyyy = hoy.getFullYear();
  const mm   = String(hoy.getMonth() + 1).padStart(2, "0");
  const dd   = String(hoy.getDate()).padStart(2, "0");
  document.getElementById("rad-fecha").value = `${yyyy}-${mm}-${dd}`;
}

function toggleAC(v) {
  document.getElementById("bloque-ac").classList.toggle("hidden", v !== "si");
}

async function radicarPlan() {
  const proceso = document.querySelector("#pnl-rad select").value;
  if (!proceso || proceso === "-- Seleccione --") {
    Toast.aviso("Seleccione el proceso antes de radicar.");
    return;
  }
  const datos = {
    proceso:                    getVal("rad-proceso"),
    responsable:                getVal("rad-responsable"),
    correo_responsable:         getVal("rad-correo"),
    fuente:                     getVal("rad-fuente"),
    descripcion_hallazgo:       getVal("rad-descripcion"),
    tipo_hallazgo:              getVal("rad-tipo-hallazgo"),
    prioridad:                  getVal("rad-prioridad"),
    tipo_accion:                getVal("rad-tipo-accion"),
    requiere_analisis_causas:   getVal("rad-requiere-ac") === "si",
    herramienta_analisis:       getVal("rad-herramienta") || null,
    causa_raiz:                 getVal("rad-causa-raiz") || null,
    causa_controlable:          getVal("rad-causa-controlable") === "Sí" ? true : false,
    recursos_requeridos:        getVal("rad-recursos") || null,
  };
  try {
    const resultado = await Planes.crear(datos);
    Toast.exito(`Plan ${resultado.plan.id} radicado correctamente`);
    limpiarRadicacion();
  } catch (err) {
    Toast.error(err.message);
  }
}

function limpiarRadicacion() {
  document.querySelectorAll("#pnl-rad input, #pnl-rad textarea, #pnl-rad select")
    .forEach(el => { el.value = ""; });
  document.getElementById("bloque-ac").classList.add("hidden");
  setFechaHoy();
}

window.addEventListener("DOMContentLoaded", () => {
    setFechaHoy();
});

function evaluarHerramientaAC() {

  const datos      = document.getElementById("ac-datos").value;
  const recurrente = document.getElementById("ac-recurrente").value;
  const causas     = document.getElementById("ac-causas").value;
  const norma      = document.getElementById("ac-norma").value;

  if (!datos || !recurrente || !causas || !norma) return;

  let herramienta = "";
  let justificacion = "";

  // PARETO
  if (datos === "si" && recurrente === "si") {
    herramienta = "Análisis de Pareto";
    justificacion = "Existen datos históricos y el problema es recurrente.";
  }

  // ISHIKAWA
  else if (causas === "multiples") {
    herramienta = "Ishikawa (6M)";
    justificacion = "Existen múltiples causas relacionadas.";
  }

  // 5 POR QUÉS
  else if (causas === "una") {
    herramienta = "5 Por qués";
    justificacion = "El problema parece originarse en una causa principal.";
  }

  // AMEF
  if (norma === "si") {
    herramienta = "FMEA / AMEF";
    justificacion = "El proceso posee requisitos normativos o regulatorios.";
  }

  document.getElementById("rad-herramienta").value = herramienta;

  document.getElementById("ac-resultado").innerHTML = `
    <b>Herramienta recomendada:</b> ${herramienta}<br>
    ${justificacion}
  `;
}

function reiniciarAC() {

  ["ac-datos","ac-recurrente","ac-causas","ac-norma"]
    .forEach(id => document.getElementById(id).value = "");

  document.getElementById("ac-resultado").innerHTML =
    "Responda las preguntas para obtener una recomendación automática.";

  document.getElementById("rad-herramienta").value = "";
}

// ── Árbol de decisión AC ───────────────────────────────────────────────

const AC_HERRAMIENTAS = {
  'Análisis de Pareto': {
    just: 'Tienes datos históricos y el problema es recurrente. Pareto identifica el 20% de causas que generan el 80% del problema.',
    instructivo: '/static/instructivos/Instructivo_Pareto.pdf',
    formato:     '/static/formatos/03_Analisis_Pareto.xlsx'
  },
  'FMEA / AMEF': {
    just: 'El proceso tiene requisitos normativos y el problema es crítico. FMEA anticipa modos de falla y su impacto.',
    instructivo: '/static/instructivos/Instructivo_FMEA.pdf',
    formato:     '/static/formatos/04_FMEA_AMEF.xlsx'
  },
  '8 Disciplinas (8D)': {
    just: 'Problema recurrente sin datos suficientes. Las 8D guían al equipo de forma estructurada hasta la solución permanente.',
    instructivo: '/static/instructivos/Instructivo_8D.pdf',
    formato:     '/static/formatos/05_8_Disciplinas.xlsx'
  },
  '5 Por qués': {
    just: 'Causa probable única y problema puntual. Los 5 por qués son ágiles y efectivos para cadenas causales simples.',
    instructivo: '/static/instructivos/Instructivo_5Porques.pdf',
    formato:     '/static/formatos/01_5_Porques.xlsx'
  },
  'Ishikawa (6M)': {
    just: 'Múltiples causas y sin datos cuantitativos. Ishikawa permite visualizar y categorizar todas las causas potenciales.',
    instructivo: '/static/instructivos/Instructivo_Ishikawa.pdf',
    formato:     '/static/formatos/02_Ishikawa_6M.xlsx'
  },
  'Árbol de causas': {
    just: 'Múltiples causas sin datos ni norma aplicable. El árbol construye la cadena causal de forma visual y colaborativa.',
    instructivo: '/static/instructivos/Instructivo_ArbolCausas.pdf',
    formato:     '/static/formatos/06_Arbol_Causas.xlsx'
  },
  'Lluvia de ideas': {
    just: 'Primera vez que ocurre o sin claridad sobre causas. Permite explorar posibilidades antes de aplicar una técnica más estructurada.',
    instructivo: '/static/instructivos/Instructivo_LluviaIdeas.pdf',
    formato:     '/static/formatos/07_Lluvia_de_Ideas.xlsx'
  },
};
const AC_GUIA = '/formatos/Cuestionario_Guia_Herramientas_Analisis.pdf';
const _acState = {};

function acCalcHerramienta() {
  const {q1,q2,q3,q4} = _acState;
  if (q2==='si' && q4==='si')           return 'FMEA / AMEF';
  if (q1==='si' && q2==='si')           return 'Análisis de Pareto';
  if (q2==='si')                         return '8 Disciplinas (8D)';
  if (q3==='una')                        return '5 Por qués';
  if (q3==='multiples' && q1==='si')    return 'Ishikawa (6M)';
  if (q3==='multiples')                  return 'Árbol de causas';
  return 'Lluvia de ideas';
}

function acResp(q, val, btn) {
  _acState['q'+q] = val;
  document.querySelectorAll(`#acq${q} .acq-btn`).forEach(b => b.classList.remove('sel'));
  btn.classList.add('sel');
  document.getElementById('acqn'+q).classList.add('done');
  const next = document.getElementById('acq'+(q+1));
  if (next) next.classList.remove('acq-locked');
  if (_acState.q1 && _acState.q2 && _acState.q3 && _acState.q4) acMostrarResultado();
}

function acMostrarResultado() {
  const herr = acCalcHerramienta();
  const data = AC_HERRAMIENTAS[herr];
  document.getElementById('ac-resultado-box').classList.remove('hidden');
  document.getElementById('ac-herr-chip').innerHTML =
    `<span class="badge b-cerrado" style="font-size:12px;padding:4px 12px">✓ ${herr}</span>`;
  document.getElementById('ac-herr-just').textContent = data.just;
  document.getElementById('ac-dl-row').innerHTML = `
    <button class="btn btn-ghost" style="font-size:11px;padding:6px 10px;justify-content:center"
            onclick="window.open('${AC_GUIA}')">Cuestionario guía</button>
    <button class="btn btn-ghost" style="font-size:11px;padding:6px 10px;justify-content:center"
            onclick="window.open('${data.instructivo}')">Instructivo ${herr}</button>
    <button class="btn btn-ghost" style="font-size:11px;padding:6px 10px;justify-content:center"
            onclick="window.open('${data.formato}')">↓ Descargar formato</button>
  `;
  // Autocompletar el select
  document.getElementById('rad-herramienta').value = herr;
  window._acHerramienta = herr;
}

function acReiniciar() {
  Object.keys(_acState).forEach(k => delete _acState[k]);
  window._acHerramienta = null;
  for (let i=1;i<=4;i++) {
    document.querySelectorAll(`#acq${i} .acq-btn`).forEach(b => b.classList.remove('sel'));
    document.getElementById('acqn'+i).classList.remove('done');
    if (i>1) document.getElementById('acq'+i).classList.add('acq-locked');
  }
  document.getElementById('ac-resultado-box').classList.add('hidden');
  document.getElementById('rad-herramienta').value = '';
}

// ── Matriz de priorización ─────────────────────────────────────────────

function abrirMatriz() {
  if (document.getElementById("matriz-overlay")) return;

  const overlay = document.createElement("div");
  overlay.id = "matriz-overlay";
  overlay.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;z-index:9999";
  overlay.addEventListener("click", e => { if (e.target === overlay) cerrarMatriz(); });

  overlay.innerHTML = `
    <div style="background:var(--panel);border:1px solid var(--border);border-radius:14px;
                width:min(820px,94vw);max-height:88vh;overflow-y:auto;display:flex;flex-direction:column">
      <div style="display:flex;align-items:center;justify-content:space-between;
                  padding:12px 16px;border-bottom:1px solid var(--border);flex-shrink:0">
        <span style="font-size:14px;font-weight:500;color:var(--text)">Matriz de priorización</span>
        <button onclick="cerrarMatriz()"
                style="background:transparent;border:none;color:var(--text-muted);
                       cursor:pointer;font-size:20px;line-height:1;padding:0 4px">×</button>
      </div>
      <div style="padding:16px;flex:1" id="matriz-contenido"></div>
      <div style="padding:12px 16px;border-top:1px solid var(--border);
                  display:flex;justify-content:flex-end;gap:8px;flex-shrink:0">
        <button class="btn btn-ghost" onclick="cerrarMatriz()">Cerrar</button>
        <button class="btn btn-primary" onclick="aplicarPrioridad()">Aplicar prioridad →</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);
  renderizarMatriz();
}

function cerrarMatriz() {
  document.getElementById("matriz-overlay")?.remove();
}

function renderizarMatriz() {
  const el = document.getElementById("matriz-contenido");
  if (!el) return;

  const dims = [
    { dim:'i', title:'Impacto',    sub:'Consecuencia para la organización',
      opts:['Baja — afectación mínima','Media — afecta proceso','Alta — impacta cliente / dinero'] },
    { dim:'f', title:'Frecuencia', sub:'Qué tan recurrente es el problema',
      opts:['Baja — ocurre de forma aislada','Media — ha ocurrido varias veces','Alta — es recurrente o constante'] },
    { dim:'r', title:'Riesgo',     sub:'Potencial de consecuencias futuras',
      opts:['Bajo — poco probable que empeore','Medio — puede generar problemas','Alto — alta probabilidad crítica'] },
  ];

  const colores = ['#EAF3DE|#27500A','#FAEEDA|#633806','#FCEBEB|#791F1F'];

  el.innerHTML = `
    <div style="font-size:12px;color:var(--text-muted);line-height:1.6;padding:9px 12px;
                background:var(--surface);border-left:2px solid var(--teal);
                border-radius:0 6px 6px 0;margin-bottom:14px">
      Califique el impacto, la frecuencia y el riesgo del hallazgo. El sistema calculará
      automáticamente su nivel de prioridad para definir el tratamiento del plan de mejora.
    </div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:14px">
      ${dims.map(({ dim, title, sub, opts }) => `
        <div style="background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:10px 12px">
          <div style="font-size:12px;font-weight:500;color:var(--text);margin-bottom:2px">${title}</div>
          <div style="font-size:10px;color:var(--text-muted);margin-bottom:10px">${sub}</div>
          ${opts.map((opt, n) => {
            const [bg, tc] = colores[n].split('|');
            return `<button onclick="mSelDim('${dim}',${n+1},this)"
                      data-dim="${dim}" data-val="${n+1}"
                      style="width:100%;margin-bottom:5px;padding:7px 10px;border-radius:8px;
                             border:1px solid var(--border);background:var(--card);color:var(--text);
                             cursor:pointer;font-size:11.5px;text-align:left;
                             display:flex;align-items:center;gap:8px;font-family:inherit">
                      <span style="width:18px;height:18px;border-radius:50%;background:${bg};color:${tc};
                                   display:flex;align-items:center;justify-content:center;
                                   font-size:10px;font-weight:500;flex-shrink:0">${n+1}</span>
                      ${opt}
                    </button>`;
          }).join('')}
        </div>`).join('')}
    </div>
    <div style="border-top:1px solid var(--border);padding-top:12px;display:flex;align-items:stretch;gap:10px">
      <div style="min-width:90px;display:flex;flex-direction:column;align-items:center;justify-content:center;
                  background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:14px">
        <div id="m-score" style="font-size:32px;font-weight:500;color:var(--text-dim);line-height:1;margin-bottom:4px">—</div>
        <div style="font-size:10px;color:var(--text-muted);text-align:center">Puntuación<br>total</div>
      </div>
      <div style="flex:1">
        <div style="font-size:10px;font-weight:500;color:var(--text-muted);margin-bottom:6px">Escala de prioridad</div>
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:3px;margin-bottom:8px">
          ${[['g','#EAF3DE','#27500A','Baja','1–6'],
             ['y','#FAEEDA','#633806','Media','7–13'],
             ['o','#FAC775','#854F0B','Alta','14–20'],
             ['r','#FCEBEB','#791F1F','Extrema','21–27']].map(([k,bg,tc,label,rng]) =>
            `<div id="mseg-${k}" style="background:${bg};border-radius:4px;padding:6px 4px;
                                         text-align:center;border:2px solid transparent">
               <div style="font-size:9px;font-weight:500;color:${tc}">${label}</div>
               <div style="font-size:9px;color:${tc};opacity:.8">${rng}</div>
             </div>`).join('')}
        </div>
        <div id="m-result-msg" style="font-size:12px;color:var(--text-muted);padding:8px 10px;
                                       background:var(--surface);border-radius:8px">
          Seleccione un valor en cada dimensión para obtener el resultado.
        </div>
      </div>
    </div>
  `;

  window._mState  = { i:0, f:0, r:0 };
  window._mResult = null;
}

function mSelDim(dim, val, btn) {
  window._mState[dim] = val;

  document.querySelectorAll(`[data-dim="${dim}"]`).forEach(b => {
    b.style.background  = "var(--card)";
    b.style.borderColor = "var(--border)";
    b.style.color       = "var(--text)";
  });

  const colSel = ['','#EAF3DE|#27500A|#639922','#FAEEDA|#633806|#BA7517','#FCEBEB|#791F1F|#A32D2D'][val].split('|');
  btn.style.background  = colSel[0];
  btn.style.color       = colSel[1];
  btn.style.borderColor = colSel[2];

  const { i, f, r } = window._mState;
  if (!i || !f || !r) return;

  const score = i * f * r;
  document.getElementById("m-score").textContent = score;
  document.getElementById("m-score").style.color = "var(--text)";

  const key = score <= 6 ? "g" : score <= 13 ? "y" : score <= 20 ? "o" : "r";

  const msgs = {
    g: "Prioridad baja — monitorear en el próximo ciclo de revisión.",
    y: "Prioridad media — gestionar con plan de mejora y seguimiento periódico.",
    o: "Prioridad alta — requiere acciones inmediatas y análisis de causas obligatorio.",
    r: "Prioridad extrema — escalar de inmediato a gerencia y activar plan de contingencia.",
  };
  const borders = { g:"#3B6D11", y:"#BA7517", o:"#854F0B", r:"#A32D2D" };

  ["g","y","o","r"].forEach(k => {
    document.getElementById(`mseg-${k}`).style.borderColor = k === key ? borders[k] : "transparent";
  });
  document.getElementById("m-result-msg").textContent = msgs[key];

  window._mResult = { score, key };
}

function aplicarPrioridad() {
  const res = window._mResult;
  if (!res) { alert("Calcule la prioridad antes de aplicar."); return; }
  const nivel = res.key === "g" ? "Baja" : res.key === "y" ? "Media" : "Alta";
  document.getElementById("rad-prioridad").value = nivel;
  cerrarMatriz();
  alert(`Prioridad ${nivel} aplicada — puntuación: ${res.score}`);
}

window.abrirMatriz = abrirMatriz;
window.cerrarMatriz = cerrarMatriz;
window.mSelDim = mSelDim;
window.aplicarPrioridad = aplicarPrioridad;

// ── Archivos AC ───────────────────────────────────────────────────────────

async function subirAC(planId, inputFile) {
  const archivo = inputFile.files[0];
  if (!archivo) { Toast.aviso("Seleccione un archivo antes de subir."); return; }

  const ext = archivo.name.split('.').pop().toLowerCase();
  if (!['pdf','xlsx'].includes(ext)) {
    Toast.aviso("Solo se permiten archivos PDF o Excel (.xlsx).");
    return;
  }

  const formData = new FormData();
  formData.append("archivo", archivo);

  try {
    const res = await fetch(`/api/v1/planes/${planId}/ac/subir`, {
      method: "POST",
      body: formData
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || "Error al subir el archivo.");
    }
    const data = await res.json();
    Toast.exito("Análisis de causas subido correctamente.");
    return data.meta;
  } catch (err) {
    Toast.error(err.message);
  }
}

async function consultarAC(planId) {
  try {
    const res = await fetch(`/api/v1/planes/${planId}/ac/info`);
    return await res.json();
  } catch {
    return { tiene_ac: false };
  }
}

function descargarAC(planId) {
  window.open(`/api/v1/planes/${planId}/ac/descargar`, "_blank");
}

async function ejecutarSubidaAC() {
  const planId = window._planActual; // ID del plan cargado en seguimiento
  if (!planId) { Toast.aviso("Cargue un plan antes de subir el AC."); return; }
  const input = document.getElementById("ac-file-input");
  const meta = await subirAC(planId, input);
  if (meta) renderAcSubido(meta);
}

function renderAcSubido(meta) {
  const info = document.getElementById("ac-subida-info");
  const form = document.getElementById("ac-subida-form");
  const estado = document.getElementById("ac-subida-estado");

  const fecha = new Date(meta.subido_en).toLocaleDateString("es-CO", {
    day:"2-digit", month:"short", year:"numeric", hour:"2-digit", minute:"2-digit"
  });

  info.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;
                padding:8px 10px;background:var(--teal-bg);border:1px solid var(--teal-dim);
                border-radius:var(--radius-sm)">
      <div>
        <div style="font-size:12px;font-weight:500;color:var(--teal)">${meta.nombre}</div>
        <div style="font-size:11px;color:var(--text-muted);margin-top:2px">Subido el ${fecha}</div>
      </div>
      <button class="btn btn-ghost" style="font-size:11px;padding:4px 10px"
              onclick="descargarAC('${meta.plan_id}')">↓ Descargar</button>
    </div>
    <button class="btn btn-ghost" style="font-size:11px;margin-top:8px"
            onclick="document.getElementById('ac-subida-info').classList.add('hidden');
                     document.getElementById('ac-subida-form').classList.remove('hidden')">
      Reemplazar archivo
    </button>
  `;

  info.classList.remove("hidden");
  form.classList.add("hidden");
  estado.textContent = "AC cargado";
  estado.className = "badge b-cerrado";
}

// ══════════════════════════════════════════════════════════════════════════
// 4. SEGUIMIENTO / CIERRE
// ══════════════════════════════════════════════════════════════════════════

async function inicializarSeguimiento() {
  // Poblar el selector con TODOS los planes disponibles (incluyendo los recién radicados)
  try {
    const planes = await Planes.listar();
    const sel = document.getElementById("seg-plan-select");
    if (!sel) return;
    sel.innerHTML = '<option value="">— Seleccione un plan —</option>';
    planes.forEach(p => {
      const op = document.createElement("option");
      op.value = p.id;
      op.textContent = `${p.id} · ${p.proceso} · ${p.estado}`;
      sel.appendChild(op);
    });
  } catch (err) {
    console.warn("No se pudo cargar lista de planes:", err.message);
  }
}

function seleccionarPlanSeg() {
  const sel = document.getElementById("seg-plan-select");
  const input = document.getElementById("seg-id-input");
  if (sel && input) input.value = sel.value;
}

async function cargarSeg() {
  const input = document.getElementById("seg-id-input");
  const planId = input.value.trim().toUpperCase();
  
  if (!planId) {
    Toast.aviso("Ingrese o seleccione un ID de plan.");
    return;
  }

  try {
    const [plan, acciones] = await Promise.all([
      Planes.obtener(planId),
      Acciones.listar(planId),
    ]);

    Estado.planSegId = planId;
    Estado.accionesSeg = acciones;

    document.getElementById("seg-plan-id").textContent          = plan.id;
    document.getElementById("seg-hall-proceso").textContent     = plan.proceso || "—";
    document.getElementById("seg-hall-responsable").textContent = plan.responsable || "—";
    document.getElementById("seg-hall-prioridad").textContent   = plan.prioridad || "—";
    document.getElementById("seg-hall-herramienta").textContent = plan.herramienta_analisis || "N/A";
    document.getElementById("seg-hall-fecha").textContent       = formatearFecha(plan.fecha_radicacion);
    document.getElementById("seg-hall-desc").textContent        = plan.descripcion_hallazgo || "—";
    document.getElementById("seg-hall-causa").textContent       = plan.causa_raiz || "No aplica";

    document.getElementById("seg-contenido").classList.remove("hidden");

    // ── Verificar si requiere AC ──────────────────────────────────────────
    const requiereAC = plan.requiere_analisis_causas === true;
    await inicializarACseg(planId, plan, requiereAC);

    renderAcciones();
    actualizarContadoresSeg();

  } catch (err) {
    Toast.error(err.message);
  }
}

function renderAcciones() {
  const c = document.getElementById("acciones-container");
  c.innerHTML = "";

  Estado.accionesSeg.forEach((ac, idx) => {
    const cerrada = ac.estado === "Cerrado";
    const prorrogada = ac.requiere_prorroga;

    let badge = "";
    if (cerrada)        badge = '<span class="badge b-cerrado">Cerrada</span>';
    else if (prorrogada) badge = '<span class="badge b-prorrogado">Prorrogada</span>';
    else                badge = '<span class="badge b-ejecucion">En ejecución</span>';

    const delBtn = Estado.accionesSeg.length > 1
      ? `<button class="btn btn-danger" style="font-size:11px;padding:3px 8px" onclick="eliminarAccion(${ac.id})">Eliminar</button>`
      : "";

    const prrBox = prorrogada ? `
      <div class="prorroga-box">
        <div class="form-grid" style="margin-bottom:0">
          <div class="field">
            <label style="color:var(--red)">Nueva fecha de finalización <span class="req">*</span></label>
            <input type="date" id="prr-fecha-${ac.id}" value="${ac.nueva_fecha_prorroga || ""}"
              onchange="guardarProrroga(${ac.id})">
          </div>
          <div class="field">
            <label style="color:var(--red)">Justificación</label>
            <input type="text" id="prr-just-${ac.id}" value="${ac.justificacion_prorroga || ""}"
              placeholder="Motivo de la prórroga..." onblur="guardarProrroga(${ac.id})">
          </div>
        </div>
      </div>` : "";

    const div = document.createElement("div");
    div.className = "accion-card";
    div.innerHTML = `
      <div class="ac-header">
        <span style="font-size:13px;font-weight:500;color:var(--text)">Acción ${idx + 1}</span>
        <div style="display:flex;gap:6px;align-items:center">${badge}${delBtn}</div>
      </div>
      <div class="form-grid">
        <div class="field">
          <label>Acción propuesta <span class="req">*</span></label>
          <textarea id="ac-desc-${ac.id}" onblur="guardarAccion(${ac.id})">${ac.descripcion || ""}</textarea>
        </div>
        <div class="field">
          <label>Responsable <span class="req">*</span></label>
          <input type="text" id="ac-resp-${ac.id}" value="${ac.responsable || ""}" onblur="guardarAccion(${ac.id})">
        </div>
      </div>
      <div class="form-grid-3">
        <div class="field">
          <label>Correo del responsable</label>
          <input type="email" id="ac-correo-${ac.id}" value="${ac.correo_responsable || ""}" placeholder="correo@org.com" onblur="guardarAccion(${ac.id})">
        </div>
        <div class="field">
          <label>Fecha de inicio <span class="req">*</span></label>
          <input type="date" id="ac-inicio-${ac.id}" value="${ac.fecha_inicio || ""}" onchange="calcularTiempoUI(${ac.id})">
        </div>
        <div class="field">
          <label>Fecha promesa <span class="req">*</span></label>
          <input type="date" id="ac-promesa-${ac.id}" value="${ac.fecha_promesa || ""}" onchange="calcularTiempoUI(${ac.id})">
        </div>
      </div>
      <div class="form-grid">
        <div class="field">
          <label>Estado <span class="req">*</span></label>
          <select id="ac-estado-${ac.id}" onchange="cambiarEstadoAccion(${ac.id}, this.value)">
            <option value="En ejecución" ${!cerrada ? "selected" : ""}>En ejecución</option>
            <option value="Cerrado" ${cerrada ? "selected" : ""}>Cerrado</option>
          </select>
        </div>
        <div class="field">
          <label>Fecha de finalización real</label>
          <input type="date" id="ac-cierre-${ac.id}" value="${ac.fecha_cierre_real || ""}" onchange="calcularTiempoUI(${ac.id})">
        </div>
      </div>
      <div class="form-grid">
        <div class="field">
          <label>¿Requiere prórroga?</label>
          <select id="ac-prr-${ac.id}" onchange="cambiarProrroga(${ac.id}, this.value)">
            <option value="no" ${!prorrogada ? "selected" : ""}>No</option>
            <option value="si" ${prorrogada ? "selected" : ""}>Sí</option>
          </select>
        </div>
        <div class="field">
          <label>Días de ejecución (automático)</label>
          <input type="text" id="ac-dias-${ac.id}" disabled value="${ac.dias_ejecucion ? ac.dias_ejecucion + " días" : ""}" style="background:var(--surface);color:var(--text-dim)">
        </div>
      </div>
      <div class="form-grid">
        <div class="field">
          <label>Observaciones</label>
          <input type="text" id="ac-obs-${ac.id}" value="${ac.observaciones || ""}" placeholder="Notas adicionales..." onblur="guardarAccion(${ac.id})">
        </div>
      </div>
      ${prrBox}
    `;
    c.appendChild(div);
  });
}

async function inicializarACseg(planId, plan, requiereAC) {
  const boxAC      = document.getElementById("seg-ac-box");
  const bloqueado  = document.getElementById("seg-acciones-bloqueado");
  const btnAgregar = document.querySelector(".btn-add");

  if (!requiereAC) {
    boxAC.classList.add("hidden");
    bloqueado.classList.add("hidden");
    if (btnAgregar) btnAgregar.style.display = "block";
    return;
  }

  boxAC.classList.remove("hidden");
  document.getElementById("seg-ac-herramienta").textContent = plan.herramienta_analisis || "—";
  document.getElementById("seg-ac-causa").textContent       = plan.causa_raiz || "—";

  // Cargar causas existentes
  await inicializarCausasSeg(planId);   // ← nueva línea

  // Consultar archivo AC
  const infoAC = await consultarAC(planId);
  if (infoAC.tiene_ac) {
    renderACsubidoSeg(infoAC);
  }

  // Verificar si AC está completo para decidir bloqueo
  const { ac_completo } = await Causas.acCompleto(planId);
  if (ac_completo) {
    desbloquearAccionesSeg();
  } else {
    bloquearAccionesSeg();
  }
}
// Guarda cambios de texto/fechas de una acción al perder el foco (onblur)
async function guardarAccion(accionId) {
  const cambios = {
    descripcion:        getVal(`ac-desc-${accionId}`),
    responsable:        getVal(`ac-resp-${accionId}`),
    correo_responsable: getVal(`ac-correo-${accionId}`) || null,
    fecha_inicio:       getVal(`ac-inicio-${accionId}`) || null,
    fecha_promesa:      getVal(`ac-promesa-${accionId}`) || null,
    observaciones:      getVal(`ac-obs-${accionId}`) || null,
  };

  try {
    await Acciones.actualizar(accionId, cambios);
  } catch (err) {
    Toast.error("Error guardando acción: " + err.message);
  }
}

async function cambiarEstadoAccion(accionId, nuevoEstado) {
  const fechaCierre = getVal(`ac-cierre-${accionId}`) || null;

  if (nuevoEstado === "Cerrado" && !fechaCierre) {
    Toast.aviso("Ingrese la fecha de finalización real antes de cerrar la acción.");
    document.getElementById(`ac-estado-${accionId}`).value = "En ejecución";
    return;
  }

  try {
    const resultado = await Acciones.actualizar(accionId, {
      estado: nuevoEstado,
      fecha_cierre_real: fechaCierre,
    });

    // Actualizar el estado local
    const idx = Estado.accionesSeg.findIndex(a => a.id === accionId);
    if (idx >= 0) Estado.accionesSeg[idx] = resultado.accion;

    renderAcciones();
    actualizarContadoresSeg();
    Toast.exito(`Acción ${nuevoEstado === "Cerrado" ? "cerrada" : "actualizada"} correctamente`);
  } catch (err) {
    Toast.error(err.message);
  }
}

async function cambiarProrroga(accionId, valor) {
  const requiere = valor === "si";
  try {
    await Acciones.actualizar(accionId, { requiere_prorroga: requiere });
    const idx = Estado.accionesSeg.findIndex(a => a.id === accionId);
    if (idx >= 0) Estado.accionesSeg[idx].requiere_prorroga = requiere;
    renderAcciones();
  } catch (err) {
    Toast.error(err.message);
  }
}

async function guardarProrroga(accionId) {
  const nuevaFecha = getVal(`prr-fecha-${accionId}`) || null;
  const justificacion = getVal(`prr-just-${accionId}`) || null;
  try {
    await Acciones.actualizar(accionId, {
      nueva_fecha_prorroga: nuevaFecha,
      justificacion_prorroga: justificacion,
    });
  } catch (err) {
    Toast.error(err.message);
  }
}

async function agregarAccion() {
  if (!Estado.planSegId) return;
  try {
    const resultado = await Acciones.crear({
      plan_id:       Estado.planSegId,
      descripcion:   null,
      responsable:   null,
      fecha_inicio:  new Date().toISOString().split("T")[0],
      fecha_promesa: null,   // null, no "" — evita error de conversión de fecha
    });
    Estado.accionesSeg.push(resultado.accion);
    renderAcciones();
    actualizarContadoresSeg();
    Toast.info("Acción agregada. Complete los campos y guarde.");
  } catch (err) {
    Toast.error(err.message);
  }
}

async function eliminarAccion(accionId) {
  if (Estado.accionesSeg.length <= 1) {
    Toast.aviso("El plan debe tener al menos una acción.");
    return;
  }
  try {
    await Acciones.eliminar(accionId);
    Estado.accionesSeg = Estado.accionesSeg.filter(a => a.id !== accionId);
    renderAcciones();
    actualizarContadoresSeg();
    Toast.info("Acción eliminada.");
  } catch (err) {
    Toast.error(err.message);
  }
}

function calcularTiempoUI(accionId) {
  const ini = getVal(`ac-inicio-${accionId}`);
  const fin = getVal(`ac-cierre-${accionId}`) || getVal(`ac-promesa-${accionId}`);
  const campo = document.getElementById(`ac-dias-${accionId}`);
  if (ini && fin && campo) {
    const dias = Math.round((new Date(fin) - new Date(ini)) / 86400000);
    campo.value = dias >= 0 ? `${dias} días` : "Fecha inválida";
  }
}

function actualizarContadoresSeg() {
  const t  = Estado.accionesSeg.length;
  const cr = Estado.accionesSeg.filter(a => a.estado === "Cerrado").length;
  const ej = t - cr;
  const pr = Estado.accionesSeg.filter(a => a.requiere_prorroga).length;

  document.getElementById("seg-ctrs").innerHTML = `
    <div class="ctr"><div class="ctr-n">${t}</div><div class="ctr-l">Total</div></div>
    <div class="ctr"><div class="ctr-n" style="color:var(--blue)">${ej}</div><div class="ctr-l">En ejecución</div></div>
    <div class="ctr"><div class="ctr-n" style="color:var(--teal)">${cr}</div><div class="ctr-l">Cerradas</div></div>
    <div class="ctr"><div class="ctr-n" style="color:var(--amber)">${pr}</div><div class="ctr-l">Prorrogadas</div></div>
  `;

  const psb = document.getElementById("seg-psb");
  const bc  = document.getElementById("btn-cerrar-plan");

  if (t > 0 && cr === t) {
    psb.className = "psb ib-success";
    psb.innerHTML = "<strong>Todas las acciones cerradas.</strong> El plan está listo para cerrarse formalmente.";
    bc.style.display = "inline-block";
  } else if (cr > 0) {
    psb.className = "psb ib-blue";
    psb.innerHTML = `<strong>En ejecución</strong> — ${cr} de ${t} acciones cerradas.`;
    bc.style.display = "none";
  } else {
    psb.className = "psb ib-warn";
    psb.innerHTML = "Sin acciones cerradas. Complete y cierre cada acción para avanzar.";
    bc.style.display = "none";
  }
}

async function cerrarPlan() {
  if (!Estado.planSegId) return;
  try {
    const resultado = await Planes.cerrar(Estado.planSegId);
    Toast.exito(resultado.mensaje);
    document.getElementById("btn-cerrar-plan").style.display = "none";
  } catch (err) {
    Toast.error(err.message);
  }
}

function toggleHallazgo(bid, btnId) {
  const b   = document.getElementById(bid);
  const btn = document.getElementById(btnId);
  const vis = b.style.display !== "none" && b.style.display !== "";
  b.style.display  = vis ? "none" : "block";
  if (btn) btn.textContent = vis ? "Ver detalle" : "Ocultar";
}

// ── AC en seguimiento ─────────────────────────────────────────────────────

async function inicializarACseg(planId, plan, requiereAC) {
  const boxAC        = document.getElementById("seg-ac-box");
  const bloqueado    = document.getElementById("seg-acciones-bloqueado");
  const btnAgregar   = document.querySelector(".btn-add");

  if (!requiereAC) {
    // No requiere AC — todo habilitado
    boxAC.classList.add("hidden");
    bloqueado.classList.add("hidden");
    if (btnAgregar) btnAgregar.style.display = "block";
    return;
  }

  // Mostrar bloque AC
  boxAC.classList.remove("hidden");

  // Llenar datos del AC radicado
  document.getElementById("seg-ac-herramienta").textContent  = plan.herramienta_analisis || "—";
  document.getElementById("seg-ac-causa").textContent        = plan.causa_raiz || "—";
  document.getElementById("seg-ac-controlable").textContent  = plan.causa_controlable === true ? "Sí" : plan.causa_controlable === false ? "No" : "—";

  // Consultar si ya tiene archivo subido
  const infoAC = await consultarAC(planId);

  if (infoAC.tiene_ac) {
    renderACsubidoSeg(infoAC);
    desbloquearAccionesSeg();
  } else {
    bloquearAccionesSeg();
  }
}

function bloquearAccionesSeg() {
  document.getElementById("seg-acciones-bloqueado").classList.remove("hidden");
  const btnAgregar = document.querySelector(".btn-add");
  if (btnAgregar) btnAgregar.style.display = "none";
}

function desbloquearAccionesSeg() {
  document.getElementById("seg-acciones-bloqueado").classList.add("hidden");
  const btnAgregar = document.querySelector(".btn-add");
  if (btnAgregar) btnAgregar.style.display = "block";
  document.getElementById("seg-ac-badge").textContent  = "AC cargado";
  document.getElementById("seg-ac-badge").className    = "badge b-cerrado";
}

function toggleSeccionAC() {
  const cuerpo = document.getElementById("seg-ac-cuerpo");
  const btn    = document.getElementById("seg-ac-toggle");
  const oculto = cuerpo.classList.contains("hidden");
  cuerpo.classList.toggle("hidden", !oculto);
  btn.textContent = oculto ? "Ocultar" : "Ver";
}

async function ejecutarSubidaACseg() {
  const planId = Estado.planSegId;
  if (!planId) { Toast.aviso("Cargue un plan antes de subir el AC."); return; }
  const input = document.getElementById("seg-ac-file");
  const meta  = await subirAC(planId, input);
  if (meta) {
    renderACsubidoSeg(meta);
    desbloquearAccionesSeg();
    Toast.exito("AC subido. Ya puede agregar acciones al plan.");
  }
}

function renderACsubidoSeg(meta) {
  const info = document.getElementById("seg-ac-archivo-info");
  const form = document.getElementById("seg-ac-upload-form");

  const fecha = meta.subido_en
    ? new Date(meta.subido_en).toLocaleDateString("es-CO", {
        day:"2-digit", month:"short", year:"numeric"
      })
    : "—";

  info.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;
                padding:9px 12px;background:var(--teal-bg);border:1px solid var(--teal-dim);
                border-radius:var(--radius-sm);margin-bottom:8px">
      <div>
        <div style="font-size:12px;font-weight:500;color:var(--teal)">${meta.nombre || meta.guardado_como}</div>
        <div style="font-size:11px;color:var(--text-muted);margin-top:2px">Subido el ${fecha}</div>
      </div>
      <button class="btn btn-ghost" style="font-size:11px;padding:4px 10px"
              onclick="descargarAC('${meta.plan_id}')">↓ Descargar</button>
    </div>
    <button class="btn btn-ghost" style="font-size:11px"
            onclick="document.getElementById('seg-ac-archivo-info').classList.add('hidden');
                     document.getElementById('seg-ac-upload-form').classList.remove('hidden')">
      Reemplazar archivo
    </button>
  `;

  info.classList.remove("hidden");
  form.classList.add("hidden");
}

// ── Causas AC ─────────────────────────────────────────────────────────────

const Causas = {
  listar: (planId) =>
    llamarAPI(`/api/v1/planes/${planId}/causas`),

  crear: (planId, datos) =>
    llamarAPI(`/api/v1/planes/${planId}/causas`, "POST", datos),

  actualizar: (planId, causaId, cambios) =>
    llamarAPI(`/api/v1/planes/${planId}/causas/${causaId}`, "PATCH", cambios),

  eliminar: (planId, causaId) =>
    llamarAPI(`/api/v1/planes/${planId}/causas/${causaId}`, "DELETE"),

  acCompleto: (planId) =>
    llamarAPI(`/api/v1/planes/${planId}/causas/ac-completo`),

  subirEvidencia: async (planId, inputFile) => {
    const archivo = inputFile.files[0];
    if (!archivo) { Toast.aviso("Seleccione un archivo."); return null; }
    const ext = archivo.name.split('.').pop().toLowerCase();
    if (!['pdf','xlsx'].includes(ext)) {
      Toast.aviso("Solo PDF o Excel (.xlsx).");
      return null;
    }
    const fd = new FormData();
    fd.append("archivo", archivo);
    const res = await fetch(
      `/api/v1/planes/${planId}/causas/evidencia`,
      { method: "POST", body: fd }
    );
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || "Error subiendo evidencia");
    }
    return await res.json();
  }
};

// Estado local de causas
Estado.causasSeg = [];

async function inicializarCausasSeg(planId) {
  try {
    Estado.causasSeg = await Causas.listar(planId);
  } catch {
    Estado.causasSeg = [];
  }
  renderCausasSeg();
}

function renderCausasSeg() {
  const c = document.getElementById("seg-causas-container");
  if (!c) return;

  if (Estado.causasSeg.length === 0) {
    c.innerHTML = `<div style="font-size:12px;color:var(--text-dim);
                               padding:10px 0;text-align:center">
                     Sin causas registradas. Agregue al menos una para continuar.
                   </div>`;
    return;
  }

  c.innerHTML = Estado.causasSeg.map((ca, idx) => `
    <div style="background:var(--surface);border:1px solid var(--border);
                border-radius:var(--radius-md);padding:10px 12px;margin-bottom:8px">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
        <span style="width:22px;height:22px;border-radius:50%;background:var(--purple-bg);
                     border:1px solid var(--purple-dim);color:var(--purple);
                     display:flex;align-items:center;justify-content:center;
                     font-size:10px;font-weight:600;flex-shrink:0">${ca.consecutivo}</span>
        <span style="font-size:12px;font-weight:500;color:var(--text)">Causa ${ca.consecutivo}</span>
        ${Estado.causasSeg.length > 1
          ? `<button class="btn btn-danger" style="font-size:11px;padding:2px 8px;margin-left:auto"
                     onclick="eliminarCausa(${ca.id})">Eliminar</button>`
          : '<span style="margin-left:auto"></span>'}
      </div>
      <div class="form-grid">
        <div class="field">
          <label>Descripción de la causa <span class="req">*</span></label>
          <textarea id="causa-desc-${ca.id}" rows="2"
                    onblur="guardarCausa(${ca.id})"
                    style="height:56px">${ca.descripcion || ""}</textarea>
        </div>
        <div class="field">
          <label>¿Controlable por el proceso? <span class="req">*</span></label>
          <select id="causa-ctrl-${ca.id}"
                  onchange="guardarCausa(${ca.id})">
            <option value="">-- Seleccione --</option>
            <option value="si" ${ca.controlable === true || ca.controlable === "si" ? "selected" : ""}>Sí</option>
            <option value="no" ${ca.controlable === false || ca.controlable === "no" ? "selected" : ""}>No</option>
          </select>
        </div>
      </div>
    </div>
  `).join('');
}

async function agregarCausa() {
  const planId = Estado.planSegId;
  if (!planId) return;
  try {
    const res = await Causas.crear(planId, { descripcion: "", controlable: null });
    Estado.causasSeg.push(res.causa);
    renderCausasSeg();
  } catch (err) {
    Toast.error(err.message);
  }
}

async function guardarCausa(causaId) {
  const planId = Estado.planSegId;
  const desc = document.getElementById(`causa-desc-${causaId}`)?.value || "";
  const ctrl = document.getElementById(`causa-ctrl-${causaId}`)?.value || null;
  try {
    const res = await Causas.actualizar(planId, causaId, {
      descripcion: desc,
      controlable: ctrl === "si" ? true : ctrl === "no" ? false : null,
    });
    const idx = Estado.causasSeg.findIndex(c => c.id === causaId);
    if (idx >= 0) Estado.causasSeg[idx] = res.causa;
  } catch (err) {
    Toast.error("Error guardando causa: " + err.message);
  }
}

async function eliminarCausa(causaId) {
  const planId = Estado.planSegId;
  try {
    await Causas.eliminar(planId, causaId);
    Estado.causasSeg = Estado.causasSeg.filter(c => c.id !== causaId);
    renderCausasSeg();
  } catch (err) {
    Toast.error(err.message);
  }
}

async function guardarMomento1() {
  const planId = Estado.planSegId;
  if (!planId) return;

  // Guardar todos los campos pendientes
  for (const ca of Estado.causasSeg) {
    await guardarCausa(ca.id);
  }

  // Verificar que haya al menos 1 causa con descripción
  const causasValidas = Estado.causasSeg.filter(c => c.descripcion?.trim());
  if (causasValidas.length === 0) {
    Toast.aviso("Registre al menos una causa raíz antes de continuar.");
    return;
  }

  // Marcar AC como completo y desbloquear acciones
  desbloquearAccionesSeg();
  Toast.exito("Análisis de causas guardado. Ya puede registrar acciones.");

  // Colapsar sección AC y mostrar acciones
  document.getElementById("seg-ac-cuerpo").classList.add("hidden");
  document.getElementById("seg-ac-toggle").textContent = "Ver";
}

// ══════════════════════════════════════════════════════════════════════════
// 5. BÚSQUEDA
// ══════════════════════════════════════════════════════════════════════════

async function cargarBusqueda() {
  await filtrarBus();
}

async function filtrarBus() {
  const filtros = {
    q:         getVal("bq")   || null,
    estado:    getVal("bf-e") || null,
    prioridad: getVal("bf-p") || null,
    fuente:    getVal("bf-f") || null,
  };

  try {
    const planes = await Planes.listar(filtros);
    renderBus(planes);
  } catch (err) {
    Toast.error("Error cargando planes: " + err.message);
  }
}

function renderBus(planes) {
  const lista  = document.getElementById("plan-lista");
  const cnt    = document.getElementById("bus-count");

  cnt.textContent = `Mostrando ${planes.length} plan${planes.length !== 1 ? "es" : ""}`;

  if (!planes.length) {
    lista.innerHTML = '<div style="padding:28px;text-align:center;color:var(--text-muted);font-size:13px">No se encontraron planes con los filtros seleccionados.</div>';
    return;
  }

  const bmap  = { "Radicado":"b-radicado","En ejecución":"b-ejecucion","Cerrado":"b-cerrado","Evaluado":"b-evaluado","Vencido":"b-vencido" };
  const pcol  = { "Alta":"var(--red)","Media":"var(--amber)","Baja":"var(--teal)" };

  lista.innerHTML = "";
  planes.forEach(p => {
    const total  = p.total_acciones || 0;
    const cerr   = p.acciones_cerradas || 0;
    const pct    = total > 0 ? Math.round(cerr / total * 100) : 0;

    const div = document.createElement("div");
    div.className = "plan-row" + (p.id === Estado.planSeleccionadoBus ? " sel" : "");
    div.innerHTML = `
      <div>
        <div style="font-size:13px;font-weight:500;color:var(--text)">${p.id}</div>
        <span class="badge ${bmap[p.estado] || "b-radicado"}" style="margin-top:4px">${p.estado}</span>
      </div>
      <div>
        <div style="font-size:13px;color:var(--text)">${p.proceso}</div>
        <div style="font-size:12px;color:var(--text-muted)">${p.responsable} · ${p.fuente}</div>
        <div style="display:flex;align-items:center;gap:8px;margin-top:4px">
          <div class="progress-track" style="flex:1"><div class="progress-fill" style="width:${pct}%"></div></div>
          <span style="font-size:11px;color:var(--text-muted)">${cerr}/${total} acciones</span>
        </div>
      </div>
      <div style="text-align:right">
        <span style="font-size:12px;font-weight:500;color:${pcol[p.prioridad] || "var(--text)"}">${p.prioridad}</span>
        <div style="font-size:12px;color:var(--text-muted);margin-top:2px">${formatearFecha(p.fecha_radicacion)}</div>
      </div>
    `;
    div.onclick = () => selPlan(p.id);
    lista.appendChild(div);
  });
}

async function selPlan(id) {
  Estado.planSeleccionadoBus = id;
  await filtrarBus();

  try {
    const [plan, acciones] = await Promise.all([
      Planes.obtener(id),
      Acciones.listar(id),
    ]);

    const det = document.getElementById("plan-detalle");
    det.style.display = "block";

    const pct  = plan.total_acciones > 0 ? Math.round(plan.acciones_cerradas / plan.total_acciones * 100) : 0;
    const pcol = { "Alta":"var(--red)","Media":"var(--amber)","Baja":"var(--teal)" };
    const efTexto = {
      "Evaluado": "Plan evaluado satisfactoriamente por el área de Calidad.",
      "Cerrado":  "Pendiente evaluación de efectividad por el área de Calidad.",
    }[plan.estado] || "Aún en proceso de ejecución — evaluación no disponible.";

    det.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
        <div style="font-size:13px;font-weight:500;color:var(--text)">${plan.id} — ${plan.proceso}</div>
        <button class="btn btn-ghost" style="font-size:11px;padding:3px 10px" onclick="cerrarDet()">Cerrar ✕</button>
      </div>
      <div class="tab-bar">
        <button class="tab-btn active" onclick="shTab(this,'dt-hall')">Hallazgo</button>
        <button class="tab-btn" onclick="shTab(this,'dt-acc')">Acciones (${acciones.length})</button>
        <button class="tab-btn" onclick="shTab(this,'dt-efe')">Efectividad</button>
      </div>
      <div class="tab-content active" id="dt-hall">
        <div class="h-desc">${plan.descripcion_hallazgo}</div>
        <div class="h-meta">
          <div class="hm-item"><div class="hm-l">Prioridad</div><div class="hm-v" style="color:${pcol[plan.prioridad] || ""}">${plan.prioridad}</div></div>
          <div class="hm-item"><div class="hm-l">Fuente</div><div class="hm-v">${plan.fuente}</div></div>
          <div class="hm-item"><div class="hm-l">Responsable</div><div class="hm-v">${plan.responsable}</div></div>
          <div class="hm-item"><div class="hm-l">Herramienta</div><div class="hm-v">${plan.herramienta_analisis || "N/A"}</div></div>
          <div class="hm-item"><div class="hm-l">Causa raíz</div><div class="hm-v">${plan.causa_raiz || "N/A"}</div></div>
          <div class="hm-item"><div class="hm-l">Radicación</div><div class="hm-v">${formatearFecha(plan.fecha_radicacion)}</div></div>
        </div>
      </div>
      <div class="tab-content" id="dt-acc">
        <div style="display:flex;align-items:center;gap:10px;padding:8px 0;margin-bottom:8px">
          <div class="progress-track" style="flex:1"><div class="progress-fill" style="width:${pct}%"></div></div>
          <span style="font-size:12px;font-weight:500;color:var(--text)">${pct}%</span>
          <span style="font-size:12px;color:var(--text-muted)">(${plan.acciones_cerradas}/${plan.total_acciones} cerradas)</span>
        </div>
        ${acciones.map((a, i) => `
          <div style="padding:8px 10px;background:var(--surface);border-radius:6px;margin-bottom:6px;font-size:12px">
            <div style="display:flex;justify-content:space-between;margin-bottom:3px">
              <strong>Acción ${i + 1}</strong>
              <span class="badge ${a.estado === "Cerrado" ? "b-cerrado" : "b-ejecucion"}">${a.estado}</span>
            </div>
            <div style="color:var(--text-muted)">${a.descripcion || "Sin descripción"}</div>
            <div style="color:var(--text-dim);margin-top:2px">${a.responsable} · Promesa: ${formatearFecha(a.fecha_promesa)}</div>
          </div>
        `).join("")}
      </div>
      <div class="tab-content" id="dt-efe">
        <div style="font-size:13px;color:var(--text-muted);padding:10px 0">${efTexto}</div>
      </div>
    `;
  } catch (err) {
    Toast.error(err.message);
  }
}

function cerrarDet() {
  Estado.planSeleccionadoBus = null;
  document.getElementById("plan-detalle").style.display = "none";
  filtrarBus();
}

function shTab(el, id) {
  el.closest(".plan-detail").querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  el.classList.add("active");
  el.closest(".plan-detail").querySelectorAll(".tab-content").forEach(c => c.classList.remove("active"));
  const tc = document.getElementById(id);
  if (tc) tc.classList.add("active");
}


// ══════════════════════════════════════════════════════════════════════════
// 6. EFECTIVIDAD
// ══════════════════════════════════════════════════════════════════════════

const METODOS_VERIFICACION = [
  { l: "Revisión de indicadores del proceso",        recomendado: true },
  { l: "Análisis de reincidencia del hallazgo",      recomendado: true },
  { l: "Verificación documental",                    recomendado: true },
  { l: "Datos históricos antes vs. después",         recomendado: true },
  { l: "Auditoría interna posterior al cierre",      recomendado: false },
  { l: "Control estadístico del proceso",            recomendado: false },
  { l: "Observación directa en el proceso",          recomendado: false },
  { l: "Evidencia de cumplimiento del procedimiento",recomendado: false },
  { l: "Prueba piloto / simulación del proceso",     recomendado: false },
  { l: "Validación por el líder del proceso",        recomendado: false },
  { l: "Seguimiento a PQRSF relacionadas",           recomendado: false },
  { l: "Encuesta de satisfacción del cliente",       recomendado: false },
  { l: "Evaluación de riesgo residual",              recomendado: false },
];

function inicializarMetodos() {
  const g = document.getElementById("met-grid");
  if (!g || g.children.length > 0) return;
  g.innerHTML = "";
  METODOS_VERIFICACION.forEach(m => {
    const d = document.createElement("div");
    d.className = "met-item";
    d.innerHTML = `<input type="checkbox" onchange="actualizarConteoMetodos()">
      <span style="flex:1">${m.l}${m.recomendado ? ' <span class="badge b-tag" style="vertical-align:middle">Recomendado</span>' : ""}</span>`;
    const cb = d.querySelector("input");
    d.onclick = (e) => {
      if (e.target.tagName !== "INPUT") { cb.checked = !cb.checked; }
      d.classList.toggle("sel", cb.checked);
      actualizarConteoMetodos();
    };
    g.appendChild(d);
  });
}

function actualizarConteoMetodos() {
  const n = document.querySelectorAll("#met-grid input:checked").length;
  document.getElementById("met-count").textContent = n;
}

function checkRein(v) {
  document.getElementById("rein-warn").classList.toggle("hidden", v !== "si" && v !== "par");
}

function setEfRes(r) {
  Estado.efResultado = r;
  ["ef", "pa", "no"].forEach(k => document.getElementById("rbtn-" + k).classList.toggle("active", k === r));
  const msgs = {
    ef: '<div class="info-box ib-success">El plan se cierra satisfactoriamente. Complete la lección aprendida a continuación.</div>',
    pa: '<div class="info-box ib-warn">Efectividad parcial. Especifique qué parte de la causa raíz persiste y si se requiere un nuevo plan.</div>',
    no: '<div class="info-box ib-danger">Las acciones no fueron efectivas. Se debe generar un nuevo plan con un análisis de causas más profundo.</div>',
  };
  document.getElementById("ef-result-box").innerHTML = msgs[r] || "";
}

async function guardarEfectividad() {
  const metodosSeleccionados = Array.from(
    document.querySelectorAll("#met-grid input:checked")
  ).map((cb, i) => METODOS_VERIFICACION[i]?.l).filter(Boolean);

  if (metodosSeleccionados.length < 2) {
    Toast.aviso("Seleccione al menos 2 métodos de verificación.");
    return;
  }
  if (!Estado.efResultado) {
    Toast.aviso("Seleccione el resultado de la evaluación.");
    return;
  }

  const mapResultado = { ef: "Efectivo", pa: "Parcial", no: "No efectivo" };

  const datos = {
    plan_id:                getVal("ef-plan-id"),
    evaluador:              getVal("ef-evaluador"),
    cargo_evaluador:        getVal("ef-cargo") || null,
    fecha_evaluacion:       getVal("ef-fecha"),
    periodo_evaluado:       getVal("ef-periodo"),
    reincidencia:           getVal("ef-reincidencia"),
    metodos_verificacion:   metodosSeleccionados,
    descripcion_verificacion: getVal("ef-descripcion"),
    resultado_indicador:    getVal("ef-indicador") || null,
    resultado:              mapResultado[Estado.efResultado],
    leccion_aprendida:      getVal("ef-leccion"),
    aplica_otros_procesos:  getVal("ef-aplica") === "Sí — replicar buenas prácticas",
    procesos_donde_aplica:  getVal("ef-procesos") || null,
    observaciones:          getVal("ef-obs") || null,
  };

  try {
    const resultado = await Efectividad.registrar(datos);
    Toast.exito(resultado.mensaje);
  } catch (err) {
    Toast.error(err.message);
  }
}


// ══════════════════════════════════════════════════════════════════════════
// 7. DASHBOARD / MEDICIÓN
// ══════════════════════════════════════════════════════════════════════════

async function cargarMetricas() {
  try {
    const metricas = await Dashboard.metricas();

    // ── KPIs principales ──────────────────────────────────────────────────
    setTexto("kpi-activos",        metricas.total_activos);
    setTexto("kpi-vencidos",       metricas.vencidos);
    setTexto("kpi-efectividad",    metricas.tasa_efectividad + "%");
    setTexto("kpi-dias-promedio",  metricas.dias_promedio_cierre || "—");

    // ── Barras por estado ─────────────────────────────────────────────────
    const estados = metricas.por_estado;
    const totalEstados = Object.values(estados).reduce((a, b) => a + b, 0) || 1;

    Object.entries(estados).forEach(([estado, n]) => {
      const key    = slugify(estado);
      const barra  = document.getElementById(`barra-${key}`);
      const valor  = document.getElementById(`val-${key}`);
      if (barra) barra.style.width = `${Math.round(n / totalEstados * 100)}%`;
      if (valor) valor.textContent = n;
    });

    // ── Barras por prioridad ──────────────────────────────────────────────
    const prioridades = metricas.por_prioridad;
    const totalPrio = Object.values(prioridades).reduce((a, b) => a + b, 0) || 1;

    Object.entries(prioridades).forEach(([prio, n]) => {
      const key   = slugify(prio);
      const barra = document.getElementById(`barra-${key}`);
      const valor = document.getElementById(`val-${key}`);
      if (barra) barra.style.width = `${Math.round(n / totalPrio * 100)}%`;
      if (valor) valor.textContent = n;
    });

    // Indicar que los datos son en vivo
    const infoBox = document.querySelector("#pnl-med .ib-gold");
    if (infoBox) {
      const ahora = new Date();
      infoBox.textContent = `Datos actualizados a las ${String(ahora.getHours()).padStart(2,"0")}:${String(ahora.getMinutes()).padStart(2,"0")} — Backend FastAPI (modo mock).`;
    }

  } catch (err) {
    console.warn("No se pudieron cargar métricas:", err.message);
    const infoBox = document.querySelector("#pnl-med .ib-gold");
    if (infoBox) {
      infoBox.className = "info-box ib-warn";
      infoBox.textContent = "No se pudo conectar al backend. Verifica que el servidor esté corriendo en localhost:8000.";
    }
  }
}

async function cargarMisBrujula() {
  try {
    const planes = await Planes.listar({ estado: "En ejecución" });
    // Panel personal — mostrar mis planes activos
    // (En producción se filtraría por el usuario autenticado)
  } catch (err) {
    console.warn("No se pudo cargar Mi Brújula:", err.message);
  }
}


// ══════════════════════════════════════════════════════════════════════════
// 8. TOPBAR — ALERTAS Y RELOJ
// ══════════════════════════════════════════════════════════════════════════

async function cargarAlertas() {
  try {
    const datos = await Dashboard.alertas();

    // Badge del topbar
    const badge = document.getElementById("alertBadge");
    if (badge) badge.textContent = datos.total || "0";

    // Lista dentro del dropdown
    const lista = document.getElementById("alertas-lista");
    if (!lista) return;

    if (!datos.alertas || datos.alertas.length === 0) {
      lista.innerHTML = '<div style="font-size:12px;color:var(--text-muted);padding:8px 0">Sin alertas activas ✓</div>';
      return;
    }

    const colorUrgencia = {
      vencido: { dot: "var(--red)",   tag: "var(--red-bg)",   tagColor: "var(--red)",   label: "Urgente" },
      urgente: { dot: "var(--amber)", tag: "var(--amber-bg)", tagColor: "var(--amber)", label: "Atención" },
    };

    lista.innerHTML = datos.alertas.map(a => {
      const c = colorUrgencia[a.urgencia] || colorUrgencia.urgente;
      return `
        <div class="alert-list-item">
          <div class="al-dot" style="background:${c.dot}"></div>
          <div style="flex:1">
            <div class="al-title">${a.titulo}</div>
            <div class="al-sub">${a.subtitulo}</div>
          </div>
          <span class="al-tag" style="background:${c.tag};color:${c.tagColor}">${c.label}</span>
        </div>`;
    }).join("");

  } catch (err) {
    // Silencioso si el servidor no responde — badge queda con "—"
    console.warn("Alertas no disponibles:", err.message);
  }
}

function actualizarHora() {
  const now   = new Date();
  const dias   = ["Domingo","Lunes","Martes","Miércoles","Jueves","Viernes","Sábado"];
  const meses  = ["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
  const h = String(now.getHours()).padStart(2, "0");
  const m = String(now.getMinutes()).padStart(2, "0");
  const el = document.getElementById("currentTime");
  if (el) el.textContent = `${dias[now.getDay()]} ${now.getDate()} ${meses[now.getMonth()]} · ${h}:${m}`;
}

function exportarExcel() {
  // Usar <a> con download en vez de window.open — los navegadores no lo bloquean como popup
  const a = document.createElement("a");
  a.href = "http://localhost:8000/api/v1/exportar/excel";
  a.download = "";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  Toast.info("Generando Excel… la descarga iniciará en un momento.");
}

// Aprobación
function toggleApro(v) {
  document.getElementById("ajuste-box").classList.toggle("hidden", v !== "aj");
}


// ══════════════════════════════════════════════════════════════════════════
// 9. UTILIDADES
// ══════════════════════════════════════════════════════════════════════════

/** Obtiene el valor de un elemento por ID, sin lanzar error si no existe. */
function getVal(id) {
  const el = document.getElementById(id);
  return el ? el.value.trim() : "";
}

/** Escribe texto en un elemento por ID. */
function setTexto(id, texto) {
  const el = document.getElementById(id);
  if (el) el.textContent = texto;
}

/** Formatea una fecha ISO "2024-11-20" a "20/11/2024". */
function formatearFecha(fechaStr) {
  if (!fechaStr) return "—";
  const [anio, mes, dia] = fechaStr.split("-");
  return `${dia}/${mes}/${anio}`;
}

/** Convierte "En ejecución" → "en-ejecucion" para usar como ID en el DOM. */
function slugify(str) {
  return str.toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[áàä]/g, "a").replace(/[éèë]/g, "e")
    .replace(/[íìï]/g, "i").replace(/[óòö]/g, "o")
    .replace(/[úùü]/g, "u").replace(/[^a-z0-9-]/g, "");
}


// ══════════════════════════════════════════════════════════════════════════
// INICIALIZACIÓN
// ══════════════════════════════════════════════════════════════════════════

document.addEventListener("DOMContentLoaded", () => {
  actualizarHora();
  setInterval(actualizarHora, 30000);
  cargarAlertas();
  setInterval(cargarAlertas, 60000);  // Refresca alertas cada minuto
  cargarBusqueda();                   // Carga datos reales en la tab de búsqueda
});
