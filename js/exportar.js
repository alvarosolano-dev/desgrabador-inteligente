// Convierte el Markdown que devuelve la IA en: vista previa HTML, Word (.docx) y PDF (vía imprimir).
import {
  AlignmentType, Document, Footer, HeadingLevel, LevelFormat, Packer, PageNumber, Paragraph,
  ShadingType, Table, TableCell, TableOfContents, TableRow, TextRun, WidthType,
} from "../vendor/docx.min.js";

// ── Parser de Markdown (subconjunto que pedimos en el prompt) ───────────────────
const RE_SEPARADOR_TABLA = /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;

function celdas(linea) {
  let l = linea.trim();
  if (l.startsWith("|")) l = l.slice(1);
  if (l.endsWith("|")) l = l.slice(0, -1);
  return l.split("|").map((c) => c.trim());
}

/** @returns {Array<{tipo:string, nivel?:number, texto?:string, items?:string[], filas?:string[][]}>} */
export function parsearMarkdown(md) {
  const lineas = String(md || "").replace(/\r\n?/g, "\n").replace(/^```(?:markdown|md)?\s*\n|\n```\s*$/g, "").split("\n");
  const bloques = [];
  let parrafo = [];
  const cerrarParrafo = () => {
    if (parrafo.length) bloques.push({ tipo: "p", texto: parrafo.join(" ") });
    parrafo = [];
  };

  for (let i = 0; i < lineas.length; i++) {
    const l = lineas[i].trim();
    if (!l) { cerrarParrafo(); continue; }

    const h = l.match(/^(#{1,6})\s+(.*)$/);
    if (h) { cerrarParrafo(); bloques.push({ tipo: "h", nivel: Math.min(h[1].length, 3), texto: h[2].replace(/\*\*/g, "").trim() }); continue; }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(l)) { cerrarParrafo(); continue; }

    // Tabla: línea con | seguida de una fila separadora |---|
    if (l.includes("|") && i + 1 < lineas.length && RE_SEPARADOR_TABLA.test(lineas[i + 1].trim())) {
      cerrarParrafo();
      const filas = [celdas(l)];
      i += 2;
      while (i < lineas.length && lineas[i].trim().includes("|") && lineas[i].trim()) {
        if (!RE_SEPARADOR_TABLA.test(lineas[i].trim())) filas.push(celdas(lineas[i]));
        i++;
      }
      i--;
      bloques.push({ tipo: "tabla", filas });
      continue;
    }

    const ul = l.match(/^[-*•]\s+(.*)$/);
    const ol = l.match(/^\d+[.)]\s+(.*)$/);
    if (ul || ol) {
      cerrarParrafo();
      const tipo = ul ? "ul" : "ol";
      const ultimo = bloques[bloques.length - 1];
      const texto = (ul || ol)[1];
      if (ultimo && ultimo.tipo === tipo && ultimo.abierto) ultimo.items.push(texto);
      else bloques.push({ tipo, items: [texto], abierto: true });
      continue;
    }

    if (l.startsWith(">")) { cerrarParrafo(); bloques.push({ tipo: "cita", texto: l.replace(/^>\s?/, "") }); continue; }

    // Continuación de un ítem de lista o párrafo normal
    parrafo.push(l);
  }
  cerrarParrafo();
  // Las listas se "cierran" cuando aparece otro bloque en el medio
  for (const b of bloques) delete b.abierto;
  return bloques;
}

/** Divide un texto en tramos con formato: **negrita**, *cursiva*, `código`. */
export function parsearEnLinea(texto) {
  const tramos = [];
  const re = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`)/g;
  let ultimo = 0, m;
  while ((m = re.exec(texto))) {
    if (m.index > ultimo) tramos.push({ texto: texto.slice(ultimo, m.index) });
    const t = m[0];
    if (t.startsWith("**")) tramos.push({ texto: t.slice(2, -2), negrita: true });
    else if (t.startsWith("`")) tramos.push({ texto: t.slice(1, -1), codigo: true });
    else tramos.push({ texto: t.slice(1, -1), cursiva: true });
    ultimo = m.index + t.length;
  }
  if (ultimo < texto.length) tramos.push({ texto: texto.slice(ultimo) });
  return tramos;
}

// ── HTML (vista previa e impresión a PDF) ─────────────────────────────────────
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function enLineaHTML(texto) {
  return parsearEnLinea(texto)
    .map((t) => {
      const e = esc(t.texto);
      if (t.negrita) return `<strong>${e}</strong>`;
      if (t.cursiva) return `<em>${e}</em>`;
      if (t.codigo) return `<code>${e}</code>`;
      return e;
    })
    .join("");
}

