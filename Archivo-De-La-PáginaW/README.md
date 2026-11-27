# Biblioteca Inteligente Digital · CECyT 17

Base de la página (recorrido cinematográfico + información). **Es una base, no está terminada**: ver `TODO.md`.

## Abrir
Doble clic en `index.html` (Chrome o Edge, ventana ≥ 1024 px). No necesita servidor, internet ni instalación.
Sin internet solo cambia la tipografía (Manrope; sin ella se usa la del sistema).

## Antes de cada sesión nueva
Copia la carpeta `Archivo-De-La-PáginaW` completa (respaldo con fecha; incluye el laboratorio en `lab/`). No hay git.
Respaldo completo previo a la fusión con el laboratorio: `..\..\Pagina Web LD - Respaldo 2026-11-23\` (toda la carpeta del proyecto).

## Carpetas
- `Archivo-De-La-PáginaW/` → todo el código (única carpeta que se edita).
- Assets **dentro** de esta carpeta desde el 27-nov-2026 (copias de las originales, solo lo que la página usa),
  para poder subir `Archivo-De-La-PáginaW/` sola a internet: ninguna ruta sale de ella.
  - `img/` ← `../Imágenes/` · `logos/` ← `../Logos-IPN-CECyT17/` · `videos/` ← `../Videos-Transiciones/`
    · `frames/` ← `../Frames-Transicion-Principal/`
  - Las carpetas originales de la raíz siguen ahí, **solo lectura** (son la fuente; no las usa la página).
  - Un asset nuevo se copia a la subcarpeta interna (`img/`, `logos/`, `videos/` o `frames/`), no a la original.

```
index.html
css/      tokens (TODOS los valores) · base · header · intro · stage · hotspots · tour · panels · info
          · subject-module (módulo de materia a pantalla completa)
js/core/  config (flags, menú) · state-machine · transition-manager · frame-sequence · hotspot-projector
js/ui/    header · intro · stage · hotspots · building-panel · info · menu-indicator · tour-rail · building-dock
          · building-cards · reveal · subject-module
js/main.js   conecta todo
data/     assets (generado) · transiciones (secuencias, vistas, transiciones) · edificios · contenido · slots
          · modulos (qué carga cada módulo de materia)
lab/      laboratorio de electrónica virtual (copia maestra desde el 23-nov-2026; ver lab/README.md)
materias/ guías interactivas de matemáticas (un HTML independiente por materia) · visor-guia.js
          · escape-rooms/ (escape rooms del autor, sin modificar; se entra desde la guía de su materia)
