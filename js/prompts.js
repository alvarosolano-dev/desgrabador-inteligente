// Modos de desgrabación: cada uno es un "rol" + instrucciones para la IA.
// Podés agregar o editar modos acá sin tocar el resto de la app.

export const MODOS = [
  {
    id: "literal",
    icono: "📝",
    nombre: "Literal",
    descripcion: "Transcripción fiel, palabra por palabra",
    prompt: `Actuá como transcriptor literal preciso.
- Escribí palabra por palabra todo lo que se dice en el audio.
- Conservá muletillas y pausas del habla oral.
- Si hay material de contexto, usalo SOLO para verificar la ortografía de nombres propios, siglas y términos técnicos.
- Si se distinguen varias personas hablando, indicá el cambio de hablante (Hablante 1, Hablante 2…).
- Dividí en párrafos lógicos. Sin comentarios adicionales.`,
  },
  {
    id: "academico",
    icono: "🎓",
    nombre: "Académico",
    descripcion: "Informe técnico estructurado",
    prompt: `Actuá como profesor universitario y consultor técnico experto.
- Eliminá muletillas y redundancias del habla oral.
- Usá la terminología exacta del material de contexto (normas, leyes, siglas), si lo hay.
- Organizá con títulos (#, ##, ###), listas y tablas comparativas.
- Estilo formal, tercera persona.`,
  },
  {
    id: "ejecutivo",
    icono: "💼",
    nombre: "Ejecutivo",
    descripcion: "Resumen con puntos clave y tabla",
    prompt: `Actuá como analista corporativo senior.
Estructura: 1) Título y contexto, 2) Tabla resumen con datos clave,
3) Puntos críticos jerarquizados con explicación, 4) Conclusiones y próximos pasos.
Directo y preciso. Sin relleno.`,
  },
  {
    id: "didactico",
    icono: "🧑‍🏫",
    nombre: "Didáctico",
    descripcion: "Preguntas y respuestas para estudiar",
    prompt: `Actuá como tutor académico para preparación de exámenes.
- Cada pregunta como subtítulo (##) con la respuesta detallada debajo.
- Cruzá los datos con el material de contexto, si lo hay.
- Usá tablas y listas cuando la respuesta clasifique datos complejos.
- Al final, agregá un glosario de los términos técnicos mencionados.`,
  },
  {
    id: "financiero",
    icono: "📊",
    nombre: "Financiero",
    descripcion: "Análisis contable y numérico",
    prompt: `Actuá como contador público y analista financiero experto.
- Extraé toda la información numérica y contable del audio.
- Secciones: contexto, indicadores clave (tabla), variaciones, riesgos y oportunidades.
- Si hay material de contexto, usalo como marco normativo contable (NIIF, normas locales, plan de cuentas).
- Lenguaje técnico-financiero sin ambigüedades.`,
  },
  {
    id: "narrativo",
    icono: "✍️",
    nombre: "Narrativo",
    descripcion: "Artículo de divulgación",
    prompt: `Actuá como periodista de divulgación especializada.
- Reescribí el contenido como un artículo publicable, sin rastro del formato oral.
- Conservá las ideas, cifras y argumentos del audio con prosa cuidada.
- Usá subtítulos descriptivos (##) para organizar sin rigidez formal.
- Cerrá con un párrafo de síntesis o reflexión final.`,
  },
];

// Reglas que se agregan a TODOS los modos: el resultado se convierte a Word/PDF
// con un conversor de Markdown simple, así que el formato tiene que ser predecible.
export const REGLAS_FORMATO = `
REGLAS DE FORMATO OBLIGATORIAS (el texto se convierte automáticamente a Word y PDF):
- Escribí en español rioplatense neutro salvo que el audio esté en otro idioma: en ese caso respetá el idioma del audio.
- NUNCA uses LaTeX ($$, \\frac, \\text{}…). Escribí las fórmulas en texto plano.
- NUNCA dibujes cuadros con caracteres de caja (┌ ─ │ └). Usá SOLO tablas Markdown:
  | Columna 1 | Columna 2 |
  |---|---|
  | dato | dato |
- Títulos con "# ", "## " o "### " al inicio de línea. Listas con "- " o "1. ".
- Usá **negrita** sólo para resaltar puntualmente, no para títulos.
- Párrafos cortos y subtítulos frecuentes.
- Devolvé SOLO el documento, sin frases introductorias del tipo "Aquí está…".`;

export function armarInstrucciones(modoId, { hayContexto, esTranscripcion }) {
  const modo = MODOS.find((m) => m.id === modoId) ?? MODOS[0];
  const fuente = esTranscripcion
    ? "Vas a recibir la TRANSCRIPCIÓN AUTOMÁTICA de un audio (puede tener errores de reconocimiento: corregilos usando el sentido y el contexto, sin inventar contenido)."
    : "Vas a recibir un ARCHIVO DE AUDIO.";
  const contexto = hayContexto
    ? "También recibís un documento PDF de contexto (apuntes, normativa, glosario) para usar como referencia."
    : "No hay documento de contexto.";
  return `${fuente}\n${contexto}\n\n${modo.prompt}\n${REGLAS_FORMATO}`;
}
