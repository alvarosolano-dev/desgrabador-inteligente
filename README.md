# 🎙️ Desgrabador Inteligente — by AS

Convertí clases, reuniones, entrevistas y audios de WhatsApp en **informes Word o PDF** prolijos, usando **tu propia API key** de Google Gemini (gratis) o de Claude Haiku (Anthropic).

Es una página web estática: **no hay servidor ni base de datos**. Todo corre en tu navegador y tu clave va directo de tu compu a Google o Anthropic. Nadie más la ve.

👉 **Usala online:** `https://TU-USUARIO.github.io/desgrabador-inteligente/` *(reemplazá por tu link cuando la publiques; ver [GUIA_PUBLICAR_EN_GITHUB.md](GUIA_PUBLICAR_EN_GITHUB.md))*

---

## ✨ Qué hace

| | |
|---|---|
| 🎧 **Audio** | MP3, WAV, M4A, OGG, OPUS (WhatsApp), FLAC, MP4 |
| 📄 **PDF de contexto** *(opcional)* | Apuntes, normativa o glosario para que escriba bien nombres, siglas y términos técnicos |
| 🧠 **6 estilos** | Literal · Académico · Ejecutivo · Didáctico · Financiero · Narrativo |
| 📥 **Salida** | Word (.docx) con índice, títulos, tablas y número de página · PDF · Markdown · copiar texto |
| 🔑 **Tu clave, tu cuenta** | Gemini (plan gratis) o Claude Haiku (pago por uso, muy barato) |

### ¿Gemini o Claude?

| | **Google Gemini** | **Claude Haiku** |
|---|---|---|
| Costo | Gratis (con límite diario) | Pago por uso: centavos de dólar por informe |
| Cómo procesa el audio | Lo escucha directamente en la nube de Google | Se transcribe **en tu equipo** con Whisper y Claude redacta el informe |
| Velocidad | Rápido | Depende de tu compu (con placa de video moderna es rápido) |
| Privacidad | El audio se sube a Google. En el plan gratis Google puede usar los datos para mejorar sus productos | El audio **no sale de tu compu**; a Anthropic sólo le llega el texto |
| Ideal para | Empezar sin gastar nada | Audios privados o cuando se te acabó la cuota de Gemini |

---

## 🚀 Guía de uso (para cualquier persona)

1. **Abrí la página** (el link de arriba).
2. **Elegí el motor**: Gemini o Claude.
3. **Pegá tu API key** (abajo te explico cómo sacarla). Si querés que se acuerde, tildá *"Recordar la clave en este navegador"*.
4. **Subí el audio** (tocá el recuadro o arrastrá el archivo).
5. *(Opcional)* **Subí un PDF** con material de la materia o del tema.
6. **Elegí el estilo** del informe.
7. Tocá **🚀 Procesar e iniciar desgrabación** y esperá. Vas a ver el texto aparecer en la vista previa.
8. Descargá en **Word** o **PDF** (en PDF se abre el diálogo de impresión: elegí *"Guardar como PDF"*).

> 💡 En Word, si el documento tiene índice, Word te va a preguntar si querés actualizar los campos: decile que **Sí** y aparecen los números de página.

### 🔑 Cómo sacar tu API key de Gemini (gratis)

1. Entrá a <https://aistudio.google.com/app/apikey> con tu cuenta de Google.
2. Tocá **Create API key** → **Create API key in new project**.
3. Copiá la clave (empieza con `AQ.…` o, en cuentas viejas, `AIza…`) y pegala en la página.

### 🔑 Cómo sacar tu API key de Claude

1. Entrá a <https://console.anthropic.com/> y creá tu cuenta.
2. En **Billing** cargá un saldo mínimo. Tip: poné un límite de gasto mensual.
3. En **API Keys** → **Create Key**, copiala (empieza con `sk-ant-…`). Se muestra una sola vez.

---

## 🔒 Seguridad y privacidad