scripts/  escanear-assets.js
```

## Sistema de diseño (`css/tokens.css`)
Todo valor de color, tipografía, espacio, radio, sombra, icono, duración y curva vive en `css/tokens.css`;
el resto del CSS solo usa esas variables. Para cambiar el aspecto, cambia un token, no una regla suelta.
- **Color**: negro, blanco, `--guinda` (fondos con texto blanco: el ítem activo del menú y el círculo del
  botón principal) y `--guinda-claro` (texto sobre negro). Lo "Próximamente" es neutro: el guinda se reserva
  para acciones y estado activo.
- **Tipografía**: una familia (Manrope), mayúscula inicial en todo; títulos en peso 500 con tracking cerrado,
  texto en 400; el rótulo "CECyT 17" es lo único en 600. Nada mide menos de 13 px (`--t-label`).
- **Espacio**: escala de 4 px (`--s-1` = 4 px … `--s-10` = 128 px).
- **Iconos**: flechas, X y libro son SVG en línea dentro de los tokens (`--ico-*`), usados como máscara:
  toman el color del texto y no hay archivos de iconos.
- **Movimiento**: tres curvas (`--ease-out`, `--ease-in-out`, `--ease-drawer`) y duraciones por tipo de pieza
  (`--dur-press`, `--dur-hover`, `--dur-pop`, `--dur-ui`, `--dur-panel`, `--dur-entrada`…); la salida siempre
  es más corta que la entrada. Solo se animan `transform` y `opacity` (excepción: el recorte de las tiras de la intro).
  Con "reducir movimiento" del sistema cada pieza solo funde (no hay un apagado global).

## El recorrido: secuencia de frames controlada por scroll
El recorrido principal **no es un video**: son los 511 frames de `frames/` (copia de `../Frames-Transicion-Principal/`)
(`frame_0001.webp` … `frame_0511.webp`, 1920×1080). El scroll decide qué frame se ve: bajar avanza, subir
retrocede y al soltar queda el frame exacto de esa posición. En el último frame aparecen los puntos.

- La secuencia se declara en `data/transiciones.js` → `secuencias` (carpeta, prefijo, dígitos, extensión, total).
  Para cambiarla: reemplaza los archivos y ajusta `total` (y `ancho`/`alto`).
- El tramo de scroll que ocupa es `tramo: [0, 0.88]` de la transición `recorrido-principal`; el resto (0.88 → 1)
  es la zona de pausa con el último frame fijo y los puntos.
- `SCROLL_LENGTH_VH` (`js/core/config.js`) es cuánto scroll dura el recorrido: más alto = avance más fino por
  cada giro de la rueda.
- El motor (`js/core/frame-sequence.js`) lee los frames en segundo plano, decodifica fuera del hilo principal y,
  en cada pausa, deja listos los frames que siguen (`FRAME_WARM_AHEAD` / `FRAME_WARM_BEHIND`). Si el equipo no
  alcanza a decodificar al ritmo del scroll, se salta frames intermedios con una mezcla corta (`FRAME_BLEND_MS`).
- Si la carpeta de frames no existe, el recorrido funde entre las fotos fijas (`still`) de las vistas; nunca da error.
- Con `?debug=1` se ve el frame actual (`frame: 123 / 511`), cuántos están leídos y cuántos listos.

**Si se siente entrecortado en un equipo lento**: lo que más ayuda es exportar los frames más chicos
(por ejemplo 1280×720; cada frame se decodifica en menos de la mitad del tiempo) y, después, subir `SCROLL_LENGTH_VH`.

## Videos de acercamiento (integrados el 22-nov-2026)
Al elegir un punto de la escena final se reproduce su video de acercamiento (video normal, sin scroll, sin
controles, `muted` + `playsinline`); al terminar queda fija la foto frontal del edificio y se abre su panel.
Mientras corre el video los puntos se ocultan y el scroll queda bloqueado; X, Esc e Inicio lo cancelan.
Los 4 se precargan (`preload="auto"`) al llegar a la escena final (`js/ui/video-preload.js`).

| Punto | Edificio | Archivo real del video | Imagen final |
|---|---|---|---|
| Edificio izquierdo · 1.º y 2.º semestre | `edificio-1` | `video-transicion-panoramica-derecha-a-edificio-1.mp4` | `foto-frontal-edificio-1.jpg` |
| Edificio central · 3.º y 4.º semestre | `edificio-2` | `video-transicion-panoramica-derecha-a-edificio-2.mp4` | `foto-frontal-edificio-2.jpg` |
| Edificio derecho · 5.º y 6.º semestre | `edificio-3` | `video-transicion-panoramica-derecha-a-edificio-3.mp4` | `foto-frontal-edificio-3.jpg` |
| Hangar | `hangar` | `video-transicion-panoramica-derecha-a-hangar.mp4` | `foto-frontal-hangar-1.png` |

Viven en `videos/`. Los originales de los edificios 2 y 3 en `../Videos-Transiciones/` traen un acento grave
(`` ` ``) antes de `.mp4`; sus copias en `videos/` se guardaron sin él (más seguro en un servidor web).
Continuidad: primer fotograma del video = último frame del recorrido (`frame_0511`); último fotograma = foto frontal.
Al terminar, la foto se pone debajo del video y el video se desvanece en `CROSSFADE_MS` (150 ms).
**Velocidad**: `VIDEO_PLAYBACK_RATE` en `js/core/config.js` (hoy 1.5 → los videos de 10 s duran ~6,7 s; 1 = normal).
Para un solo video, `velocidad: 1.2` (por ejemplo) en su transición de `data/transiciones.js`.
**Panel lateral**: entra `PANEL_BEFORE_VIDEO_END_MS` antes de que acabe el video (hoy 2500 ms: con 1.5× el panel entra hacia los 4,2 s de ~6,7 s; 0 = al terminar),
en `js/core/config.js`. El video sigue debajo del panel hasta su último fotograma.
Los de regreso con X (`video-transicion-edificio-N-a-panoramica-derecha`) son opcionales: sin ellos hay un fundido rápido.

