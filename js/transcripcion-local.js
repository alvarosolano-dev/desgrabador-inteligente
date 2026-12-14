// Decodifica el audio en el navegador y lo manda al worker de Whisper.
import { CONFIG } from "./config.js";

let worker = null;

async function decodificarAudio(archivo) {
  const buf = await archivo.arrayBuffer();
  // Whisper trabaja a 16 kHz mono; el navegador re-muestrea al decodificar.
  const Ctx = window.AudioContext || window.webkitAudioContext;
  const ctx = new Ctx({ sampleRate: 16000 });
  try {
    const audio = await ctx.decodeAudioData(buf);
    if (audio.numberOfChannels === 1) return new Float32Array(audio.getChannelData(0));
    const n = audio.length, canales = audio.numberOfChannels;
    const mono = new Float32Array(n);
    for (let c = 0; c < canales; c++) {
      const d = audio.getChannelData(c);
      for (let i = 0; i < n; i++) mono[i] += d[i] / canales;
    }
    return mono;
  } catch {
    throw new Error("El navegador no pudo leer este audio. Probá convertirlo a MP3 o WAV.");
  } finally {
    ctx.close?.();
  }
}

/**
 * Transcribe localmente. No envía el audio a ningún servidor.
 * @returns {Promise<string>}
 */
export async function transcribirLocal(archivo, { calidad = "rapido", progreso, alParcial, signal }) {
  progreso(3, "Leyendo el audio en tu navegador…");
  const audio = await decodificarAudio(archivo);
  const minutos = audio.length / 16000 / 60;

  if (!worker) worker = new Worker(new URL("./whisper-worker.js", import.meta.url), { type: "module" });
  const modelo = CONFIG.whisper.modelos[calidad] ?? CONFIG.whisper.modelos.rapido;

  return new Promise((resolve, reject) => {
    const alCancelar = () => {
      worker.terminate();
      worker = null;
      reject(new DOMException("Cancelado", "AbortError"));
    };
    signal?.addEventListener("abort", alCancelar, { once: true });

    let dispositivo = "";
    worker.onmessage = (ev) => {
      const m = ev.data;
      if (m.tipo === "estado") progreso(5, m.msg);
      else if (m.tipo === "dispositivo") dispositivo = m.valor;
      else if (m.tipo === "descarga") {
        const pct = Math.round((m.cargado / m.total) * 100);
        progreso(5 + pct * 0.1, `Descargando modelo de voz (sólo la primera vez): ${pct}%`);
      } else if (m.tipo === "avance") {
        const pct = 15 + (m.hecho / m.total) * 45;
        progreso(pct, `Transcribiendo en tu equipo con ${dispositivo || "Whisper"}: ${m.hecho}/${m.total} bloques (${minutos.toFixed(1)} min de audio)`);
        alParcial?.(m.parcial);
      } else if (m.tipo === "listo") {
        signal?.removeEventListener("abort", alCancelar);
        resolve(m.texto);
      } else if (m.tipo === "error") {
        signal?.removeEventListener("abort", alCancelar);
        reject(new Error("Falló la transcripción local: " + m.msg));
      }
    };
    worker.onerror = (e) => reject(new Error("Falló la transcripción local: " + (e.message || "error del worker")));
    worker.postMessage(
      { tipo: "transcribir", audio, version: CONFIG.whisper.version, modeloId: modelo.id, idioma: "spanish" },
      [audio.buffer]
    );
  });
}
