// Motor Claude (Anthropic): Claude no escucha audio, así que primero el audio se
// transcribe LOCALMENTE en tu navegador con Whisper (gratis, sin clave), y después
// Claude Haiku ordena, corrige y da formato al texto según el modo elegido.
// La clave viaja sólo desde tu navegador a api.anthropic.com.
import { Anthropic } from "../../vendor/anthropic.min.js";
import { CONFIG } from "../config.js";

export function traducirErrorClaude(err) {
  const status = err?.status;
  const s = String(err?.message ?? err);
  if (status === 401 || /authentication|invalid x-api-key/i.test(s))
    return "Anthropic rechazó la API key. Revisá que la hayas copiado completa (empieza con \"sk-ant-\").";
  if (status === 400 && /credit balance|billing/i.test(s))
    return "Tu cuenta de Anthropic no tiene crédito. Cargá saldo en console.anthropic.com → Billing.";
  if (status === 429) return "Anthropic limitó la cantidad de pedidos por minuto. Esperá un momento y reintentá.";
  if (status === 529 || /overloaded/i.test(s)) return "Los servidores de Anthropic están saturados. Probá de nuevo en unos minutos.";
  if (status === 413 || /too large/i.test(s)) return "El PDF de contexto es demasiado grande (máx. ~30 MB / 600 páginas).";
  if (/Failed to fetch|NetworkError|Connection error/i.test(s)) return "No se pudo conectar con Anthropic. Revisá tu conexión a internet.";
  return s;
}

async function aBase64(file) {
  const buf = new Uint8Array(await file.arrayBuffer());
  let bin = "";
  const paso = 0x8000;
  for (let i = 0; i < buf.length; i += paso) bin += String.fromCharCode.apply(null, buf.subarray(i, i + paso));
  return btoa(bin);
}

/**
 * Da formato a una transcripción con Claude Haiku.
 * @param {object} p
 * @param {string} p.apiKey
 * @param {string} p.transcripcion
 * @param {File|null} p.pdf
 * @param {string} p.instrucciones
 * @param {(pct:number,msg:string)=>void} p.progreso
 * @param {(texto:string)=>void} p.alTexto
 * @param {AbortSignal} p.signal
 */
export async function redactarConClaude({ apiKey, transcripcion, pdf, instrucciones, progreso, alTexto, signal }) {
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true, maxRetries: 3 });

  const contenido = [];
  if (pdf) {
    progreso(62, "Preparando el PDF de contexto…");
    contenido.push({
      type: "document",
      source: { type: "base64", media_type: "application/pdf", data: await aBase64(pdf) },
      title: "Material de contexto",
    });
  }
  contenido.push({
    type: "text",
    text: `<transcripcion_automatica>\n${transcripcion}\n</transcripcion_automatica>\n\nGenerá el documento siguiendo las instrucciones.`,
  });

  progreso(65, `Claude (${CONFIG.claude.modelo}) está redactando…`);
  const stream = client.messages.stream(
    {
      model: CONFIG.claude.modelo,
      max_tokens: CONFIG.claude.maxTokens,
      system: instrucciones,
      // Tarea de redacción: esfuerzo bajo = más rápido y más barato, sin perder calidad.
      output_config: { effort: "low" },
      messages: [{ role: "user", content: contenido }],
    },
    { signal }
  );

  let texto = "";
  stream.on("text", (delta) => {
    texto += delta;
    alTexto(texto);
    progreso(Math.min(65 + texto.length / 300, 97), `Claude está redactando… (${texto.length.toLocaleString("es-AR")} caracteres)`);
  });

  const final = await stream.finalMessage();
  if (final.stop_reason === "refusal") throw new Error("Claude no pudo procesar este contenido.");
  if (final.stop_reason === "max_tokens") texto += "\n\n> Nota: el documento quedó cortado por su largo. Probá con un audio más corto o el modo Ejecutivo.";
  if (!texto.trim()) throw new Error("Claude devolvió una respuesta vacía.");
  return { texto, modelo: CONFIG.claude.modelo };
}