## Agregar un video o un asset
1. Copia el archivo a su carpeta interna (`img/`, `logos/` o `videos/`) con el **nombre base exacto** (lista en `data/transiciones.js`, campo `src`).
2. Regenera `data/assets.js`: `node scripts/escanear-assets.js` (desde `Archivo-De-La-PáginaW`).
   **Sin Node** (hoy no está instalado en este equipo): abre `data/assets.js` y agrega una línea en el grupo
   que toque, `"nombre-base": "nombre-base.ext",` — clave sin extensión, valor con el nombre real.
3. Si es un video de **acercamiento** a un punto, pon `activo: true` en ese edificio en `data/edificios.js`.

Un video está "listo" solo si aparece en `data/assets.js`. Si falta, la transición usa un fundido entre imágenes; nunca da error.
Continuidad: primer fotograma del video = imagen de origen, último = imagen de destino.

## Agregar una materia
En `data/edificios.js`, dentro de `materias: []` del edificio:
```js
{ id: 'id-unico', nombre: 'Nombre', descripcion: '', semestre: 1, temas: [
  { id: 'tema-1', nombre: 'Tema', recursos: { videos: [], lecturas: [], ejercicios: [], infografias: [], pdfs: [] } }
] }
```
La tarjeta aparece en el panel sin tocar código. Los edificios 1–3 tienen `semestresPanel` (`[1, 2]`, `[3, 4]`,
`[5, 6]`) y el Hangar `[5]` (desde 25-nov-2026): bajo "Materias" se ve una sección por semestre ("1.er semestre", "2.º semestre"…) y cada materia va a la
de su `semestre`; una sección sin materias dice "Próximamente". Varias materias del mismo semestre se apilan como
franjas horizontales a todo el ancho del panel. Sin `semestresPanel` hay una sola lista, y si está vacía
se ve el mensaje "se agregarán próximamente". Una materia con `semestre` que no está en `semestresPanel` (o sin él)
aparece en una lista debajo de las secciones.
Con `modulo: 'id'` (de `data/modulos.js`) la tarjeta abre ese módulo a pantalla completa (ver abajo).

## Laboratorio de electrónica (materia "Electrónica" del Hangar) · integrado el 23-nov-2026
Flujo: punto del Hangar → su video → panel lateral → tarjeta **Electrónica** → el laboratorio ocupa toda la
ventana (estado `SUBJECT_MODULE`) → botón **Volver** (arriba a la izquierda) → regresa al panel del Hangar.
De ahí, X o Esc regresan a la panorámica como siempre.

- **Dónde vive**: el código en `lab/` (copia maestra; `../HTML-Electronica/` queda como versión independiente
  congelada al 23-nov-2026). Su marcado está en `index.html`, en el bloque `<section class="modulo"
  id="modulo-laboratorio-electronica">`. Sus dos CSS van en `<head>`.
- **Carga diferida**: sus ~50 scripts NO se cargan al abrir la página. Se cargan, en orden, la primera vez que se
  abre la materia (lista en `data/modulos.js`); se ve "Cargando…" un momento. Después, abrirlo es inmediato y el
  circuito sigue como se dejó (también se guarda solo en el navegador).
- **Al volver** se detiene la simulación (y su sonido). Mientras está abierto, el resto de la página queda inerte.
- **Esc no lo cierra**: dentro del laboratorio Esc cancela cables y cierra menús. Se sale con "Volver".
- **Sin choques**: todo lo del laboratorio usa `BID.lab`, clases `lab-*`, variables `--lab-*` e ids `lab-*`.
  `css/subject-module.css` le devuelve márgenes y viñetas que `base.css` quita (solo dentro de `.lab`).
  Sus atajos de teclado (Supr, R, Ctrl+Z…) no hacen nada mientras está cerrado.
