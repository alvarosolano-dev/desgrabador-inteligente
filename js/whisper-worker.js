// Web Worker: transcribe audio localmente con Whisper (transformers.js).
// Corre en segundo plano para que la página no se congele.
// El modelo se descarga una sola vez y queda guardado en la caché del navegador.

let transcriptor = null;
let modeloCargado = null;

async function cargar(version, modeloId) {
  const { pipeline, env } = await import(`https://cdn.jsdelivr.net/npm/@huggingface/transformers@${version}/dist/transformers.min.js`);
  env.allowLocalModels = false;

  const progress_callback = (p) => {
    if (p.status === "progress" && p.total) {
      self.postMessage({ tipo: "descarga", archivo: p.file, cargado: p.loaded, total: p.total });
    }
  };

  // 1) Intentar con la placa de video (WebGPU): mucho más rápido.
  if (self.navigator?.gpu) {
    try {
      const t = await pipeline("automatic-speech-recognition", modeloId, {
        device: "webgpu",
        dtype: { encoder_model: "fp32", decoder_model_merged: "q4" },
        progress_callback,
      });
      self.postMessage({ tipo: "dispositivo", valor: "WebGPU (placa de video)" });
      return t;
    } catch (e) {
      console.warn("WebGPU no disponible, sigo con CPU:", e);
    }
  }
  // 2) CPU (WebAssembly): funciona en cualquier navegador moderno.
  const t = await pipeline("automatic-speech-recognition", modeloId, { device: "wasm", dtype: "q8", progress_callback });
  self.postMessage({ tipo: "dispositivo", valor: "CPU (WebAssembly)" });
  return t;
}

self.onmessage = async (ev) => {
  const { tipo, audio, version, modeloId, idioma } = ev.data;
  if (tipo !== "transcribir") return;
  try {
    if (!transcriptor || modeloCargado !== modeloId) {
      self.postMessage({ tipo: "estado", msg: "Cargando el modelo de reconocimiento de voz…" });
      transcriptor = await cargar(version, modeloId);
      modeloCargado = modeloId;
    }

    // Procesamos en bloques de 2 minutos para poder informar el avance.
    const SR = 16000;
    const BLOQUE = 120 * SR;
    const total = Math.ceil(audio.length / BLOQUE);
    const partes = [];
    for (let i = 0; i < total; i++) {
      const trozo = audio.subarray(i * BLOQUE, Math.min((i + 1) * BLOQUE, audio.length));
      const salida = await transcriptor(trozo, {
        chunk_length_s: 30,
        stride_length_s: 5,
        language: idioma || "spanish",
        task: "transcribe",
      });
      partes.push(String(salida.text || "").trim());
      self.postMessage({ tipo: "avance", hecho: i + 1, total, parcial: partes.join(" ") });
    }
    self.postMessage({ tipo: "listo", texto: partes.join(" ").replace(/\s+/g, " ").trim() });
  } catch (err) {
    self.postMessage({ tipo: "error", msg: String(err?.message || err) });
  }
};