- **No hay claves en el código.** Cada persona usa la suya.
- La clave se guarda sólo en tu navegador: por defecto en la pestaña actual (se borra al cerrarla); si tildás *Recordar*, en el `localStorage` de ese navegador. Botón **Borrar clave guardada** para eliminarla.
- La página tiene una *Content Security Policy* que sólo permite conectarse a Google, Anthropic, jsDelivr y Hugging Face (de donde se descarga el modelo de voz).
- **No uses la página en una compu compartida con "Recordar" tildado.**
- Si sospechás que tu clave se filtró, borrala desde AI Studio o la consola de Anthropic y creá otra.

---

## 🛠️ Para desarrolladores

### Estructura

```
index.html                  Interfaz
css/estilos.css             Estilos (modo claro/oscuro, impresión a PDF)
js/config.js                ⚙️  Alias de donación, crédito y modelos (lo único que hace falta editar)
js/prompts.js               Los 6 modos/estilos y las reglas de formato
js/app.js                   Lógica de la interfaz
js/providers/gemini.js      Motor Gemini (sube el audio con la Files API y genera en streaming)
js/providers/claude.js      Motor Claude Haiku (redacta a partir de la transcripción)
js/transcripcion-local.js   Decodifica el audio y lo manda al worker
js/whisper-worker.js        Whisper en el navegador (transformers.js, WebGPU o CPU)
js/exportar.js              Markdown → vista previa HTML, Word (.docx) y PDF
vendor/                     SDKs de Anthropic y Google y la librería docx, empaquetados
```

### Personalizar

Editá **`js/config.js`**:

```js
donacion: {
  textoBoton: "INVITAME UN DONSATUR",
  alias: "TU.ALIAS.ACA",   // ← tu alias
  link: "",                // opcional: link de pago
},
```

Para cambiar o agregar estilos de informe, editá `js/prompts.js`.

### Probar en tu compu

Como usa módulos de JavaScript, no funciona abriendo el archivo con doble clic: necesitás un servidor local. Cualquiera de estos sirve, desde la carpeta del proyecto:

```bash
python -m http.server 8000
# o
npx serve .
```

y abrí <http://localhost:8000>.

### Actualizar librerías (opcional)

```bash
npm i @anthropic-ai/sdk @google/genai docx esbuild
echo 'export { default as Anthropic } from "@anthropic-ai/sdk";' > a.js
echo 'export { GoogleGenAI, createPartFromUri, createUserContent } from "@google/genai";' > g.js
echo 'export * from "docx";' > d.js
npx esbuild a.js --bundle --format=esm --platform=browser --minify --legal-comments=eof --outfile=vendor/anthropic.min.js
npx esbuild g.js --bundle --format=esm --platform=browser --minify --legal-comments=eof --outfile=vendor/genai.min.js
npx esbuild d.js --bundle --format=esm --platform=browser --minify --legal-comments=eof --outfile=vendor/docx.min.js
```

---

## ⚠️ Límites conocidos

- **Gemini gratis** tiene cuota diaria. Si aparece "llegaste al límite", esperá o usá Claude.
- **Audios muy largos** (más de ~2 horas) pueden superar el largo máximo de respuesta. Partilos o usá el modo Ejecutivo.
- **Whisper local** necesita un navegador moderno (Chrome, Edge, Firefox o Safari actualizados). La primera vez descarga el modelo (80–250 MB) y queda guardado.
- La exactitud depende de la calidad del audio. Revisá siempre el resultado antes de entregarlo.

---

## 💜 Apoyá el proyecto

Si te sirvió, tocá **"INVITAME UN DONSATUR"** en la página. ¡Gracias!

## 📜 Licencia

[MIT](LICENSE) © 2026 AS. Las librerías de `vendor/` mantienen sus licencias (ver `vendor/README.md`).

---

<p align="center">Desarrollado <strong>by AS</strong></p>