- **Cambiar el laboratorio**: se edita en `lab/` con las reglas de `lab/README.md`. Si se agrega un archivo
  `.js`, va también en la lista de `data/modulos.js` (en el mismo orden que en el README del lab).
  Si se cambia su marcado, se cambia en `index.html`.
- **Pruebas del intérprete de Arduino**: doble clic en `lab/pruebas/arduino.html` (88 de 88 al 23-nov-2026).

## Materiales Aeronáuticos (Hangar, 5.º semestre) · 25-nov-2026
Flujo: punto del Hangar → panel ("5.º semestre": Electrónica y Materiales Aeronáuticos) → la tarjeta de Materiales
Aeronáuticos se despliega → tema 1 **Ensayo de tensión** → guía a pantalla completa en un iframe (igual que las guías
de matemáticas) → **Volver a las materias**.

- **Archivo**: `materias/materiales-aeronauticos/ensayo-de-tension.html` (del autor: `ensayo_de_tension.html`).
  Contenido sin cambios (textos, datos, preguntas, opciones, explicaciones y puntaje al primer intento); solo cambió
  la presentación a la de las guías de LD. Abre sola con doble clic.
- **Alta**: módulo `materiales-ensayo-tension` en `data/modulos.js`, bloque `#modulo-materiales-ensayo-tension` en
  `index.html` y tema `ma-ensayo-tension` en `data/edificios.js`. Otro tema = su HTML en la misma carpeta + lo mismo.
- **Piezas 3D** (visor listo desde el 25-nov-2026; todavía sin piezas del autor):
  1. En Fusion: clic derecho en el cuerpo → *Guardar como malla* → formato **STL (binario)**, unidades **mm**.
  2. En PowerShell, desde `Archivo-De-La-PáginaW`:
     `.\scripts\convertir-pieza.ps1 -Entrada "C:\ruta\probeta.stl" -Id p3 -Nombre "Probeta de tracción" -Material "Titanio 6Al-4V" -Color "#8e9196"`
     (crea `materias/materiales-aeronauticos/piezas/p3.js`; también acepta OBJ; `-Escala 10` si salió en cm).
  3. Agregar `p3: 'p3.js'` en `materias/materiales-aeronauticos/piezas/indice.js`.
  Listo: el problema 3 pasa a dos columnas con la pieza fija a la derecha. Sin línea en `indice.js`, no hay visor.
- **Qué hace el visor** (`visor-pieza.js`, WebGL propio): gira solo despacio (no con "reducir movimiento"), se arrastra
  para verla desde cualquier ángulo, flechas e Inicio con el teclado, doble clic = vista inicial. Mientras se resuelve
  cada paso resalta en guinda la **sección transversal (A₀)** o la **longitud inicial (L₀)**, según la tabla `RESALTE`
  al final de la guía. Al terminar el problema la pieza se estira (exagerado; botón "Estirar (exagerado)").
  La zona calibrada se detecta sola: el tramo central donde la sección es mínima.
- Relación con los informes de Fusion del autor: titanio → P3; aluminio 2024‑T3 (tracción) → P1; faltan P2 y P5.

## Guías interactivas de matemáticas (Edificios 2 y 3) · 23-nov-2026
Salen de `guia.html` (el autor la conserva aparte, sin cambios): cada tema se repartió a la materia donde más se usa.
Cada guía tiene teoría, cinco ejemplos resueltos por tema y cuatro minijuegos con solo las preguntas de sus temas.

| Materia | Semestre | Edificio | Archivo | Temas |
|---|---|---|---|---|
| Geometría Analítica | 3.º | 2 | `materias/geometria-analitica.html` | Relaciones trigonométricas · Pitágoras |
| Cálculo Diferencial | 4.º | 2 | `materias/calculo-diferencial.html` | Relaciones trigonométricas · Identidades · Logaritmos |
| Cálculo Integral | 5.º | 3 | `materias/calculo-integral.html` | Pitágoras · Identidades · Logaritmos |