export function markdownAHTML(md) {
  return parsearMarkdown(md)
    .map((b) => {
      switch (b.tipo) {
        case "h": return `<h${b.nivel}>${enLineaHTML(b.texto)}</h${b.nivel}>`;
        case "p": return `<p>${enLineaHTML(b.texto)}</p>`;
        case "cita": return `<blockquote>${enLineaHTML(b.texto)}</blockquote>`;
        case "ul": return `<ul>${b.items.map((i) => `<li>${enLineaHTML(i)}</li>`).join("")}</ul>`;
        case "ol": return `<ol>${b.items.map((i) => `<li>${enLineaHTML(i)}</li>`).join("")}</ol>`;
        case "tabla": {
          const [cab, ...resto] = b.filas;
          return `<div class="tabla-wrap"><table><thead><tr>${cab.map((c) => `<th>${enLineaHTML(c)}</th>`).join("")}</tr></thead><tbody>${resto
            .map((f) => `<tr>${f.map((c) => `<td>${enLineaHTML(c)}</td>`).join("")}</tr>`)
            .join("")}</tbody></table></div>`;
        }
        default: return "";
      }
    })
    .join("\n");
}

// ── Word (.docx) ──────────────────────────────────────────────────────────────
const VIOLETA_1 = "2D1F7A", VIOLETA_2 = "5B4FD1", VIOLETA_3 = "7C6AF7", RELLENO_TABLA = "EDE9FE";

function runs(texto, extra = {}) {
  return parsearEnLinea(texto).map(
    (t) => new TextRun({ text: t.texto, bold: t.negrita || extra.bold, italics: t.cursiva || extra.italics, font: t.codigo ? "Consolas" : undefined, color: extra.color })
  );
}

export async function markdownADocx(md, { titulo = "Informe", autor = "Desgrabador Inteligente" } = {}) {
  const bloques = parsearMarkdown(md);
  const hijos = [];
  const cantTitulos = bloques.filter((b) => b.tipo === "h").length;
  let instanciaLista = 0;

  if (cantTitulos >= 3) {
    hijos.push(new Paragraph({ spacing: { after: 200 }, children: [new TextRun({ text: "Índice", bold: true, size: 32, color: VIOLETA_1 })] }));
    hijos.push(new TableOfContents("Índice", { hyperlink: true, headingStyleRange: "1-3" }));
    hijos.push(new Paragraph({ pageBreakBefore: true, children: [] }));
  }

  const nivelHeading = { 1: HeadingLevel.HEADING_1, 2: HeadingLevel.HEADING_2, 3: HeadingLevel.HEADING_3 };
  for (const b of bloques) {
    if (b.tipo === "h") hijos.push(new Paragraph({ heading: nivelHeading[b.nivel], children: runs(b.texto) }));
    else if (b.tipo === "p") hijos.push(new Paragraph({ alignment: AlignmentType.JUSTIFIED, children: runs(b.texto) }));
    else if (b.tipo === "cita") hijos.push(new Paragraph({ indent: { left: 567 }, children: runs(b.texto, { italics: true, color: "4B5563" }) }));
    else if (b.tipo === "ul") for (const it of b.items) hijos.push(new Paragraph({ bullet: { level: 0 }, children: runs(it) }));
    else if (b.tipo === "ol") {
      instanciaLista++;
      for (const it of b.items) hijos.push(new Paragraph({ numbering: { reference: "numerada", level: 0, instance: instanciaLista }, children: runs(it) }));
    } else if (b.tipo === "tabla") {
      const cols = Math.max(...b.filas.map((f) => f.length));
      hijos.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: b.filas.map(
            (fila, ri) =>
              new TableRow({
                tableHeader: ri === 0,
                children: Array.from({ length: cols }, (_, ci) =>
                  new TableCell({
                    shading: ri === 0 ? { type: ShadingType.CLEAR, color: "auto", fill: RELLENO_TABLA } : undefined,
                    children: [new Paragraph({ children: runs(fila[ci] ?? "", ri === 0 ? { bold: true, color: VIOLETA_1 } : {}) })],
                  })
                ),
              })
          ),
        })
      );
      hijos.push(new Paragraph({ children: [] }));
    }
  }

  const doc = new Document({
    creator: autor,
    title: titulo,
    features: { updateFields: cantTitulos >= 3 },
    styles: {
      default: { document: { run: { font: "Calibri", size: 22, language: { value: "es-AR" } }, paragraph: { spacing: { after: 160, line: 276 } } } },
      paragraphStyles: [
        { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { size: 32, bold: true, color: VIOLETA_1 }, paragraph: { spacing: { before: 280, after: 120 } } },
        { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { size: 28, bold: true, color: VIOLETA_2 }, paragraph: { spacing: { before: 240, after: 120 } } },
        { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true, run: { size: 24, bold: true, color: VIOLETA_3 }, paragraph: { spacing: { before: 200, after: 100 } } },
      ],
    },
    numbering: {
      config: [{ reference: "numerada", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.START, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] }],
    },
    sections: [
      {
        properties: { page: { margin: { top: 1418, bottom: 1418, left: 1418, right: 1418 } } },
        footers: {
          default: new Footer({
            children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], size: 18, color: VIOLETA_2 })] })],
          }),
        },
        children: hijos.length ? hijos : [new Paragraph("(sin contenido)")],
      },
    ],
  });
  return Packer.toBlob(doc);
}

// ── Utilidades de descarga ────────────────────────────────────────────────────
export function descargar(blob, nombre) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: nombre });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export function nombreArchivo(modo, ext) {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `Informe_${modo}_${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}.${ext}`;
}
