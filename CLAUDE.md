# Biblioteca Inteligente Digital · CECyT 17 (IPN, León, Gto.)

Biblioteca digital académica con interfaz de recorrido cinematográfico por la escuela real.
Es una BASE modular: nunca se da por terminada; se extiende sin refactorizar.

## Carpetas (nombres exactos, con acentos; comparar con normalize('NFC'))
- `Archivo-De-La-PáginaW/` → ÚNICA carpeta donde se escribe (todo el código).
- `Imágenes/`, `Logos-IPN-CECyT17/`, `Videos-Transiciones/`, `Frames-Transicion-Principal/` → SOLO LECTURA. Nunca modificar, renombrar ni mover.
- Excepción: este `CLAUDE.md` en la raíz.
- Laboratorio de electrónica virtual: desde el 23-nov-2026 está INTEGRADO en `Archivo-De-La-PáginaW/lab/` (copia
  maestra; materia "Electrónica" del Hangar, estado `SUBJECT_MODULE`). Mismas reglas duras; namespace `BID.lab`,
  clases `lab-`, variables `--lab-*`; su propio `lab/README.md`, `lab/DECISIONES.md` y `lab/TODO.md`.
  Su marcado está en `index.html` y el orden de sus scripts en `data/modulos.js` (todo `.js` nuevo del lab va ahí).
  `HTML-Electronica/` queda como versión independiente congelada: no se edita salvo petición expresa.

## Reglas duras
- La página es solo local: sin servidor ni hosting. Debe abrir con doble clic en `index.html` (file://).
- Control de versiones (desde el 27-nov-2026): la raíz es un repositorio git vinculado a
  `https://github.com/BibliotecaID/Biblioteca-Inteligente-Digital` (rama `main`, remoto `origin`, público).
  Commit solo cuando el autor lo pida, mostrando antes qué cambió; push SOLO con su autorización expresa.
  Nunca reescribir historial ni forzar push. Autor de commits: `BibliotecaID <BibliotecaID@users.noreply.github.com>`.
- Scripts clásicos (IIFE + namespace global `BID`). PROHIBIDO: ES modules (`import`/`export`), `fetch()` de JSON, build step, npm, dependencias.
- Datos = archivos `.js` que asignan a `window.BID_DATA`. Rutas relativas (`../Imágenes/…`) con `encodeURI`.
- PROHIBIDO Higgsfield, Monid o cualquier servicio de pago, API externa o generación de imagen/video: el autor entrega todos los assets.
- Única URL externa permitida: Google Fonts (opcional; sin internet cae a system-ui).
- No inventar contenido, cifras, teléfonos ni direcciones. Dato faltante = campo vacío + comentario `// PENDIENTE` + nota en DECISIONES.md.
  La palabra PENDIENTE nunca aparece en la interfaz: lo vacío se oculta o dice "Próximamente".
- Solo escritorio (≥1024 px, Chrome/Edge). Unidades relativas y `100dvh` (no `100vh`).
- Ningún ancestro del stage con `overflow` (rompe sticky). Bloqueo de scroll = clase `is-locked` en `<html>` (`BID.scrollLock`).
- No abrir imágenes ni videos para "verlos"; basta con nombres y tamaños.
- En este equipo NO hay Node, Python ni ffmpeg (a nov-2026): `data/assets.js` se edita a mano y no se puede correr `node --check`.

## Skills
- Diseño activo: `/design-taste-frontend` (estética, jerarquía, tipografía, color), `/impeccable` (pulido, estados, accesibilidad) y `/emil-design-eng` (interacción y movimiento). Cada elemento recibe criterio de UNA sola skill principal; si dos chocan, gana la de su territorio.
- Ninguna skill puede violar las reglas duras de este archivo (sin librerías, sin assets externos, sin ES modules, valores solo en `css/tokens.css`). Lo que una skill recomiende y lo viole se descarta y se anota en DECISIONES.md.
- `/Apple Design`: solo bajo petición expresa. `/Scroll World`: no se usa; el recorrido de frames ya está construido y no se toca.
- `/web-design-guidelines`: UNA sola vez al final de cada entrega, como revisión del código ya escrito.

## Convenciones
- Identificadores y archivos en inglés/camelCase donde no haya nombre ya definido; textos de interfaz y comentarios en español.
- Colores, tipografía, radios y tiempos solo en `css/tokens.css` (negro, blanco, `--guinda` para fondos con texto blanco, `--guinda-claro` sobre negro).
- Estados: `INTRO_COVER → INTRO_BOX → INTRO_REOPEN → SCROLL_TOUR ⇄ HOTSPOTS → TRANSITION_IN → BUILDING_PANEL → TRANSITION_OUT`,
  y `BUILDING_PANEL ⇄ SUBJECT_MODULE` (materia con `modulo`: aplicación a pantalla completa, `js/ui/subject-module.js`).
  Reservados con `enabled:false`: `CORRIDOR_TRANSITION`, `CLASSROOM_PANEL`, `SUBJECT_PAGE`. La UI reacciona a `html[data-state]`.
- Módulo nuevo = archivo en `js/ui/` + `<script>` en `index.html` + hooks con `BID.app.machine.on(...)`. No tocar la lógica existente.
- Flags en `js/core/config.js`. Slots documentados en `data/slots.js`, `README.md` y `TODO.md`.
- X, Esc e Inicio siempre cancelan una transición y regresan a la panorámica derecha (<600 ms).

## Recorrido (desde nov-2026)
- El recorrido principal es la secuencia de 511 frames de `Frames-Transicion-Principal/` (`frame_0001.webp`…), controlada por
  scroll; NO es video. Se declara en `data/transiciones.js` (`secuencias` + transición `recorrido-principal`, tipo `scrub`).
- Motor: `js/core/frame-sequence.js` (`<img>` apilados + `img.decode()`; NO canvas ni `createImageBitmap`: decodifican en el hilo principal).
- Los puntos viven sobre el último frame: `hotspot: { x, y, etiqueta }` en % de ese frame (`data/edificios.js`).
- Los 4 videos de acercamiento (edificio izquierdo/central/derecho y hangar) son transiciones `auto` ya declaradas; aún no existen.

## Cómo agregar…
- **Un video**: copiarlo a `Videos-Transiciones/` con el nombre base de `data/transiciones.js` (`src`) → regenerar
  `data/assets.js` (`node scripts/escanear-assets.js`, o a mano: `"base": "base.ext"`) → si es de ida, `activo: true` en `data/edificios.js`.
  No existe campo "status": un video está listo si aparece en `data/assets.js`; si no, hay fundido entre stills.
- **Una materia**: objeto en `materias: []` del edificio en `data/edificios.js`
  (`{ id, nombre, descripcion, temas: [{ id, nombre, recursos: { videos, lecturas, ejercicios, infografias, pdfs } }] }`).
  Con `modulo: 'id'` abre un módulo de `data/modulos.js` (README → "Agregar un módulo de materia").
- **Una sección de información**: objeto en `secciones` de `data/contenido.js` (`{ id, titulo, texto | items }`; `estilo: 'paso'` = tarjeta numerada).
- **Un ítem de menú**: objeto en `MENU` de `js/core/config.js`.
- **Calibrar puntos**: abrir `index.html?debug=1`, bajar a la escena final, clic sobre el edificio, copiar `{ x, y }` a `hotspot`.

## Al terminar una sesión
Actualizar `README.md`, `DECISIONES.md` y `TODO.md`. Recordar al autor copiar `Archivo-De-La-PáginaW/` antes de la siguiente sesión.