- **Solas**: cada HTML abre con doble clic, sin depender de la página ni de las otras guías (trae su propia copia
  de los colores de `css/tokens.css`; única URL externa: Google Fonts).
- **Dentro de la Biblioteca**: punto del edificio → panel → tarjeta de la materia ("Guía interactiva") → la guía ocupa
  toda la ventana en un `<iframe>` con una barra negra y **Volver a las materias**. Son módulos de materia normales:
  entrada en `data/modulos.js` (con el campo extra `pagina`), bloque `<section class="modulo guia">` en `index.html`
  y `materias/visor-guia.js`, que pone la guía en el iframe la primera vez que se abre.
- **Otra guía**: su HTML en `materias/` + una entrada igual en `data/modulos.js` (`carpeta: 'materias/'`,
  `pagina`, `scripts: ['visor-guia.js']`) + un bloque `.guia` en `index.html` (copiar uno) + la materia con
  `modulo: 'id'` en `data/edificios.js`.
- **Cambiar el texto o los juegos**: se edita el HTML de la guía. Los datos de los juegos están al final, en
  `quizData`, `pairs`, `locks` y `formulaQs`; los contadores ("Parejas: 0 de N") se ajustan solos.

### Cálculo Diferencial por temas · 25-nov-2026
La tarjeta de Cálculo Diferencial ya no abre una guía directa: es un botón que **despliega sus temas** numerados en
el orden en que se aprenden. Cada tema abre su guía en el marco; "Volver a las materias" regresa al panel con la
materia todavía desplegada y el foco en el tema.

| # | Tema | Módulo (`data/modulos.js`) | Archivo |
|---|---|---|---|
| 1 | Bases: trigonometría, identidades y logaritmos | `calculo-diferencial` | `materias/calculo-diferencial.html` (con el escape room) |
| 2 | Grado de las funciones | `calculo-diferencial-grado` | `materias/calculo-diferencial/grado-de-las-funciones.html` |
| 3 | Límites | `calculo-diferencial-limites` | `materias/calculo-diferencial/limites.html` |
| 4 | Derivadas | `calculo-diferencial-derivadas` | `materias/calculo-diferencial/derivadas.html` |
| 5 | Máximos y mínimos | `calculo-diferencial-maximos-minimos` | `materias/calculo-diferencial/maximos-y-minimos.html` |

- **Otra materia con temas**: la materia SIN `modulo` y con `temas: [{ id, nombre, modulo }]` en `data/edificios.js`
  (ids de tema únicos); cada tema es un módulo de guía normal (entrada en `data/modulos.js` + bloque `.guia` en
  `index.html`). El despliegue lo hace `js/ui/building-panel.js`; estilos `.materia--temas` y `.tema` en `css/panels.css`.
- **Otro tema de Cálculo Diferencial**: su HTML en `materias/calculo-diferencial/` + módulo + bloque + un objeto en
  `temas`, en la posición que le toque en el orden de aprendizaje.

### Escape rooms (Edificio 2) · 23-nov-2026
Juegos del autor con tema selvático (verde, madera, papel), copiados **sin ningún cambio** a `materias/escape-rooms/`.
Cada uno abre solo con doble clic.

| Materia | Archivo | Retos | Código |
|---|---|---|---|
| Geometría Analítica (3.º) | `materias/escape-rooms/EscapeRoom_Geometria_Analitica.html` | Distancia y punto medio · Circunferencia · Recta perpendicular | 1 6 3 |
| Cálculo Diferencial (4.º) | `materias/escape-rooms/EscapeRoom_Calculo_Diferencial.html` | Área máxima · Material mínimo · Costo mínimo | 2 5 2 |

- **Acceso**: al final de la guía de la materia, sección **Escape room** (también una píldora verde en el menú de
  secciones). El botón "Entrar al escape room" abre el juego en el mismo marco; arriba sigue la barra de la
  Biblioteca con **Volver a las materias**. Al volver a abrir la materia, aparece otra vez la guía
  (`materias/visor-guia.js` → `cerrar`).
