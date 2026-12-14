import { CONFIG } from "./config.js";
import { MODOS, armarInstrucciones } from "./prompts.js";
import { markdownAHTML, markdownADocx, descargar, nombreArchivo } from "./exportar.js";

const $ = (id) => document.getElementById(id);
const CLAVE_STORAGE = (motor) => `desgrabador.apikey.${motor}`;

const estado = {
  motor: "gemini",
  modo: "academico",
  texto: "",
  transcripcion: "",
  controlador: null,
};

// ── Motor y API key ───────────────────────────────────────────────────────────
function aplicarMotor(motor) {
  estado.motor = motor;
  const esGemini = motor === "gemini";
  $("label-key").textContent = esGemini ? "API key de Gemini" : "API key de Claude (Anthropic)";
  $("desc-motor").textContent = esGemini
    ? "Gemini escucha el audio directamente. Ideal para empezar."
    : "El audio se transcribe en tu equipo con Whisper y Claude redacta el documento.";
  $("api-key").placeholder = esGemini ? "Pegá tu clave (AQ.… o AIza…)" : "Pegá tu clave (sk-ant-…)";
  $("opciones-gemini").hidden = !esGemini;
  $("opciones-claude").hidden = esGemini;
  $("ayuda-gemini").hidden = !esGemini;
  $("ayuda-claude").hidden = esGemini;
  const guardada = localStorage.getItem(CLAVE_STORAGE(motor));
  $("api-key").value = guardada ?? sessionStorage.getItem(CLAVE_STORAGE(motor)) ?? "";
  $("recordar-key").checked = !!guardada;
  localStorage.setItem("desgrabador.motor", motor);
}

function guardarClave() {
  const k = $("api-key").value.trim();
  const id = CLAVE_STORAGE(estado.motor);
  if (!k) { sessionStorage.removeItem(id); localStorage.removeItem(id); return; }
  sessionStorage.setItem(id, k);
  if ($("recordar-key").checked) localStorage.setItem(id, k);
  else localStorage.removeItem(id);
}

document.querySelectorAll('input[name="motor"]').forEach((r) => r.addEventListener("change", (e) => aplicarMotor(e.target.value)));
$("api-key").addEventListener("change", guardarClave);
$("recordar-key").addEventListener("change", guardarClave);
$("btn-ver-key").addEventListener("click", () => {
  const i = $("api-key");
  i.type = i.type === "password" ? "text" : "password";
});
$("btn-borrar-key").addEventListener("click", () => {
  for (const m of ["gemini", "claude"]) { localStorage.removeItem(CLAVE_STORAGE(m)); sessionStorage.removeItem(CLAVE_STORAGE(m)); }
  $("api-key").value = "";
  $("recordar-key").checked = false;
});

// Lista de modelos de Gemini disponibles para la clave (se carga al pegar la clave)
let modelosCargadosPara = "";
$("api-key").addEventListener("blur", async () => {
  const k = $("api-key").value.trim();
  if (estado.motor !== "gemini" || k.length < 20 || k.startsWith("sk-ant-") || k === modelosCargadosPara) return;
  modelosCargadosPara = k;
  const { listarModelosGemini } = await import("./providers/gemini.js");
  const modelos = await listarModelosGemini(k);
  const sel = $("modelo-gemini");
  const actual = sel.value;
  sel.innerHTML = '<option value="auto">Automático (recomendado)</option>' + modelos.map((m) => `<option>${m}</option>`).join("");
  sel.value = [...sel.options].some((o) => o.value === actual) ? actual : "auto";
});

for (const [id, m] of Object.entries(CONFIG.whisper.modelos)) {
  $("calidad-whisper").insertAdjacentHTML("beforeend", `<option value="${id}">${m.nombre}</option>`);
}

// ── Archivos ──────────────────────────────────────────────────────────────────
function prepararZona(zonaId, inputId, alElegir) {
  const zona = $(zonaId), input = $(inputId);
  input.addEventListener("change", () => alElegir(input.files[0] ?? null));
  zona.addEventListener("dragover", (e) => { e.preventDefault(); zona.classList.add("arrastrando"); });
  zona.addEventListener("dragleave", () => zona.classList.remove("arrastrando"));
  zona.addEventListener("drop", (e) => {
    e.preventDefault();
    zona.classList.remove("arrastrando");
    const f = e.dataTransfer.files[0];
    if (!f) return;
    const dt = new DataTransfer();
    dt.items.add(f);
    input.files = dt.files;
    alElegir(f);
  });
}

