# 📘 Guía paso a paso: publicar el Desgrabador en GitHub y dejarlo funcionando

Al final de esta guía vas a tener:

- El código publicado en un repositorio de GitHub.
- La app **funcionando online gratis** en una dirección como `https://tu-usuario.github.io/desgrabador-inteligente/`, gracias a **GitHub Pages**.

No hace falta saber programar ni instalar nada. Tiempo estimado: 10–15 minutos.

> ¿Por qué funciona en GitHub Pages? Porque la app es una página web estática: no tiene servidor propio. Cada persona pone su API key y el navegador habla directo con Google o Anthropic. GitHub Pages sólo "sirve" los archivos.

---

## Antes de empezar: poné tu alias

1. Descomprimí `desgrabador-inteligente.zip`.
2. Abrí el archivo `js/config.js` con el Bloc de notas (clic derecho → Abrir con → Bloc de notas).
3. Cambiá esta línea:
   ```js
   alias: "TU.ALIAS.ACA",
   ```
   por tu alias, por ejemplo:
   ```js
   alias: "mi.alias.mp",
   ```
4. *(Opcional)* Si tenés un link de pago (Mercado Pago, cafecito.app, etc.), ponelo en `link: ""`.
5. Guardá el archivo.

> ⚠️ Todo lo que subas al repositorio es **público**. Poné sólo el alias; no hace falta tu nombre completo ni tu CBU.
>
> ⚠️ **Nunca** pongas tu API key en ningún archivo. La app no la necesita: cada usuario pega la suya en la página.

*(Si te olvidás, podés editar `js/config.js` después directamente en GitHub: ver el Paso 5.)*

---

## Paso 1 — Crear tu cuenta de GitHub

1. Entrá a <https://github.com/signup>.
2. Completá email, contraseña y un **nombre de usuario** (va a aparecer en el link de tu app, elegilo con cariño: ej. `as-dev`).
3. Verificá tu email.

---

## Paso 2 — Crear el repositorio

1. Ya logueado, entrá a <https://github.com/new>.
2. Completá:
   - **Repository name:** `desgrabador-inteligente`
   - **Description:** `Desgrabá audios a Word/PDF con tu propia API key de Gemini o Claude — by AS`
   - Marcá **Public** (GitHub Pages gratis requiere repositorio público).
   - **NO** tildes "Add a README", ".gitignore" ni "license" (ya vienen en el zip).
3. Tocá **Create repository**.

---

## Paso 3 — Subir los archivos (sin instalar nada)

1. En la página del repositorio recién creado, tocá el link **"uploading an existing file"** (o **Add file → Upload files**).
2. Abrí la carpeta `desgrabador-inteligente` que descomprimiste, **seleccioná todo su contenido** (Ctrl+A) y **arrastralo** a la página de GitHub.
   - Tienen que quedar en la raíz: `index.html`, `README.md`, `LICENSE`, `.gitignore`, `.nojekyll` y las carpetas `css`, `js`, `vendor`, `assets`.
   - Arrastrá el **contenido** de la carpeta, no la carpeta en sí (si no, todo queda adentro de una subcarpeta y la página no abre).
   - En Mac, los archivos que empiezan con punto están ocultos: en el Finder apretá `Cmd + Shift + .` para verlos. Si `.gitignore` o `.nojekyll` no se suben, no pasa nada grave: la app funciona igual.
3. Esperá que terminen de cargar todos los archivos.
4. Abajo, en **Commit changes**, escribí `Primera versión` y tocá **Commit changes**.

✅ Ya tenés el código en GitHub.

<details>
<summary>Alternativa para quienes usan Git (línea de comandos)</summary>

```bash
cd desgrabador-inteligente
git init
git add .
git commit -m "Primera versión"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/desgrabador-inteligente.git
git push -u origin main
```
</details>

---

## Paso 4 — Activar GitHub Pages (dejarla online)

1. En tu repositorio, entrá a **Settings** (⚙️, arriba a la derecha).
2. En el menú de la izquierda, tocá **Pages**.
3. En **Build and deployment**:
   - **Source:** `Deploy from a branch`
   - **Branch:** `main` y carpeta `/ (root)`
   - Tocá **Save**.
4. Esperá 1–3 minutos y recargá la página de Settings → Pages. Arriba va a aparecer:
   > Your site is live at `https://TU-USUARIO.github.io/desgrabador-inteligente/`
5. ¡Abrilo y probalo! 🎉

**Probalo así:** elegí Gemini, pegá tu API key gratis, subí un audio corto (1–2 minutos), modo *Ejecutivo*, y procesá.

---

## Paso 5 — Cambiar cosas después (alias, textos, etc.)

Sin descargar nada:

1. En tu repositorio, entrá al archivo (por ejemplo `js/config.js`).
2. Tocá el ícono del lápiz ✏️ (**Edit this file**).
3. Hacé el cambio.
4. Tocá **Commit changes…** → **Commit changes**.
5. En 1–2 minutos la página online se actualiza sola. (Si no ves el cambio, recargá con `Ctrl + F5`.)

---

## Paso 6 — Poné el link en el README

1. Abrí `README.md` en GitHub y tocá el lápiz ✏️.
2. Reemplazá `https://TU-USUARIO.github.io/desgrabador-inteligente/` por tu link real.
3. Commit changes.

Extra lindo: en la página principal del repo, a la derecha, tocá el engranaje ⚙️ de **About**, pegá tu link en **Website** y tildá **Use your GitHub Pages website**.

---

## Compartirla

Pasá el link `https://TU-USUARIO.github.io/desgrabador-inteligente/` por WhatsApp, Instagram o donde quieras. Cada persona usa su propia API key, así que **a vos no te cuesta nada** que la use mucha gente.

---

## 🆘 Problemas frecuentes

| Problema | Solución |
|---|---|
| Error **404** al abrir el link | Esperá 2–3 minutos más. Revisá que `index.html` esté en la **raíz** del repo (no adentro de una subcarpeta). |
| La página se ve pero no hace nada | Recargá con `Ctrl + F5`. Probá en Chrome o Edge actualizados. |
| "Google rechazó la API key" | La clave está mal copiada o se borró. Generá otra en AI Studio. |
| "Llegaste al límite gratuito" | La cuota gratis de Gemini se renueva cada día. Mientras tanto, usá Claude. |
| Claude: "no tiene crédito" | Cargá saldo en console.anthropic.com → Billing. |
| Whisper tarda mucho | Usá la calidad "Rápido", o Chrome/Edge en una compu con placa de video. |
| Cambié `config.js` y no se ve | Esperá 1–2 min y recargá con `Ctrl + F5` (el navegador guarda la versión vieja). |
| Quiero un dominio propio (ej. `desgrabador.com.ar`) | Settings → Pages → **Custom domain**. Necesitás comprar el dominio aparte. |

---

## ❌ Qué NO subir nunca al repositorio

- Tu API key (ni de Gemini ni de Claude).
- Audios, informes o trabajos prácticos personales (`.docx`, `.pdf`, `.mp3`…). El `.gitignore` ya los bloquea si usás Git.
- La carpeta `_python/` de la versión vieja (pesa cientos de MB y no hace falta).

---

Desarrollado **by AS** 💜
