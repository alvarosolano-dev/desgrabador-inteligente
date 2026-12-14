# vendor/

Librerías de terceros empaquetadas (sin modificar) en un solo archivo ESM cada una,
para que la app funcione en GitHub Pages sin paso de compilación.

| Archivo | Paquete npm | Versión | Licencia |
|---|---|---|---|
| `anthropic.min.js` | `@anthropic-ai/sdk` | 1.20.0 | Apache-2.0 (`LICENSE-anthropic-sdk.txt`) |
| `genai.min.js` | `@google/genai` | 3.9.0 | Apache-2.0 (`LICENSE-google-genai.txt`) |
| `docx.min.js` | `docx` | 9.16.2 | MIT (`LICENSE-docx.txt`) |

La transcripción local (Whisper) usa `@huggingface/transformers` 4.3.2 (Apache-2.0),
que se descarga desde jsDelivr sólo cuando elegís Claude como motor.

Para regenerarlas: ver la sección "Actualizar librerías" del README principal.