const mb = (b) => (b / 1024 / 1024).toFixed(1).replace(".", ",") + " MB";
let urlAudio = null;
prepararZona("zona-audio", "audio", (f) => {
  $("nombre-audio").textContent = f ? `${f.name} · ${mb(f.size)}` : "Tocá o arrastrá el archivo acá";
  $("zona-audio").classList.toggle("con-archivo", !!f);
  if (urlAudio) URL.revokeObjectURL(urlAudio);
  urlAudio = f ? URL.createObjectURL(f) : null;
  $("reproductor").hidden = !f;
  if (f) $("reproductor").src = urlAudio;
});
prepararZona("zona-pdf", "pdf", (f) => {
  $("nombre-pdf").textContent = f ? `${f.name} · ${mb(f.size)}` : "Apuntes, normativa o glosario para que acierte con nombres y términos";
  $("zona-pdf").classList.toggle("con-archivo", !!f);
  $("btn-quitar-pdf").hidden = !f;
});
$("btn-quitar-pdf").addEventListener("click", () => {
  $("pdf").value = "";
  $("pdf").dispatchEvent(new Event("change"));
});

// ── Modos ─────────────────────────────────────────────────────────────────────
$("modos").insertAdjacentHTML("beforeend", MODOS.map(
  (m) => `<label class="modo"><input type="radio" name="modo" value="${m.id}" ${m.id === estado.modo ? "checked" : ""}>
  <span><strong>${m.nombre}</strong><small>${m.descripcion}</small></span></label>`
).join(""));
document.querySelectorAll('input[name="modo"]').forEach((r) => r.addEventListener("change", (e) => (estado.modo = e.target.value)));

// ── Progreso y errores ────────────────────────────────────────────────────────
function progreso(pct, msg) {
  $("progreso").hidden = false;
  $("barra-relleno").style.width = `${Math.max(2, Math.min(100, pct))}%`;
  if (msg) $("estado").textContent = msg;
}
function mostrarError(msg) {
  $("error").textContent = msg;
  $("error").hidden = false;
}

let renderPendiente = false;
function mostrarTexto(texto) {
  estado.texto = texto;
  if (renderPendiente) return;
  renderPendiente = true;
  requestAnimationFrame(() => {
    renderPendiente = false;
    $("vista-previa-wrap").hidden = false;
    $("vista-previa").innerHTML = markdownAHTML(estado.texto);
  });
}

function bloquear(ocupado) {
  $("btn-procesar").disabled = ocupado;
  $("btn-cancelar").hidden = !ocupado;
  document.querySelectorAll("input, select").forEach((el) => (el.disabled = ocupado));
}

