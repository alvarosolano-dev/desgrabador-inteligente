# Cambios

## v3.0 — versión web (by AS)
- Pasa de app de escritorio (Python + Gradio, ~400 MB con Python embebido, sólo Windows) a **página web estática**: funciona en cualquier compu o celular y se publica gratis en GitHub Pages.
- **Dos motores a elección**, cada uno con la API key del usuario: Google Gemini (gratis) y Claude Haiku (con transcripción local con Whisper, porque Claude no escucha audio).
- La API key no se guarda en el código ni pasa por ningún servidor propio; "Recordar" es opcional.
- El **PDF de contexto pasa a ser opcional**.
- **Vista previa en vivo** mientras la IA escribe, botón **Cancelar** y mensajes de error claros en castellano.
- Exportación a **Word** (índice, títulos, tablas, listas numeradas, número de página, idioma es-AR), **PDF** (imprimir), Markdown y copiar.
- Corrige el conversor de tablas: antes se perdía cualquier fila que contuviera `---`.
- Resiliencia: si un modelo de Gemini está saturado o no disponible, prueba el siguiente automáticamente.
- Datos de donación configurables en `js/config.js` (botón "INVITAME UN DONSATUR").
- Se quitan del paquete los datos personales (nombre, alias) y los documentos de trabajo que venían en el zip.
