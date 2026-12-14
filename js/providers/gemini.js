// Motor Google Gemini: escucha el audio directamente (no necesita transcripción previa).
// La clave viaja sólo desde tu navegador a generativelanguage.googleapis.com.
import { GoogleGenAI, createPartFromUri, createUserContent } from "../../vendor/genai.min.js";
import { CONFIG } from "../config.js";

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

function errorEsReintentable(err) {
  const s = String(err?.status ?? err?.code ?? "") + " " + String(err?.message ?? err);
  return /\b(429|500|503|504|404)\b|RESOURCE_EXHAUSTED|UNAVAILABLE|overloaded|not found|not supported/i.test(s);
}

export function traducirErrorGemini(err) {
  const s = String(err?.message ?? err);
  if (/API_KEY_SERVICE_BLOCKED|SERVICE_DISABLED/i.test(s))
    return "Tu clave no tiene habilitada la API de Gemini. Creá una clave nueva en aistudio.google.com/app/apikey (\"Create API key in new project\").";
  if (/ACCESS_TOKEN_TYPE_UNSUPPORTED/i.test(s))
    return "Google no aceptó este tipo de clave. Borrala y creá una nueva en aistudio.google.com/app/apikey.";
  if (/API key not valid|API_KEY_INVALID|PERMISSION_DENIED|UNAUTHENTICATED|401|403/i.test(s))
    return "Google rechazó la API key. Revisá que la hayas copiado completa, sin espacios.";
  if (/429|RESOURCE_EXHAUSTED|quota/i.test(s))
    return "Llegaste al límite gratuito de Gemini por ahora. Esperá un rato (o al día siguiente) y probá de nuevo.";
  if (/Failed to fetch|NetworkError/i.test(s))
    return "No se pudo conectar con Google. Revisá tu conexión a internet.";
  return s;
}

async function subirArchivo(ai, archivo, nombre, signal, avisar) {
  const mimeType = archivo.type || (nombre === "contexto" ? "application/pdf" : "audio/mpeg");
  // displayName en ASCII: evita errores con tildes/ñ en el nombre original del archivo.
  let f = await ai.files.upload({ file: archivo, config: { mimeType, displayName: nombre, abortSignal: signal } });
  let intentos = 0;
  while (String(f.state).includes("PROCESSING")) {
    if (signal?.aborted) throw new DOMException("Cancelado", "AbortError");
    if (++intentos > 120) throw new Error("Google tardó demasiado en procesar el archivo. Probá con un audio más corto.");
    avisar?.(intentos);
    await esperar(5000);
    f = await ai.files.get({ name: f.name });
  }
  if (String(f.state).includes("FAILED")) throw new Error("Google no pudo procesar el archivo (" + nombre + "). Probá convertirlo a MP3.");
  return f;
}

/**
 * Lista modelos "flash" disponibles para la clave del usuario.
 * Si falla, devuelve la lista por defecto de config.js.
 */
export async function listarModelosGemini(apiKey) {
  try {
    const ai = new GoogleGenAI({ apiKey });
    const encontrados = [];
    const pager = await ai.models.list({ config: { pageSize: 100 } });
    for await (const m of pager) {
      const id = String(m.name || "").replace(/^models\//, "");
      const low = id.toLowerCase();
      if (!low.includes("flash")) continue;
      if (/(embed|tts|image|live|audio|native|thinking-exp|robotics|computer)/.test(low)) continue;
      const acciones = m.supportedActions || [];
      if (acciones.length && !acciones.includes("generateContent")) continue;
      encontrados.push(id);
    }
    const preferidos = CONFIG.gemini.modelos;
    encontrados.sort((a, b) => {
      const pa = preferidos.indexOf(a), pb = preferidos.indexOf(b);
      if (pa !== -1 || pb !== -1) return (pa === -1 ? 99 : pa) - (pb === -1 ? 99 : pb);
      const prev = (x) => (/preview|exp/.test(x) ? 1 : 0);
      return prev(a) - prev(b) || b.localeCompare(a, undefined, { numeric: true });
    });
    return encontrados.length ? encontrados : [...preferidos];
  } catch {
    return [...CONFIG.gemini.modelos];
  }
}

/**
 * Desgraba con Gemini.
 * @param {object} p
 * @param {string} p.apiKey
 * @param {File} p.audio
 * @param {File|null} p.pdf
 * @param {string} p.instrucciones  prompt completo del modo
 * @param {string} p.modelo  "auto" o un id concreto
 * @param {(pct:number, msg:string)=>void} p.progreso
 * @param {(texto:string)=>void} p.alTexto  recibe el texto acumulado mientras llega
 * @param {AbortSignal} p.signal
 */
export async function desgrabarConGemini({ apiKey, audio, pdf, instrucciones, modelo, progreso, alTexto, signal }) {
  const ai = new GoogleGenAI({ apiKey });
  const subidos = [];
  try {
    const partes = [];
    if (pdf) {
      progreso(8, "Subiendo el PDF de contexto a Google…");
      const f = await subirArchivo(ai, pdf, "contexto", signal);
      subidos.push(f);
      partes.push(createPartFromUri(f.uri, f.mimeType));
    }
    progreso(15, "Subiendo el audio a Google (puede tardar si es pesado)…");
    const fa = await subirArchivo(ai, audio, "audio", signal, (n) =>
      progreso(Math.min(15 + n, 40), `Google está procesando el audio… (${n * 5}s). No cierres la pestaña.`)
    );
    subidos.push(fa);
    partes.push(createPartFromUri(fa.uri, fa.mimeType));
    partes.push(instrucciones);

    const candidatos = modelo && modelo !== "auto" ? [modelo] : await listarModelosGemini(apiKey);
    let ultimoError = null;
    for (const id of candidatos) {
      for (let intento = 0; intento < 2; intento++) {
        if (signal?.aborted) throw new DOMException("Cancelado", "AbortError");
        try {
          progreso(45, `Gemini (${id}) está escuchando y escribiendo…`);
          const stream = await ai.models.generateContentStream({
            model: id,
            contents: createUserContent(partes),
            config: { abortSignal: signal, maxOutputTokens: 65536 },
          });
          let texto = "";
          for await (const chunk of stream) {
            texto += chunk.text ?? "";
            alTexto(texto);
            progreso(Math.min(45 + texto.length / 400, 95), `Escribiendo con ${id}… (${texto.length.toLocaleString("es-AR")} caracteres)`);
          }
          if (!texto.trim()) throw new Error("Gemini devolvió una respuesta vacía.");
          return { texto, modelo: id };
        } catch (err) {
          if (err?.name === "AbortError" || signal?.aborted) throw err;
          ultimoError = err;
          console.warn(`Falló ${id}:`, err);
          if (!errorEsReintentable(err)) throw err;
          if (/503|UNAVAILABLE|overloaded/i.test(String(err?.message))) { await esperar(3000); continue; }
          break; // 404/429 → probar el siguiente modelo
        }
      }
    }
    throw ultimoError ?? new Error("Ningún modelo de Gemini respondió.");
  } finally {
    for (const f of subidos) ai.files.delete({ name: f.name }).catch(() => {});
  }
}