// ── Proceso principal ─────────────────────────────────────────────────────────
$("btn-procesar").addEventListener("click", async () => {
  $("error").hidden = true;
  guardarClave();
  const apiKey = $("api-key").value.trim();
  const audio = $("audio").files[0];
  const pdf = $("pdf").files[0] ?? null;

  if (!apiKey) return mostrarError("Pegá tu API key en el paso 1.");
  if (apiKey.length < 20 || /\s/.test(apiKey)) return mostrarError("La API key parece incompleta o tiene espacios. Copiala de nuevo.");
  // Sólo frenamos si claramente pegaron la clave del otro proveedor.
  if (estado.motor === "gemini" && apiKey.startsWith("sk-ant-")) return mostrarError("Esa es una clave de Claude. Elegí \"Claude Haiku\" arriba o pegá tu clave de Gemini.");
  if (estado.motor === "claude" && /^(AIza|AQ\.)/.test(apiKey)) return mostrarError("Esa es una clave de Gemini. Elegí \"Google Gemini\" arriba o pegá tu clave de Claude.");
  if (!audio) return mostrarError("Elegí un archivo de audio en el paso 2.");
  if (pdf && pdf.size > 30 * 1024 * 1024) return mostrarError("El PDF de contexto supera los 30 MB. Usá uno más liviano.");

  estado.controlador = new AbortController();
  const signal = estado.controlador.signal;
  estado.texto = "";
  estado.transcripcion = "";
  $("card-resultado").hidden = true;
  $("det-transcripcion").hidden = true;
  $("vista-previa").innerHTML = "";
  $("vista-previa-wrap").hidden = true;
  bloquear(true);
  progreso(1, "Arrancando…");

  try {
    let resultado;
    if (estado.motor === "gemini") {
      const { desgrabarConGemini } = await import("./providers/gemini.js");
      resultado = await desgrabarConGemini({
        apiKey, audio, pdf,
        instrucciones: armarInstrucciones(estado.modo, { hayContexto: !!pdf, esTranscripcion: false }),
        modelo: $("modelo-gemini").value,
        progreso, alTexto: mostrarTexto, signal,
      });
    } else {
      const { transcribirLocal } = await import("./transcripcion-local.js");
      const transcripcion = await transcribirLocal(audio, {
        calidad: $("calidad-whisper").value,
        progreso,
        alParcial: (t) => mostrarTexto("> Transcripción en curso…\n\n" + t),
        signal,
      });
      if (!transcripcion.trim()) throw new Error("No se reconoció voz en el audio.");
      estado.transcripcion = transcripcion;
      const { redactarConClaude } = await import("./providers/claude.js");
      resultado = await redactarConClaude({
        apiKey, transcripcion, pdf,
        instrucciones: armarInstrucciones(estado.modo, { hayContexto: !!pdf, esTranscripcion: true }),
        progreso, alTexto: mostrarTexto, signal,
      });
    }
    mostrarTexto(resultado.texto);
    progreso(100, "Listo. Ya podés descargar tu documento.");
    $("card-resultado").hidden = false;
    $("info-modelo").textContent = `Generado con ${resultado.modelo}.`;
    if (estado.transcripcion) {
      $("det-transcripcion").hidden = false;
      $("transcripcion-cruda").textContent = estado.transcripcion;
    }
    $("vista-previa-wrap").scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (err) {
    if (err?.name === "AbortError" || signal.aborted) {
      progreso(0, "Cancelado.");
    } else {
      console.error(err);
      let msg = String(err?.message ?? err);
      try {
        if (estado.motor === "gemini") msg = (await import("./providers/gemini.js")).traducirErrorGemini(err);
        else if (err?.status !== undefined || /fetch|Connection/i.test(msg)) msg = (await import("./providers/claude.js")).traducirErrorClaude(err);
      } catch {}
      mostrarError(msg);
      progreso(0, "");
      $("progreso").hidden = true;
    }
  } finally {
    bloquear(false);
    estado.controlador = null;
  }
});

$("btn-cancelar").addEventListener("click", () => estado.controlador?.abort());

// ── Descargas ─────────────────────────────────────────────────────────────────
const nombreModo = () => (MODOS.find((m) => m.id === estado.modo)?.nombre ?? "Informe").normalize("NFD").replace(/[^A-Za-z0-9]/g, "");

$("btn-word").addEventListener("click", async () => {
  const blob = await markdownADocx(estado.texto, { titulo: `Informe ${nombreModo()}` });
  descargar(blob, nombreArchivo(nombreModo(), "docx"));
});
$("btn-md").addEventListener("click", () => {
  descargar(new Blob([estado.texto], { type: "text/markdown;charset=utf-8" }), nombreArchivo(nombreModo(), "md"));
});
$("btn-copiar").addEventListener("click", async () => {
  await navigator.clipboard.writeText(estado.texto);
  const etiqueta = $("btn-copiar").querySelector("span");
  etiqueta.textContent = "Copiado";
  setTimeout(() => (etiqueta.textContent = "Copiar"), 1500);
});
$("btn-pdf").addEventListener("click", () => {
  $("documento-impresion").innerHTML = markdownAHTML(estado.texto);
  const tituloAnterior = document.title;
  document.title = nombreArchivo(nombreModo(), "pdf").replace(/\.pdf$/, "");
  window.print();
  document.title = tituloAnterior;
});

// ── Donación y créditos ───────────────────────────────────────────────────────
function prepararDonacion() {
  const d = CONFIG.donacion;
  const aliasVacio = !d.alias || d.alias === "TU.ALIAS.ACA";
  $("btn-donar").textContent = d.textoBoton;
  const box = $("donacion-box");
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  box.innerHTML = `
    <p>${esc(d.mensaje)}</p>
    ${aliasVacio
      ? `<p class="ayuda-txt">El alias todavía no está configurado (se carga en <code>js/config.js</code>).</p>`
      : `<p class="alias-fila"><span>Alias:</span> <code id="alias-texto">${esc(d.alias)}</code> <button id="btn-copiar-alias" type="button" class="btn-chico">Copiar</button></p>`}
    ${d.titular ? `<p><span>Titular:</span> ${esc(d.titular)}</p>` : ""}
    ${d.link ? `<p><a href="${esc(d.link)}" target="_blank" rel="noopener">Ir al link de pago</a></p>` : ""}
    <p>Gracias por bancar el proyecto.</p>`;
  $("btn-donar").addEventListener("click", () => {
    box.hidden = !box.hidden;
    $("btn-donar").textContent = box.hidden ? d.textoBoton : "Ocultar datos";
    $("btn-donar").setAttribute("aria-expanded", String(!box.hidden));
  });
  box.addEventListener("click", async (e) => {
    if (e.target.id !== "btn-copiar-alias") return;
    await navigator.clipboard.writeText(d.alias);
    e.target.textContent = "¡Copiado!";
    setTimeout(() => (e.target.textContent = "Copiar"), 1500);
  });
}

function prepararCreditos() {
  $("credito").textContent = `by ${CONFIG.desarrollador}`;
  // En GitHub Pages (usuario.github.io/repo) el link apunta al repo automáticamente.
  const m = location.hostname.match(/^([^.]+)\.github\.io$/);
  const repo = location.pathname.split("/").filter(Boolean)[0];
  if (m) $("link-repo").href = `https://github.com/${m[1]}/${repo && !repo.includes(".") ? repo : ""}`;
}

$("formulario").addEventListener("submit", (e) => e.preventDefault());

// ── Inicio ────────────────────────────────────────────────────────────────────
prepararDonacion();
prepararCreditos();
const motorInicial = localStorage.getItem("desgrabador.motor") === "claude" ? "claude" : "gemini";
document.querySelector(`input[name="motor"][value="${motorInicial}"]`).checked = true;
aplicarMotor(motorInicial);
