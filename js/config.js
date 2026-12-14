// ─────────────────────────────────────────────────────────────────────────────
//  CONFIGURACIÓN DEL PROYECTO — editá sólo este archivo para personalizarlo.
// ─────────────────────────────────────────────────────────────────────────────

export const CONFIG = {
  // Crédito del desarrollador (aparece en el pie de página).
  desarrollador: "AS",

  // Donaciones: completá con tus datos. Si dejás "alias" vacío, el botón
  // de donación se oculta automáticamente.
  donacion: {
    textoBoton: "INVITAME UN DONSATUR",
    alias: "raulsolano",       // ← reemplazá por tu alias de Mercado Pago / banco
    titular: "Raul Alvaro Solano",                 // opcional, ej: "A. S." (no hace falta poner tu nombre completo)
    link: "https://alvarosolano-dev.github.io/curriculum_vitae/",                    // opcional, ej: un link de pago de Mercado Pago o cafecito.app
    mensaje: "Si esta herramienta te ahorró horas de desgrabar, podés bancar el proyecto 💜",
  },

  // Modelos por defecto. Si un proveedor saca un modelo nuevo, cambialo acá.
  claude: {
    modelo: "claude-haiku-5-5",
    maxTokens: 64000,
  },
  gemini: {
    // Orden de preferencia. "Automático" prueba estos en orden y salta al
    // siguiente si uno está saturado o no está disponible para tu cuenta.
    modelos: [
      "gemini-flash-latest",
      "gemini-3.8-flash",
      "gemini-3.6-flash",
      "gemini-3.5-flash",
      "gemini-3.5-flash-lite",
    ],
  },

  // Transcripción local (sólo se usa con Claude, que no escucha audio).
  whisper: {
    version: "4.3.2", // @huggingface/transformers
    modelos: {
      rapido: { id: "onnx-community/whisper-base", nombre: "Rápido (~80 MB)" },
      preciso: { id: "onnx-community/whisper-small", nombre: "Más preciso (~250 MB)" },
    },
  },
};