- **Estilo del acceso**: forma de la guía (Manrope, píldoras, bordes de 1 px, sombras suaves) con el verde musgo
  `#4f7a3a` y el papel crema del escape room. Sus valores viven en el `<style>` de cada guía (`--selva*`).
- **Otro escape room**: su HTML en `materias/escape-rooms/` + copiar la sección `#escape` y la píldora `.nav-escape`
  de una guía a la otra guía, cambiando textos y `href`.

## Agregar un módulo de materia (otra aplicación a pantalla completa)
1. Su carpeta dentro de `Archivo-De-La-PáginaW/` (como `lab/`), con todo bajo su propio prefijo.
2. Su bloque en `index.html`: `<section class="modulo" id="modulo-…" role="dialog" aria-modal="true" aria-label="…"
   tabindex="-1" hidden inert>…</section>` y sus CSS en `<head>`. Un elemento con `data-modulo-volver` regresa a
   las materias (si no trae ninguno, se agrega un botón "Volver a las materias").
3. Una entrada en `data/modulos.js` (`etiqueta`, `titulo`, `contenedor`, `carpeta`, `scripts` en orden).
4. Su último script se da de alta: `BID.modulos.registrar('id', { iniciar: fn(contenedor, ctx), abrir: fn, cerrar: fn })`
   (`ctx.carpeta` es su carpeta). Ejemplo: `lab/js/modulo.js`.
5. En la materia de `data/edificios.js`: `modulo: 'id'`.

## Agregar o llenar una sección de información
En `data/contenido.js`, lista `secciones`: agrega `{ id, titulo, texto }` (o `items: [{ subtitulo, texto | lista }]`).
`estilo: 'paso'` la convierte en una columna numerada (01, 02, 03… bajo un filete); las demás se muestran
como filas editoriales (título a la izquierda, texto a la derecha). Una sección con texto vacío no se muestra
(Objetivo, Misión, Visión, Quién hizo la página y Colaboradores ya existen vacías).
`informacion.etiqueta` ("Información") ya no se muestra como antetítulo: el título de la sección habla solo.

## Agregar un ítem al menú
`js/core/config.js` → `MENU`: `{ id, etiqueta, accion: 'seccion', destino: 'id-del-elemento' }`.
La pastilla guinda del ítem activo (`js/ui/menu-indicator.js`) se ajusta sola al nuevo ítem.

## Calibrar los puntos
1. Abre `index.html?debug=1` (agrega `?debug=1` al final de la dirección).
2. Baja hasta la escena final (último frame) y haz clic sobre el edificio: arriba a la derecha (y en la consola, F12)
   aparece `hotspot: { x: …, y: … }`.
3. Copia esos valores a `hotspot` del edificio en `data/edificios.js` y recarga. El texto de la pestaña que
   aparece al pasar el cursor es `hotspot.etiqueta`.

Las coordenadas son % del último frame (0,0 = esquina superior izquierda), así que el punto sigue a su edificio
con cualquier tamaño de ventana. En ventanas más angostas que 16:9 se recortan los lados de la imagen: un punto
con `x` menor a ~15 o mayor a ~85 puede quedar fuera.
`?debug=1` también muestra estado, progreso de scroll y frame actual, y avisa de assets faltantes, ids repetidos y puntos sin coordenadas.

## Flags (`js/core/config.js`)
`SKIP_INTRO_BUTTON`, `SCROLL_LENGTH_VH`, `INTRO_AUTO_DELAY_MS`, `CROSSFADE_MS`, `SCRUB_SMOOTHING_MS`,
`FRAME_LOAD_PARALLEL`, `FRAME_WARM_AHEAD`, `FRAME_WARM_BEHIND`, `FRAME_BLEND_MS`,
`CHATBOT`, `COUNTER`, `RA`, `RV`, `HASH_ROUTING`, `DEBUG`.

## Activar un slot
Cada slot está descrito en `data/slots.js` (gancho + cómo activarlo) y en `TODO.md`.
Regla general: el contenedor, el estado o el dato ya existen; se implementa el módulo en `js/ui/`,
se agrega su `<script>` en `index.html` y se enciende su flag o `enabled` del estado en `js/main.js`.
