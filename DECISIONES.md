# Decisiones y supuestos

## Qué se tomó de cada plantilla
- **ARCHISTUDIO**: base oscura; tarjetas de radio grande; etiquetas de sección tipo pastilla con borde;
  botones pastilla blancos; tarjetas de materia con círculo-flecha ↗ en la esquina y título abajo a la
  izquierda; menú en pastilla con ítem activo resaltado (en guinda).
- **MODO**: título tipográfico grande sobre la imagen de portada; sección clara (blanca) bajo el recorrido
  con tarjetas oscuras de radio grande; pasos numerados 01-02-03 (Reto, Justificación, Impacto social);
  pie de página en bloque oscuro redondeado.
- **IPN / CECyT 17**: solo la paleta (negro, blanco, guinda) y la idea de logos + menú en el encabezado.
- **Descartado**: formularios, precios, estadísticas, noticias, oferta educativa, teléfonos, direcciones,
  redes, textos en ruso, el hero en tira de 4 imágenes y la densidad de las plantillas.

## Skills
- **Apple Design**: respuesta en el pointer-down (`:active`), curva asentada sin rebote, entrada y salida por
  el mismo camino (panel por la derecha), materiales translúcidos por pieza en vez de barra opaca, tracking
  negativo en títulos grandes, y equivalentes para movimiento reducido / transparencia reducida / más contraste.
- **Scroll World**: solo la técnica (scroll → `currentTime`, cola de seeks de un lugar, still como poster,
  cambio de clip sin fundido con el frame listo). Se **omitió** toda la generación con Higgsfield/Monid:
  los videos e imágenes los entrega el autor. Tampoco se usa su carga por `Blob` (necesita `fetch`, que no
  funciona en `file://`); en `file://` el video ya es buscable.
- **web-design-guidelines**: una sola pasada al final (resultado al pie de este archivo).

## Supuestos
- **Guinda `#6F1D46`**: valor inicial indicado; no se pudo muestrear del logo porque en este equipo no hay
  Python/Pillow. Verificar contra `IPN.png` y cambiar solo `--guinda` en `css/tokens.css`.
- **Logo IPN sobre ficha blanca** y **CECyT17-Sin-Fondo sobre material oscuro**: no se abrieron las imágenes;
  así ambos se leen sobre foto, negro o blanco sin saber sus colores. Ajustar en `css/header.css` si no convence.
- **Puntos**: calibrados sobre el último frame del recorrido (ver "Sesión 16-nov-2026").
- **Composición de la intro**: recuadro arriba, nombre abajo a la izquierda, rótulo "Volar a" y botón
  "Iniciar" abajo a la derecha. La imagen se recorta (clip-path), no se escala, para conservar el encuadre.
- **Título de la sección**: "Acerca del proyecto" es un rótulo de interfaz, editable en `data/contenido.js`.
- **Vinculación**: "Interna" se muestra como lista de fichas (mismas palabras); "Externa" conserva la frase
  literal. La mayúscula inicial de esa frase es solo CSS; el dato no se tocó.
- **Hangar**: se agregó el campo opcional `detalle` ("Taller de aeronáutica") porque no tiene semestres.
- **Transiciones**: se agregó `tramo` (rango de scroll) a las de tipo `scrub`, y `reservado` como marca
  informativa. La zona de pausa empieza donde termina el último tramo (hoy 0.88).
- **Vista de un edificio** = su mismo `id` en `vistas` (`data/transiciones.js`).
- **Tarjetas de materia**: mientras `SUBJECT_PAGE` esté deshabilitado no son enlaces (no hay a dónde ir).
- **Botón X**: es independiente del panel para poder cancelar desde `TRANSITION_IN`.
- **Menú durante la intro**: oculto hasta que empieza el recorrido (con el scroll bloqueado no tendría efecto).
- **Con `prefers-reduced-motion`**: no se usa la secuencia de frames; el recorrido funde entre la imagen
  inicial y la final.

## Limitaciones
- No hay Node, Python ni ffmpeg en el equipo: `data/assets.js` se escribió a mano con el listado real de
  las carpetas y **no se pudo ejecutar `node --check`**.
- La primera entrega no se probó en navegador (pedido expreso). La sesión del 16-nov-2026 sí (ver abajo).

## Sesión 16-nov-2026 · Recorrido por frames + puntos de la escena final
**Qué cambió**
- El recorrido principal dejó de ser dos videos con scrubbing y ahora es la secuencia de 511 frames de
  `Frames-Transicion-Principal` (WebP 1920×1080, `frame_0001`…`frame_0511`, sin huecos). Un solo tramo
  `scrub` (`recorrido-principal`, `tramo: [0, 0.88]`) va de la vista superior a la escena final.
- Se eliminó `js/core/video-scrub.js` y, de `data/transiciones.js`, los dos tramos de video y los dos videos
  inversos "opcionales"; de `js/core/config.js`, `SCRUB_MODE` y `SCRUB_MAX_RATE` (eran del scrubbing de video).
  Los archivos .mp4 siguen en `Videos-Transiciones` (carpeta de solo lectura): ya no se usan y el autor puede borrarlos.
- `SCROLL_LENGTH_VH` pasó de 300 a 600: ~6.6 px de scroll por frame en una ventana de 768 px de alto
  (un clic de rueda ≈ 15 frames).
- Vistas: `superior` y `panoramica-derecha` ahora reposan sobre el primer y el último frame (`frame` en
  `vistas`), no sobre sus fotos: así la intro, el recorrido, la zona de pausa y el regreso de un edificio
  muestran exactamente la misma imagen, sin salto. La foto (`still`) queda como respaldo si falta la secuencia.
- La vista final se rotuló "Panorámica del plantel" (antes "Panorámica, lado derecho"): es un rótulo neutro
  porque no se comparó el último frame con esa foto. El `id` sigue siendo `panoramica-derecha`. Verificar.

**Por qué `<img>` apilados y no `<canvas>`** (se probaron los dos en este equipo: i3-3227U, HD 4000, 8 GB)
- Decodificar un frame 1080p tarda ~60–80 ms aquí. Con canvas (`drawImage`, `createImageBitmap`) esa
  decodificación corre en el hilo principal: bloqueos de 60–90 ms por frame y la página a ~18 fps.
- `img.decode()` decodifica fuera del hilo principal (bloqueo máximo medido: 9 ms; la página se mantiene en
  56–59 fps) y Chrome conserva lo decodificado: volver a pedir un frame cuesta ~0 ms (110 de 110 en la prueba).
- Las peticiones de decodificación hacen fila (una a la vez). Por eso se adelantan frames solo en reposo
  (intro y pausas) y, en movimiento, la fila queda libre para lo que se va a mostrar.
- Resultado medido: con la portada 12 s a la vista quedan ~120 frames listos; 7 clics de rueda seguidos
  (106 frames en ~1 s) mostraron 51 frames distintos con salto máximo de 6. Un scroll sostenido muy rápido que
  rebasa lo adelantado cae al ritmo de decodificación del equipo (~12–16 frames/s) saltando frames de forma
  pareja, con mezcla de 90 ms (`FRAME_BLEND_MS`). Al detenerse siempre queda el frame exacto de la posición.
- El frame nuevo se apila sobre el anterior y debajo se conserva uno más: nunca se ve un hueco ni el fondo.

**Puntos**
- Posiciones medidas sobre `frame_0511` (en % de la imagen): edificio izquierdo `17, 36` · central `33.5, 36.2`
  · derecho `50, 36.7` · hangar `72.8, 51.8` (sobre el portón). El izquierdo va a `x: 17` y no al centro de su
  fachada (14) para que no se corte en ventanas 4:3.
- La pestaña del punto muestra `hotspot.etiqueta` ("Primero y segundo semestre", "Tercero y cuarto semestre",
  "Quinto y sexto semestre", "Hangar"). Se quitó de la pestaña la ficha "Próximamente" (el texto pedido es solo
  el nombre o los semestres); el aviso sigue en la tarjeta inferior y en el nombre accesible del punto.
- Aparecen solo cuando el scroll está en la zona de pausa **y** ya se ve el último frame.
- `activo` no se tocó: solo el edificio 3 abre (con fundido a su foto frontal); los otros tres esperan su video.

**Preparado para después (sin implementar nada nuevo)**
- Los 4 videos de acercamiento usan lo que ya existía: transiciones `auto` + `transicionIda` + capa `#stage-autos`.
  Se rotularon como slots (izquierdo, central, derecho, hangar) en `data/transiciones.js`, `data/edificios.js`,
  `data/slots.js`, `index.html` y README. Al entrar a un edificio la capa de frames se oculta y el video trabaja
  sobre la vista de reposo, que es el mismo último frame.

**Excepción a "no abrir imágenes"**: para colocar los puntos frente a cada edificio y comprobar el resultado se
miraron `frame_0001`, `frame_0511` y capturas de la página en el navegador. No se abrió nada de `Imágenes/`.

**Revisión web-design-guidelines** (una pasada sobre `frame-sequence.js`, `stage.js`, `hotspots.js`, `stage.css`, `hotspots.css`)
- Corregido: los `<img>` de los frames ahora llevan `width`/`height` reales (1920×1080, de `secuencias`).
- Sin hallazgos nuevos: los frames son decorativos (`alt=""`, capa con `aria-hidden`); la mezcla anima solo
  `opacity` y no existe con `prefers-reduced-motion`; los puntos siguen siendo `<button>` con `aria-label`,
  foco visible y estado `:hover`; no hay `transition: all`.
- Excepciones que ya existían y se mantienen: lectura forzada de layout (`offsetWidth`) al mostrar/ocultar la capa
  de frames sin fundido, y el estado no vive en la URL.

**Cómo se probó**: servidor local temporal (PowerShell, fuera del proyecto) + navegador integrado, ventana
1366×768 y 1024×768. No se pudo probar con doble clic (`file://`) desde esa herramienta; el código no usa nada
que dependa de `http` (sin `fetch`, sin módulos, sin leer píxeles). **Falta que el autor lo abra con doble clic.**

## Sesión 19-nov-2026 · Rediseño de interfaz con tres skills
Pedido: mejorar a fondo el diseño con `/design-taste-frontend` (estética), `/impeccable` (pulido, estados,
accesibilidad) y `/emil-design-eng` (interacción y movimiento), una skill dueña por elemento, sin tocar el motor de
frames, la máquina de estados, `BID.scrollLock`, los hotspots (posición, función, textos) ni `data/*.js`.

**Un solo sistema** (`css/tokens.css`): escala de espacio de 4 px, escala tipográfica por función, pesos 400/500
(600 solo en "CECyT 17"), interlineados y tracking, radios, sombras, iconos SVG en línea, 3 curvas y duraciones
por tipo de pieza. Se quitaron todos los valores sueltos de tiempo y curva del resto del CSS.

**/design-taste-frontend (estética)** — aplicado:
- Mayúscula inicial en títulos, botones y etiquetas; nada de mayúsculas espaciadas ni pesos 700/800. El texto y los
  datos no cambiaron: solo dejó de aplicarse `text-transform`.
- Jerarquía con pasos de tamaño claros (display 60 px → h2 48 → h3 26 → texto 17 → etiqueta 13); nada bajo 13 px.
- Un solo botón, un solo tipo de tarjeta, un solo filete, un solo radio por tipo de pieza; el nombre del proyecto
  con el mismo estilo en la portada y en la fase de tiras.
- Color 90–95 % neutro; guinda solo para acción y estado activo. "Próximamente" pasó a ficha neutra.
- Hoja de información como documento: Reto/Justificación/Impacto en tres columnas bajo un filete (sin cajas ni "+"),
  el resto en filas editoriales título | texto, párrafos de 65 caracteres como máximo; tarjetas de edificios
  alineadas (sin escalonado).
- Encabezado: logos y menú con el mismo alto (56 px).

**/impeccable (pulido)** — aplicado:
- Sin antetítulos (los veta): fuera "Información" sobre "Acerca del proyecto" (el `<p>` sigue en el HTML, oculto;
  el dato `informacion.etiqueta` no se tocó) y la pastilla "Edificios"; en el panel, los semestres pasan
  debajo del título.
- Estados completos: hover, foco, pulsado y deshabilitado en botones, menú, tarjetas, puntos, índice y pie.
  Foco blanco sobre oscuro y negro sobre claro; sobre la foto, el foco de los puntos y la X lleva un anillo oscuro
  debajo para leerse en cualquier fondo.
- Superficies del navegador con la paleta: selección de texto, barra de scroll, caret, `accent-color`.
- Iconos: flecha, X y libro como SVG en línea (antes rayas de CSS con grosor desigual).
- Estado vacío del panel: ficha tranquila con icono de libro (antes recuadro punteado). El panel mide lo que su
  contenido (antes una losa vacía de toda la altura).
- Las tarjetas de materia sin destino ya no muestran flecha (no prometen un clic que no lleva a ningún lado).
- Fila de tarjetas: el número 01–04 se cambió por un mini punto igual al hotspot (dice qué tarjeta es qué punto;
  una línea de marcado en `js/ui/building-dock.js`); dos renglones para que "Semestres 1 y 2" y "Taller de
  aeronáutica" no se corten ni a 1024 px; la fila sube lo que asoma la hoja al final del recorrido (antes la hoja
  la tapaba 9 px).
- Índice en dos columnas que se leen de arriba abajo, con filete y flecha hacia abajo.
- Costuras de la portada: se veían líneas verticales entre las 4 tiras mientras la imagen aparecía (cada tira fundía
  por separado). Ahora funde el marco completo y las tiras se traslapan 2 px.
- `scroll-padding-top` en `html`: anclas, índice y foco con Tab se detienen bajo el encabezado fijo.

**/emil-design-eng (movimiento)** — aplicado:
- Curvas: `--ease-out` (entradas, salidas, respuesta), `--ease-in-out` (algo que se transforma en pantalla: las
  tiras al separarse, la pastilla del menú), `--ease-drawer` (panel, reapertura de la intro). Nunca ease-in.
- Pulsar = `scale(0.97)` (tarjetas 0.985) en 120 ms; hover solo con puntero fino; la salida siempre más corta que la
  entrada (popover 160/120, piezas 240/180, panel 460/300 ms).
- Hover de botones y menú como capa que funde (solo opacity), flecha que avanza 2 px, tarjeta que sube 2 px.
- Entrada única del rótulo "CECyT 17" (sube desde una máscara) y del titular; en la fase de tiras, título, rótulo,
  destinos y botón entran escalonados con retrasos cortos y no uniformes; al pulsar Iniciar salen rápido.
- Etiqueta del punto como popover que crece desde el punto (`transform-origin` en el punto, también cerca de los
  bordes); anillo y punto aparecen escalonados.
- Panel: entra con la curva drawer y su contenido llega escalonado desde el mismo lado; sale más rápido.
- Menú: la pastilla guinda del ítem activo se desliza entre "Inicio" e "Información" (`js/ui/menu-indicator.js`,
  módulo nuevo, solo transform: tapa + cuerpo con scaleX + tapa, para que las puntas no se deformen).
- Riel: el nombre de la vista nuevo sube 4 px mientras el viejo se va. Aparición de la hoja más corta (560 ms, 16 px,
  escalón 50 ms).
- Movimiento reducido: se quitó el "apagado global" (`animation-duration: 0.01ms !important`); cada pieza declara su
  alternativa (fundidos cortos, sin desplazamientos, pulsar como tono más hondo).

**Rendimiento (aprobado por el autor)**: el riel, el menú, el logo CECyT y la pista de scroll ya no usan
`backdrop-filter`; usan `--material-grueso` (74 % negro). Con la imagen cambiando en cada frame, cada desenfoque se
recalculaba en cada frame en la Intel HD 4000. Se quitó siempre (no solo durante el scroll) para que el material no
"salte" al cambiar de estado. Las tarjetas, la etiqueta del punto y el panel conservan el desenfoque: viven sobre
imágenes quietas.

**Descartado y por qué**
- De `/design-taste-frontend`: "una sección por pantalla", la barra de navegación opaca a todo lo ancho (taparía el
  recorrido), fotos de stock, efectos/shaders, y la paleta y tipografía "repartidas" por sus scripts (necesitan Node,
  que no hay; además la paleta y la familia ya están dadas). "Sin velo sobre foto": la portada y las tarjetas de
  edificio lo necesitan para que el texto se lea. Su veto a las apariciones al hacer scroll: el movimiento es
  territorio de `/emil-design-eng`, que las admite en algo que se ve pocas veces; se dejaron más cortas.
  Su recorrido de verificación (`gate.mjs`, `consistency.mjs`, `check.mjs`) no se pudo correr: necesita Node.
- De `/impeccable`: su flujo de `init` (PRODUCT.md / DESIGN.md) y la crítica con subagentes; se trató como un
  refinamiento del código existente. Su veto a los números de sección se respetó solo en la fila de tarjetas: los
  pasos 01-02-03 se quedan porque CLAUDE.md define `estilo: 'paso'` como tarjeta numerada.
- De `/emil-design-eng`: `filter: blur()` para disimular el cambio de nombre del riel (tu regla: solo transform y
  opacity) y los resortes de Motion (sería una librería).
- Los textos siguen en mayúscula inicial (no "Title Case"): convención del español.

**Revisión web-design-guidelines** (una pasada al final, sobre todo el CSS, `index.html`, `menu-indicator.js` y
`building-dock.js`). Corregido: el indicador del menú animaba `clip-path` (se rehízo con transform); faltaba
`:hover` en el botón del chatbot; el encabezado fijo podía tapar un elemento enfocado con Tab (`scroll-padding-top`
en `html` en lugar de `scroll-margin-top` suelto); `touch-action` en enlaces del índice y del pie.
Excepciones que se mantienen: `clip-path` animado en las tiras de la intro, `#info-media-img` sin width/height
(llena un marco con alto mínimo), el estado no vive en la URL, mayúscula inicial en vez de Title Case.
Detector de `/impeccable` (una vez): 17 avisos, todos falsos positivos de un análisis estático (imágenes cuyo `src`
pone el JS, stills en opacidad 0 que maneja el motor, CSS sin resolver).

**Cómo se probó**: servidor local temporal + navegador integrado, 1366×768 y 1024×768. Flujo completo: portada →
tiras → Iniciar → recorrido (frame 511 de 511, sin errores de decodificación) → puntos y fila → panel del edificio 3
→ regreso con X (306 ms), con X a mitad de la entrada (inmediato), con Inicio a mitad (inmediato, vuelve arriba) y con
Esc (328 ms; el foco vuelve a su punto o tarjeta) → menú "Información" (la pastilla se desliza) → índice → tarjeta
del edificio 3 en la hoja (regresa al recorrido y entra) → pie. Consola sin errores. **No se probó con doble clic
(`file://`) ni con "reducir movimiento" del sistema activado**: falta que el autor lo revise.

## Revisión web-design-guidelines (una pasada, sobre el código ya escrito)
Corregido:
- `css/info.css`: se quitó `outline: none` de la sección enfocable (no había reemplazo de foco).
- `css/base.css`: `overscroll-behavior: none` solo con puntero fino (las anclas ya usan `scroll-margin-top`).
- `css/base.css`, `header.css`, `panels.css`: las transiciones animan solo `transform`/`opacity` (se quitó `background-color`).
- `css/hotspots.css`, `stage.css`: el pulso de los puntos y la pista de scroll ya no son bucles infinitos (< 5 s).
- `css/panels.css`, `base.css`: estado `:hover` para el botón X y el botón del chatbot.
- Títulos con `text-wrap: balance` y `overflow-wrap` para textos largos.
- `index.html`, `data/contenido.js`: espacio de no separación en "CECyT 17", `translate="no"` en nombres propios, `fetchpriority="high"` en la imagen de portada.

Excepciones deliberadas (no se corrigen):
- `clip-path` animado en la intro: lo pide el diseño (recuadro con radio animado).
- `<img>` sin `width`/`height` reales: no se conocen las dimensiones (no se abrieron las imágenes). Los stills
  son de pantalla completa en posición absoluta y los logos van en cajas de alto fijo, así que no hay salto de layout.
- Una lectura forzada de layout (`offsetWidth`) al cambiar de still o de video: es lo que reinicia el fundido.
- El estado no vive en la URL: el enrutamiento por hash es un slot reservado.
- "Title Case" en títulos y botones: es una convención del inglés; en español se usa mayúscula inicial.
- Sin precarga del archivo de fuente: la tipografía es provisional y opcional (Google Fonts con `display=swap`).

## 22-nov-2026 · Videos de acercamiento a los 4 puntos
- El motor ya existía (`js/core/transition-manager.js`, transiciones `auto`); el "cambio seco" era porque los videos
  no estaban en `data/assets.js` (fundido entre fotos) y 3 de los 4 puntos tenían `activo: false`.
- `data/assets.js` editado a mano (no hay Node): los 4 videos, `foto-frontal-hangar-1.png` y `Transición-Principa-de-WEB.mp4`
  (archivo real, no se usa). Los videos de los edificios 2 y 3 se llaman con un acento grave antes de `.mp4`
  (``…-edificio-2`.mp4``): la clave queda sin él y el valor con el nombre real; `encodeURI` lo convierte en `%60`.
  Si se corre `scripts/escanear-assets.js`, la clave saldría con el acento y esos dos videos dejarían de encontrarse.
- El hangar usa `foto-frontal-hangar-1` (pedido del autor); `foto-frontal-hangar.png` se conserva en assets por ser real.
- Los 4 edificios pasan a `activo: true` (sus tarjetas dejan de decir "Próximamente").
- Precarga: módulo nuevo `js/ui/video-preload.js` (hook en `HOTSPOTS`), `preload="auto"` para los 4 al llegar a la escena
  final. No antes, para no competir con la lectura de los 511 frames en este equipo.
- Sin destello negro: el video se hace visible con `requestVideoFrameCallback` (primer fotograma ya pintado) en vez de
  solo `playing`. Al terminar, la foto se pone debajo (decodificada) y el video se desvanece en `CROSSFADE_MS`.
- Videos 1280×720 (16:9); fotos de edificios 1376×768 y hangar 1672×941: proporciones casi iguales, mismo `object-fit: cover`.
- **Cómo se probó**: servidor local temporal + navegador integrado. Edificio 1: el video arranca 259 ms después del clic
  (servidor PowerShell; con `file://` debería ser menos), visible a 322 ms, termina a los 10,5 s y queda la foto
  frontal; puntos ocultos y scroll bloqueado durante el video; sin controles y en silencio. Hangar completo y con Esc a
  mitad (cancela, vuelve a la panorámica). Consola: solo el aviso esperado de los videos de regreso que no existen.
  **No se revisó a ojo** que el último fotograma coincida con la foto, ni con doble clic (`file://`).
- Velocidad (22-nov-2026, pedido del autor "acelerar un poco"): `VIDEO_PLAYBACK_RATE: 1.5` en `js/core/config.js`
  (con `playbackRate`, sin videos nuevos); cada transición puede fijar la suya con `velocidad`. Probado: el edificio 2
  pasó de ~10,5 s a 6,9 s y terminó en su foto. Con `muted` el audio no importa; 1.5× no exige más al equipo.
- Panel antes del final (22-nov-2026, pedido del autor): el panel lateral entra `PANEL_BEFORE_VIDEO_END_MS` (1200 ms,
  tiempo real) antes de que acabe el video; el video sigue debajo y termina en la foto frontal. Aviso nuevo
  `onNearEnd`/`nearEndMs` en `tm.play` (escucha `timeupdate`, precisión ~250 ms); si no llega o no hay video, el panel
  entra al terminar, como antes. Probado: edificio 3, panel a 5,86 s y video termina a 6,98 s; X con el panel abierto y
  el video aún corriendo regresa a la panorámica sin video visible y con el scroll desbloqueado.
- El autor pidió que el panel entre antes: `PANEL_BEFORE_VIDEO_END_MS` pasó de 1200 a 2500 ms (con 1.5× entra hacia
  los 4,2 s de ~6,7 s). Solo cambia el número; la lógica ya se había probado con 1200 ms.

## 23-nov-2026 · Fusión con el laboratorio de electrónica (Etapa 2)
Pedido del autor: Hangar → su transición → panel de materias (solo "Electrónica") → el simulador; sin iframe ni
enlaces; varios archivos en distintas carpetas sí; sin choques de nombres; botón para volver; panel fácil de extender;
respaldo antes de fusionar.

- **Respaldo**: toda la carpeta del proyecto en `C:\Users\Usuario\Documents\Pagina Web LD - Respaldo 2026-11-23\`
  (627 archivos, 202 MB, verificado por conteo y tamaño). El plan decía "2026-11-22"; se usó la fecha real del respaldo.
- **Copia**: `HTML-Electronica/` → `lab/` sin su `index.html` (su marcado vive ahora en el `index.html` de la
  Biblioteca; dos copias del marcado se desincronizarían). `lab/` es la copia maestra; `HTML-Electronica/` queda como
  versión independiente que se sigue abriendo sola, sin los cambios de abajo.
- **Estado nuevo `SUBJECT_MODULE`** (habilitado): `BUILDING_PANEL ⇄ SUBJECT_MODULE`. Cambios mínimos en `js/main.js`
  (la definición del estado y dos callbacks del panel); toda la lógica en el módulo nuevo `js/ui/subject-module.js`
  (hooks con `machine.on`). Es genérico: cualquier materia con `modulo: 'id'` abre su módulo; el laboratorio es el
  primero. `building-panel.js` solo cambia el texto bajo el nombre ("Laboratorio virtual" en vez de "Temas próximamente").
- **Carga diferida de los scripts del lab** (no estaba en el plan; mejora sobre "iniciar al abrir"): ~1,2 MB de JS
  en ~50 archivos. Cargarlos con la página competiría con la intro y la lectura de los 511 frames en el i3 del autor.
  Se insertan como `<script>` clásicos con `async = false` (se ejecutan en orden) la primera vez que se abre la
  materia; es el mismo mecanismo que el lab ya usaba para sus fichas, y funciona con `file://`. Si falta un archivo o
  algo falla al iniciar, se muestra "No se pudo abrir…" con botón para volver (nunca una pantalla rota).
- **Pantalla completa sobre el encabezado** (`--z-modulo: 55`, nuevo token): el lab es una herramienta de trabajo y
  necesita todo el alto; con el encabezado de la Biblioteca encima perdía 5 rem. El botón "Volver" va dentro de la
  barra del lab (no una segunda barra) y marcado con `data-modulo-volver`, que el anfitrión conecta.
- **Esc no cierra el módulo** a propósito: el lab usa Esc para cancelar cables, cerrar menús y diálogos. La regla
  "X, Esc e Inicio cancelan una transición" sigue intacta (en el módulo no hay transición).
- **Inertes**: al abrir, todos los hijos de `<body>` que no lo eran pasan a `inert` (y se restauran solo esos al salir);
  `role="dialog"` + `aria-modal`. No se usó `<dialog>` modal: aunque se impida Esc, Chrome puede cerrarlo en un segundo Esc seguido.
  El foco va al módulo al abrir y regresa a la tarjeta "Electrónica" al volver.
- **Choques resueltos**:
  - Reset de `base.css` (márgenes, viñetas, `img` en bloque): `css/subject-module.css` los devuelve con `revert` solo
    dentro de `.lab`, con la misma especificidad que `base.css` y declarado después → gana a `base.css` y pierde contra
    cualquier regla de `lab.css`. Sin esto, la lista de "qué acepta" del editor perdía sus viñetas.
  - Atajos de teclado del lienzo (escuchan en `document`): `lab/js/lienzo/lienzo.js` no hace nada si el lab no se ve o
    está inerte. Probado: con el lab cerrado, Supr, R y Ctrl+Z no tocan el circuito.
  - Dos `<main>` y dos `h1`: el lienzo del lab pasa a `<section aria-label="Circuito">` y su título a `aria-level="2"`.
  - Manrope 700 (lo usa el lab): agregado al `<link>` de Google Fonts. Manrope es variable: mismo archivo, sin costo.
  - Ids, clases y variables: el lab ya usaba solo `lab-*` / `--lab-*` / `BID.lab`; la Biblioteca no tiene ninguno así.
    Los `data-*` del lab (`data-t`, `data-accion`, `data-hoja`…) no coinciden con los que busca `main.js`
    (`data-texto`, `data-flag`, `data-logo`, `data-ir-a`).
  - `localStorage`: el lab usa el prefijo `bidlab.`; la Biblioteca no guarda nada. Con `file://` el circuito guardado se
    comparte con `HTML-Electronica/` (mismo origen): es lo deseable mientras el formato sea el mismo.
- **Rendimiento al abrir** (servidor de prueba, no el i3): primera vez ~0,9 s (carga + inicio, tras "Cargando…");
  después ~110–190 ms hasta el primer cuadro. Dos medidas:
  - Al cerrar no vuelve a `display:none`: queda "dormido" (`visibility: hidden` + `content-visibility: hidden`), que
    conserva su distribución; mostrarlo de nuevo bajó de ~140 ms a ~35 ms.
  - `content-visibility: auto` en cada componente de la lista del lab (430): mostrar el lab bajó de ~100 ms a ~37 ms.
  Mientras está dormido no se pinta ni intercepta clics (probado con `elementFromPoint` sobre los puntos).
- **Al volver** se llama `cerrar()` del módulo: el lab detiene la simulación y su sonido (`html[data-lab-sim]` se quita).
- **Cómo se probó** (servidor temporal + navegador integrado a 1366×768): intro → recorrido → punto del Hangar →
  panel con la tarjeta → lab cargado sin errores (430 piezas) → Esc no sale → simular → Volver (simulación detenida,
  foco en la tarjeta, fondo sin `inert`) → reabrir (sin volver a cargar scripts, circuito igual) → X/Esc → puntos y
  scroll libre. Código propio dentro de la Biblioteca: un programa con `Serial.println` imprimió en el monitor serie.
  Ficha "¿cómo funciona?" cargada bajo demanda desde `lab/catalogo/fichas/`. `lab/pruebas/arduino.html`: 88 de 88.
  **No se probó con doble clic (`file://`)**: el navegador integrado no abre la página real desde archivo.
  El servidor de prueba atiende de una petición a la vez y se trababa enviando los videos; las pruebas se hicieron
  sin videos (fundidos), lo que no cambia nada del módulo.

### Revisión web-design-guidelines (una pasada, 23-nov-2026)
Archivos: `js/ui/subject-module.js`, `css/subject-module.css`, el bloque del módulo y el `<head>` de `index.html`,
`js/ui/building-panel.js` (texto de la tarjeta), `lab/js/modulo.js`.
- Corregido: lista de 430 componentes sin virtualizar → `content-visibility: auto` en `.lab-item` (ver arriba).
- Corregido: con el botón "Volver", la barra del lab se encimaba con "Simular" en anchos ≤ 900 px (74 px). Ahí
  "Volver" queda solo con la flecha (nombre en `aria-label`) y ocupa el lugar del logo del lab. Revisado en 634, 1024,
  1110 y 1290 px: sin encimarse.
- Se deja así: `.modulo:focus { outline: none }`. Es un contenedor con `tabindex="-1"` que solo recibe el foco al abrir
  (no se llega con Tab); un anillo alrededor de toda la ventana no ayuda.
- Se deja así: "Cargando…" puede no anunciarse (la región se crea y se llena a la vez); al abrir, el lector ya anuncia
  el diálogo "Laboratorio de electrónica" y la carga dura menos de un segundo.
- No aplica: "Title Case" en botones y títulos (el español usa mayúscula inicial; regla de la casa).
- Pasan: textos con "…", mensaje de error con el paso siguiente ("Vuelve a cargar la página…"), botón "Volver" con
  nombre que contiene el texto visible, ícono decorativo oculto, `theme-color` igual al fondo, `preconnect` a Google
  Fonts, transiciones con propiedades explícitas (solo `opacity`) y fundido también con "reducir movimiento".

## 23-nov-2026 · Guías interactivas de matemáticas (Edificios 2 y 3)
Origen: `guia.html` del autor (trigonometría, Pitágoras, identidades y logaritmos, con 4 minijuegos). Se dividió en
tres HTML, uno por materia, en `materias/`. El original no se tocó.
- **Reparto de temas** (cada tema queda en dos materias, como permitió el autor):
  Geometría Analítica (3.º) = relaciones trigonométricas + Pitágoras. Cálculo Diferencial (4.º) = relaciones
  trigonométricas + identidades + logaritmos. Cálculo Integral (5.º) = Pitágoras + identidades + logaritmos
  (Pitágoras entra por la sustitución trigonométrica, que usa ese triángulo).
- **Contenido sin cambios**: teoría, dibujos, ejemplos, preguntas, opciones, respuestas, pistas y textos de
  retroalimentación son los de `guia.html`, palabra por palabra. Solo cambian: título, etiqueta y frase de
  introducción del encabezado (nombran la materia y sus temas), numeración de las secciones (1, 2, 3), el menú de
  secciones, el pie y la frase de "Desbloquea la caja" según cuántos candados hay ("Resuelve el candado…", "los dos…").
- **Minijuegos (opción A, elegida por el autor)**: cada guía conserva los 4 juegos, pero solo con las preguntas de
  sus temas, para no preguntar lo que la guía no explica. Reto: 4 preguntas en cada guía. Memorama: 4 / 5 / 3 parejas.
  Candados: 1 / 2 / 3. Fórmula: 2 en cada guía. Los contadores fijos de `guia.html` ("de 6", "de 3") pasaron a
  `pairs.length` y `locks.length`.
- **Dos fallas de `guia.html` corregidas** (sin cambiar la mecánica):
  1. El memorama nunca mostraba "¡Memorama completado!": la última línea de `flip()` reescribía el marcador en la
     misma jugada. Ahora el texto sale de `memoryText()` y el aviso se queda.
  2. Al abrir un candado se volvían a dibujar todos y se borraban su respuesta y "¡Candado abierto!" (solo cambiaba
     el contador). Ahora los candados abiertos conservan su respuesta y su mensaje.
- **Diseño**: hoja clara como la de información (blanco con un toque de guinda), encabezado guinda con texto blanco,
  botones guinda en pastilla, Manrope. Verde y rojo se quedan solo para "¡Correcto!" / "Revisa" y las parejas
  encontradas, porque ahí comunican acierto o error. Las fórmulas siguen en Cambria/Georgia para que se lean como
  matemáticas (ningún token define una fuente con serifas). Los dibujos SVG toman los colores por clase (`fig-*`).
- **Excepción a "valores solo en `css/tokens.css`"**: cada guía trae en su `<style>` una copia de los tokens que usa
  (`--negro`, `--blanco`, `--guinda` y derivados), porque el autor pidió que cada HTML funcione solo. Si cambia el
  guinda en `tokens.css`, hay que cambiarlo también en las tres guías.
- **Integración**: como un módulo de materia más (estado `SUBJECT_MODULE`), no como enlace suelto, para no tocar
  `building-panel.js` ni `main.js`. La guía se muestra en un `<iframe>` (aísla sus estilos y sus funciones globales
  de la Biblioteca). Un solo `materias/visor-guia.js` da de alta los tres módulos (los que tienen `pagina` en
  `data/modulos.js`); si se carga otra vez para otra guía, repite el alta sin efecto. El iframe no lleva `src` en
  `index.html`: la guía se carga al abrir la materia por primera vez. El foco va a "Volver" al abrir.
- **Cómo se probó** (servidor temporal + navegador integrado): cada guía sola (navegación del menú, reto en blanco y
  bien, memorama con un error y completo, candados mal y bien en orden, fórmula mal y bien) y dentro de la Biblioteca
  (Edificio 2 → las dos tarjetas → guía en el marco → juegos → Volver con foco en la tarjeta; Edificio 3 → Cálculo
  Integral → Volver). Sin errores en consola (los únicos 404 son los videos, que el servidor de prueba no envía).
  **No se probó con doble clic (`file://`)**: el navegador integrado no abre archivos locales con scripts.

### Revisión web-design-guidelines (una pasada, 23-nov-2026)
Archivos: `materias/*.html`, `materias/visor-guia.js`, bloques `.guia` de `index.html`, `css/subject-module.css`.
- Corregido: los campos de los candados no tenían nombre accesible → `aria-label="Respuesta del candado N"`,
  `autocomplete="off"`, `spellcheck="false"`; placeholder "Tu respuesta…".
- Corregido: `text-wrap: balance` en `h1` y `h2`; `touch-action: manipulation` en los botones.
- Se deja así: sin enlace "Saltar al contenido" (la primera parada de Tab ya es el menú de secciones, con "Inicio").
- Se deja así: las tarjetas del memorama se llaman "?" mientras están boca abajo (es el juego original).
- No aplica: "Title Case" (español, mayúscula inicial).
- Pasan: `iframe` con `title`, foco visible en todo (`:focus-visible`), hover en botones y enlaces, `aria-live` en los
  marcadores, "reducir movimiento" (sin scroll suave ni escala al pulsar), transiciones con propiedades explícitas,
  `preconnect` a Google Fonts, títulos en orden (h1 → h2 → h3 → h4).
## 23-nov-2026 · Escape rooms de Geometría Analítica y Cálculo Diferencial (Edificio 2)
Origen: `EscapeRoom_Geometria_Analitica.html` y `EscapeRoom_Calculo_Diferencial.html` del autor (tema selvático).
- **Sin cambios**: se copiaron a `materias/escape-rooms/` con su nombre original y se comprobó con hash que son
  idénticos a los entregados. Conservan su diseño verde/madera/papel (el autor pidió no adaptarlos al guinda).
- **Dónde se entra**: desde la guía de la materia (sección `#escape` al final y píldora en el menú), no con una
  tarjeta nueva en el panel del edificio: el escape room es un recurso de la materia, no otra materia, y así no se
  toca `building-panel.js`. En `data/edificios.js` solo se agregó "y un escape room" a las dos descripciones.
- **Mismo marco, no pestaña nueva**: el enlace navega dentro del `<iframe>` de la guía; la barra de la Biblioteca
  ("Volver a las materias") sigue arriba y el cambio no se siente brusco.
- **Regreso a la guía**: el escape room no trae enlace de regreso y no se modifica, así que `materias/visor-guia.js`
  ganó `cerrar`: si el marco cargó más de una página (se cuentan los eventos `load` en `data-cargas`, porque en
  `file://` no se puede leer la URL del marco), al salir vuelve a poner la guía. Si no se navegó, la guía conserva su
  estado como antes. El contador vive en el marco y no en el script porque `visor-guia.js` se vuelve a cargar con
  cada guía y reemplaza los adaptadores.
- **Estilo del acceso**: forma de la guía (Manrope, píldoras, borde 1 px, radios y sombras de la guía) con el verde
  musgo `#4f7a3a` y el crema `#fbf6e8`/`#f3e9cf` del propio escape room. Excepción a "valores solo en
  `css/tokens.css`", igual que el resto de la guía: los tokens `--selva*` viven en el `<style>` de cada guía.
  Blanco sobre `#4f7a3a` ≈ 5 : 1 (AA).
- **Texto**: el de la tarjeta sale de la portada de cada escape room; nada inventado.
- **Observado y no tocado**: la pantalla de victoria de Cálculo Diferencial dice "…y geometría analítica para
  proteger la fauna" (texto compartido por los dos archivos). Anotado en TODO.md para que decida el autor.
- **Cómo se probó** (servidor temporal + navegador integrado): cada guía sola → botón → escape room completo con
  clics reales (un error, una pista, código mal y bien: 1 6 3 y 2 5 2 → pantalla de victoria). Dentro de la
  Biblioteca: Edificio 2 → descripciones nuevas → Geometría → Cálculo (recarga `visor-guia.js`) → escape room en
  el marco con la barra "Volver" visible → Volver → reabrir: aparece la guía; lo mismo en Geometría después de
  abrir Cálculo. **No se probó con doble clic (`file://`)**.

### Revisión web-design-guidelines (una pasada, 23-nov-2026)
Archivos: sección `#escape`, `.nav-escape` y su CSS en `materias/geometria-analitica.html` y
`materias/calculo-diferencial.html`; `materias/visor-guia.js`.
- Pasan: navegación con `<a>` (no botón con onclick), ícono y flecha con `aria-hidden`, foco visible (`:focus-visible`
  global de la guía), hover y `:active`, `touch-action: manipulation`, transiciones con propiedades explícitas,
  "reducir movimiento", títulos en orden (h2 → h3), números en cifra ("3 retos"), `scroll-padding-top` para el ancla.
- No aplica: "Title Case" (español).

### Panel de edificio por semestres y tarjetas horizontales (23-nov-2026)
- Pedido del autor: bajo "Materias", una sección por semestre (Edificio 1: 1.er y 2.º; Edificio 2: 3.er y 4.º;
  Edificio 3: 5.º y 6.º) y tarjetas de materia rectangulares, a todo el ancho del panel, más bajas, apiladas.
- Datos: campo nuevo `semestresPanel: [n, m]` en cada edificio y `semestre: n` en cada materia
  (Geometría Analítica 3, Cálculo Diferencial 4, Cálculo Integral 5). El Hangar no tiene `semestresPanel` y
  conserva su lista única (con las mismas tarjetas horizontales).
- Sección vacía = "Próximamente" en texto tenue, sin recuadro (lo pidió discreto). La ficha grande
  "se agregarán próximamente" queda solo para edificios sin secciones.
- Títulos: sección = h4 y nombre de materia = h5 dentro de ella (orden h2 → h3 → h4 → h5); `.materia__name` lleva
  `margin: 0` porque el reset base no cubre h5 (sin eso la tarjeta medía 218 px de alto; ahora ~132 px).
- Flecha centrada verticalmente con `margin-top` negativo (no transform: la tarjeta ya usa transform en hover/press).
  Descripción limitada a 2 renglones (`line-clamp`) para que la franja siga baja.
- Las descripciones de Geometría, Cálculo Diferencial y Cálculo Integral empiezan con "3.er semestre ·" etc.; ahora
  repetían el título de su sección. Por petición del autor se quitó ese prefijo (el resto del texto, igual).
- Se probó con servidor local (Edificios 1, 2, 3 y Hangar); no con doble clic (`file://`).

## 25-nov-2026 · Cálculo Diferencial dividido en temas (Edificio 2)
Origen: cuatro HTML del autor (`grado_de_las_funciones.html`, `guia_de_limites.html`, `guia_de_derivadas.html`,
`maximos_y_minimos.html`). Pedido: que la tarjeta de Cálculo Diferencial despliegue sus temas en orden de aprendizaje,
junto con la guía que ya existía.
- **Orden**: 1 Bases (la guía existente: trigonometría, identidades, logaritmos; son herramientas previas) →
  2 Grado de las funciones (qué es un polinomio) → 3 Límites → 4 Derivadas (se definen a partir del límite) →
  5 Máximos y mínimos (usa la primera y segunda derivada).
- **Cómo se abre**: cada tema es un módulo de guía normal (mismo `visor-guia.js`, una entrada en `data/modulos.js`
  y un bloque `.guia` en `index.html`). No se tocó la máquina de estados: el tema se pasa a `onOpenSubject` como si
  fuera una materia (tiene `modulo`). La materia ya no lleva `modulo`; `building-panel.js` dibuja una tarjeta-botón
  (`aria-expanded`/`aria-controls`) dentro de su encabezado h5 y una `<ol>` de enlaces. El estado desplegado se
  recuerda al ir a un tema y volver (mismo edificio) y se olvida al abrir otro edificio.
- **Foco al volver**: `subject-module.js` buscaba la tarjeta solo en `#panel-materias`; con secciones por semestre
  las tarjetas están en `#panel-semestres` y el foco se perdía. Ahora busca en todo `#building-panel`.
- **Cambios a los HTML del autor** (contenido, ejercicios y respuestas sin cambio):
  - Colores: el azul original se cambió por negro y guinda de `css/tokens.css` (valores copiados en cada archivo, como
    las otras guías) para que no desentonen dentro de la Biblioteca. Verde/rojo de la retroalimentación, igual.
  - `maximos-y-minimos.html` usaba delimitadores `\( … \)` de MathJax sin cargar MathJax (se veían las diagonales):
    se quitaron y queda el texto `f'(x)`, `f'(x)=0`, etc.
  - Nombres de archivo en minúsculas con guiones, en `materias/calculo-diferencial/`.
- **Observado**: el escape room de Cálculo Diferencial es de optimización con derivadas y se entra desde la guía del
  tema 1. Se le propuso moverlo a Máximos y mínimos y el autor decidió dejarlo donde está (25-nov-2026).
- Se probó con servidor local: los 5 temas abren su guía, "Volver" regresa con la materia desplegada y el foco en el
  tema; Geometría Analítica sigue abriendo igual. **No se probó con doble clic (`file://`)**.

## 25-nov-2026 · Materiales Aeronáuticos en el Hangar (Fase 1: ensayo de tensión)
- **Ubicación**: segunda materia del Hangar, después de Electrónica. El Hangar ahora tiene `semestresPanel: [5]` y
  `semestres: 'Semestre 5'`; su tarjeta y su punto siguen diciendo "Taller de aeronáutica" (`detalle`).
- **Supuesto**: Electrónica también lleva `semestre: 5`; el autor dijo que las materias del hangar son de 5.º.
  Si no lo es, se quita ese campo y aparece en la lista única debajo de la sección "5.º semestre".
- **Materia con temas** (como Cálculo Diferencial): el ensayo de tensión es el tema 1 para poder sumar más temas
  sin cambiar la estructura.
- **Cambios al HTML del autor** (contenido intacto, incluidos los datos `P` y la lógica de puntaje):
  - Paleta y tipografía de las guías de LD (guinda, negro, blanco, Manrope; fórmulas en Cambria). Se quitaron el
    modo oscuro y la retícula de fondo del original: las otras guías son claras y dentro de la Biblioteca se verían distintas.
  - Teoría en fichas; la curva esfuerzo‑deformación es el mismo trazo, con la zona elástica en guinda.
  - Avance por segmentos (uno por paso), pasos numerados en un registro vertical y opciones en 2 × 2.
  - Accesibilidad: `type="button"`, retroalimentación en `aria-live` y, al acertar, el foco pasa al paso nuevo
    (antes se perdía porque el botón pulsado queda desactivado).
- **Skills**: `/design-taste-frontend` necesita Node, fotografías y su verificador, y está pensada para sitios de
  empresa: solo se tomaron sus principios (sin aspecto de plantilla, respuesta al puntero, movimiento reducido).
  `/web-design-guidelines` se pasó al final; quedan sin cambiar el botón "Reiniciar" sin confirmación y la falta de
  enlace para saltar al contenido, igual que en las otras guías.
- **Informes de Fusion revisados** (no se integran; son la referencia de las piezas): no traen modelos 3D, solo
  capturas PNG. Titanio 6Al‑4V, 17,600 N y E = 110,000 MPa → Problema 3. Aluminio 2024‑T3 en tracción → Problema 1;
  no tiene cargas ni resultados y el archivo analizado se llama "probeta de titanio…". Pandeo (aluminio 2024‑T3) no
  corresponde a ningún problema. **Por aclarar**: el informe de titanio dice que el factor de seguridad queda bajo el
  objetivo, pero con los datos del P3 (σ = 220 MPa, límite elástico 880 MPa) sería ≈ 4.
- **3D (Fase 2)**: visor WebGL propio sin librerías; piezas exportadas de Fusion (OBJ/STL), convertidas a `.js`.
  Blender no está instalado en este equipo.
- Se probó con servidor local: el panel del Hangar, abrir el tema, resolver los 5 problemas (22/22 y 21/22 con un
  error) y "Volver". **No se probó con doble clic (`file://`)**.

## 25-nov-2026 · Materiales Aeronáuticos, Fase 2: visor 3D
- **Visor propio** (`materias/materiales-aeronauticos/visor-pieza.js`, WebGL 1, ~300 líneas, sin librerías): three.js
  y model-viewer están prohibidos por las reglas. Clásico (IIFE), global `VisorPieza` porque la guía es independiente
  (abre sola con doble clic) y no tiene `BID`.
- **Piezas como `.js`** (`window.BID_DATA.piezas[id]`, triángulos Float32 en base64): un `.glb`/`.stl` no se puede
  leer con `fetch` en `file://`. El convertidor es PowerShell (`scripts/convertir-pieza.ps1`) porque en este equipo
  no hay Node, Python ni Blender. Se guarda con BOM: PowerShell 5.1 lee los `.ps1` sin BOM como ANSI.
- **Normales** calculadas en el navegador (suaves con pliegue de 35°): Fusion exporta STL facetado.
- **Carga diferida**: la guía lee `piezas/indice.js`; solo si hay piezas carga el visor y sus archivos.
- **Encuadre**: la cámara se ajusta a la caja de la pieza en cada orientación (mínimo 2.2 radios: de punta, más
  cerca la perspectiva la deforma). **Rendimiento**: dibuja solo si algo cambia, no gira fuera de pantalla,
  resolución ≤ 1.5×. 60 fps en la prueba (no medido en el i3 / HD 4000 del autor).
- **Resaltes por paso** (tabla `RESALTE`): presentación, no contenido. Los rótulos usan las palabras de la teoría
  de la guía ("A₀ · área inicial", "L₀ · longitud inicial"). El estiramiento es del 12 % de la zona calibrada y
  dice "exagerado": el ΔL real (0.2 %) no se vería.
- **Prueba**: con una probeta genérica generada en el scratchpad (no es del autor), registrada un momento como P3 y
  retirada después. `piezas/` queda solo con `indice.js` vacío. **No se probó con doble clic (`file://`)**.

## 27-nov-2026 · Carpeta autosuficiente (para subirla sola a internet)
- **Assets copiados (no movidos) dentro de la carpeta**: `img/` (7 fotos), `logos/` (2), `videos/` (4) y `frames/`
  (511). Total ≈ 146 MB (146,050,810 bytes). Las carpetas originales de la raíz no se tocaron y siguen siendo la fuente.
- **Rutas**: `ASSETS_BASE` pasó de `'../'` a `''` (`js/core/config.js`); `data/assets.js` → `carpetas` apunta a
  `img`, `logos`, `videos`; la secuencia de `data/transiciones.js` usa `carpeta: 'frames'`; el favicon de
  `index.html` es `logos/CECyT17-Sin-Fondo.png`. `scripts/escanear-assets.js` ahora escanea las carpetas internas.
- **Solo lo que se usa**: no se copiaron `foto-frontal-hangar.png` (el hangar usa la `-1`), `CECyT17.png` (solo era
  respaldo si faltaba la versión sin fondo en `data/assets.js`; nunca se cargaba), ni los videos
  `Transición-Principa-de-WEB`, `…superior-a-panoramica-izquierda` y `…panoramica-izquierda-a-panoramica-derecha`
  (ninguna transición los nombra). Se quitaron de `data/assets.js`. De `HTML-Electronica/` no se usaba nada
  (el lab ya vive en `lab/`).
- **Sí se copiaron** `foto-superior-instalaciones.jpg` y `foto-panoramica-lado-derecho.png` aunque esas vistas
  reposan sobre frames: son el respaldo si un frame falla al cargar (`img.onerror` en `js/ui/stage.js`), algo más
  probable en internet que en local.
- **Videos 2 y 3 sin el acento grave**: las copias se llaman `…-edificio-2.mp4` y `…-edificio-3.mp4` (un `` ` `` en
  una URL es frágil en servidores web). Así también coinciden con lo que generaría el escáner.
- **Prueba**: servidor local que sirve SOLO `Archivo-De-La-PáginaW/` como raíz (como un hosting): fotos, logos,
  favicon y los 511 frames respondieron 200; los 4 videos, 200 con HEAD; ninguna petición fuera del sitio salvo
  Google Fonts. No se probó en un hosting real ni con doble clic (`file://`).
- Quedan menciones a `Frames-Transicion-Principal`, `Imágenes`, etc. solo en comentarios (de dónde salió cada copia)
  y en el comentario histórico de `index.html` sobre `HTML-Electronica/index.html`: no son rutas.

## 28-nov-2026 · Asistente (ventanilla del avión) con buscador local

Pedido del autor: base de conocimiento, mapa de ubicaciones, banco de preguntas, buscador local, memoria de la visita,
ventanilla flotante, registro de preguntas, punto de conexión para IA y pruebas. Todo en `asistente/` (README propio).
El autor aprobó estas recomendaciones antes de empezar:

- **Datos en `.js`, no en `.json`**: con doble clic (`file://`) el navegador bloquea leer `.json` y la regla dura
  prohíbe `fetch()`. Cada archivo es JSON estricto dentro de `window.BID_DATA.asistente.… = …`.
- **Una sola carpeta nueva, `asistente/`**, con subcarpetas en español (`datos/`, `buscador/`, `ventanilla/`,
  `documentacion/`…), como `lab/`. Nombres en español por petición expresa del autor (la convención general de
  CLAUDE.md es inglés/camelCase donde no hay nombre definido). Así no conviven `data/` y `datos/` en la raíz.
- **README**: `asistente/README.md` (sí se sube) + una sección en el `README.md` local.
- **Respaldos**: `respaldos/2026-11-28/` con los archivos editados (`index.html`, `js/core/config.js`,
  `css/tokens.css`, `data/slots.js`, `README.md`, `DECISIONES.md`, `TODO.md`, `CLAUDE.md`). Excluida de git con un
  `.gitignore` nuevo (la página no tenía).
- **`guiarA()` resalta, no abre** (`GUIA_MODO: 'resaltar'`; `'abrir'` también funciona): salta a la escena final
  (sin scroll suave: no decodifica cientos de frames en el i3), hace pulsar el punto dos veces y lo enfoca.
  Usa solo la máquina de estados y los botones existentes (`INTRO_REOPEN`, `#building-close`): no cambia la lógica
  del recorrido. SCAAAM la reemplaza con `BID.asistente.guia.reemplazar(fn)`.
- **Ícono de avión**: SVG en línea dibujado en `ventanilla.js` (sin archivo externo).
- **Celular**: la página sigue siendo solo escritorio ("Versión móvil próximamente"), pero la ventanilla sí se
  adapta (ancho completo, bajo el encabezado, texto de 17 px para que no haga zoom).

Decisiones de implementación:
- Se reutilizó el slot existente: botón `#chatbot-fab` y flag `CHATBOT` (ahora `true`). Cambios fuera de
  `asistente/`: 1 `<link>` y 4 `<script>` en `index.html`, la etiqueta del botón, el flag, 2 tokens nuevos
  (`--peso-negrita: 700` para las preguntas sugeridas y `--z-ventanilla: 36`) y la entrada del slot.
- **Carga diferida**: al arrancar solo se cargan 4 archivos pequeños (configuración, cargador, guía, ventanilla);
  datos y buscador (13 archivos) se piden al abrir la ventanilla o al pasar el cursor sobre el avión.
- **Sin texto duplicado**: las entradas de la página (Reto, Justificación…) y de los edificios importan su texto de
  `data/contenido.js` y `data/edificios.js` (`"importar"`): si la página cambia, la respuesta cambia.
- **Temas compartidos** (Pitágoras, identidades y logaritmos aparecen en dos guías): una sola entrada con su
  ubicación principal (Edificio 2) y `tambien_en: ["edificio-3"]`, en lugar de dos entradas duplicadas.
- Campos opcionales nuevos en el conocimiento (`resumen`, `ejemplo`, `tambien_en`, `relacionados`, `importar`):
  hacen falta para "explícamelo más fácil", "dame un ejemplo" y "temas relacionados" sin inventar. Solo se llenaron
  donde la guía tiene ese texto; donde no, el asistente dice que no tiene un ejemplo guardado.
- **Puntaje**: cobertura de la pregunta (palabras clave, título, sinónimos, contenido con pesos) + parecido con una
  frase de la entrada. Tolerancia a errores: distancia de edición (con transposición) y trigramas; los números
  solo valen si son iguales ("edificio 2" ≠ "edificio 3"). `COBERTURA_MIN` evita responder por una sola palabra
  común ("¿cuál es el objetivo del proyecto?" ya no responde el Reto).
- **Orden** (pedido del autor): banco → base general → "no tengo esa información" + temas disponibles + registro.
  Única excepción: una coincidencia débil del banco (< `BANCO_SEGURO`) cede ante una claramente mejor de la base
  general (`MARGEN_CONOCIMIENTO`).
- **IA**: `asistente/respuesta/ia.js` deja el diseño por adaptadores y el punto exacto en `responder()`, apagado.
  Conectar una IA externa contradice hoy la regla dura de CLAUDE.md ("PROHIBIDO… API externa"): el autor tendrá
  que cambiar esa regla primero.
- El registro (`localStorage`) y la rotación (`localStorage`) no guardan datos personales; la memoria de la visita
  va en `sessionStorage` y se borra al cerrar la pestaña.
- Skills de diseño: no se cargaron en esta entrega; la ventanilla usa solo los tokens existentes (mismo material,
  guinda y Manrope que el panel de edificio). `/web-design-guidelines` no está disponible en esta sesión.
- Datos faltantes (no inventados): sección Objetivo vacía (la ubicación `objetivo` lleva a Información), materias del
  Edificio 1, ejemplos resueltos del ensayo de tensión (están dentro del JavaScript de la guía, no como texto).
- **Prueba**: `asistente/pruebas/pruebas.html`, 53 casos: 48/53 en la primera corrida, 53/53 tras corregir (detalle
  en `asistente/documentacion/PRUEBAS.md`). La ventanilla, `guiarA` y el celular se probaron con servidor local; no
  con doble clic.

## 29-nov-2026 · Ajustes del asistente pedidos por el autor
- **Preguntas sugeridas**: desaparecen en cuanto se hace la primera pregunta (tocándola o escribiendo) para dejar
  espacio a la respuesta; la próxima vez que se abre la ventanilla salen otras 3 (la rotación se conserva).
- **Ventanilla más grande**: hasta 32rem de ancho (antes 24rem) y alto fijo de casi todo el espacio bajo el
  encabezado (hasta 48rem); texto a `--t-body` (17 px) en vez de `--t-small`.
- **El avión ya no se mueve**: siempre esquina inferior derecha. Antes subía sobre la fila de tarjetas en la escena
  final y, como el estado sigue siendo HOTSPOTS al bajar a Información, se quedaba a media pantalla; y con un
  edificio abierto se recorría a la izquierda del panel. Ahora es al revés: lo de abajo le deja espacio
  (desde `asistente/ventanilla/ventanilla.css`, sin tocar `css/tour.css` ni `css/panels.css`):
  la fila de edificios (`.dock`) termina antes del botón en HOTSPOTS, y el panel de edificio termina arriba de él.
- Respaldos en `respaldos/2026-11-29/`. Probado con servidor local (posición del avión al inicio, a la mitad, en la
  escena final, al final de la página y con un edificio abierto: siempre 30 px del borde inferior).

## 29-nov-2026 · Asistente: contexto de la conversación (sin IA)
Pedido del autor tras pruebas reales: (1) repetía "¿quieres que te guíe?" en cada mensaje; (2) tras hablar del
simulador, "¿qué es una resistencia?" contestaba el módulo de Young; (3) palabras ambiguas; (4) respuestas de otra
materia después de aclarar. Todo con reglas y datos editables; sin IA ni APIs.
- **Dominios** (`asistente/datos/dominios.js`): matemáticas, electrónica (incluye el simulador), materiales
  aeronáuticos, proyecto y plantel. Cada entrada de `conocimiento.js` y `preguntas_base.js` tiene ahora el campo
  `"dominio"` (en las 52 que había y en la nueva `sim-resistencia`). El simulador NO es un dominio aparte: si lo fuera, "resistencia" después de
  hablar del simulador no coincidiría con la opción "electrónica".
- **Dominio activo vs. fijado**: el activo (la última respuesta clara) solo da prioridad (+0.1 para ordenar; el
  umbral se compara contra el puntaje real, así el bono nunca vuelve válida una coincidencia débil). El fijado
  (cuando el alumno elige o corrige) filtra duro. Se sale del fijado solo con un cambio claro de tema: la pregunta
  nombra otro dominio o coincide ≥ 0.75 con otro dominio y con nada del fijado.
- **Puntaje mínimo**: se reutilizan `UMBRAL_BANCO` / `UMBRAL_CONOCIMIENTO` también dentro del dominio (no se creó
  un tercer umbral para no tener dos números que significan lo mismo).
- **Palabras ambiguas activas**: resistencia, potencia, pendiente, laboratorio (las únicas con contenido en dos
  dominios). Escritas pero apagadas (`activo: false`): tensión, carga, módulo, función, corriente, campo, grado,
  ley; "esfuerzo" no se agregó porque en la base solo existe en materiales. Preguntar por una palabra cuyo otro
  significado no está en la base terminaría siempre en "no tengo esa información".
- **Orden para resolver una ambigua**: dominio nombrado en la pregunta > vocabulario de la pregunta (`senales`) >
  dominio de la conversación > preguntar con botones.
- **Detección de dominio sin sinónimos**: `lexico.js` convierte "electrónica", "laboratorio" y "circuitos" en
  "simulador" (así estaba y no se tocó para no romper los casos); la detección de dominio lee el texto antes de ese
  reemplazo. La tolerancia a errores ahí no acepta palabras más cortas que la forma ("materia" ≠ "material").
- **Entrada nueva `sim-resistencia`**: no había ninguna sobre la resistencia eléctrica. El texto sale de la ficha
  del laboratorio (`lab/catalogo/fichas/basicos.js`); no se inventó nada. En materiales aeronáuticos "resistencia"
  responde con el ensayo de tensión (es lo único que la base tiene).
- **Guía**: aviso único (`guideNoticeShown`) en la primera respuesta con contenido o, a más tardar, en el 2.º
  mensaje. "¿Quieres que te guíe?" solo si se pregunta por un lugar o si el lugar no se había ofrecido; un "No"
  (botón o escrito) lo saca hasta que se pregunte "¿dónde está…?". "Sí"/"no" escritos también se entienden.
- **Sin respuesta en un dominio**: "No tengo esa información sobre «X» en Y" + 2-3 temas del mismo dominio + aviso de
  que se conectará una IA (textos en `datos/textos.js`). Se registran en el registro de preguntas con su dominio.
- **Corrección** ("no, me refería a…", "la de…"): vuelve a contestar la última pregunta que se buscó (con o sin
  respuesta), solo en el dominio elegido. Frases en `dominios.js → correcciones`; solo cuentan si nombran un dominio.
- **Corregido de paso**: "Te llevo a el Hangar" → "al" (contracción en `buscador.plantilla`).
- Respaldos: `respaldos/2026-11-29/asistente/` (código) y `respaldos/2026-11-29/contexto-asistente/` (README,
  DECISIONES, TODO). **Error mío**: al respaldar copié sobre `respaldos/2026-11-29/asistente/ventanilla/` la copia
  que otra sesión de ese día había dejado a las 20:09 (antes de su edición de las 20:10); ese respaldo anterior
  de `ventanilla.js`/`ventanilla.css` se perdió.

## Sesión 30-nov-2026 · Carrusel 3D de características
- Base: el código del carrusel que entregó el autor (`carrusel-3d.html`, misma geometría: tarjetas apiladas en
  una celda, `rotateY(i × 1turn/n)` + `translateZ` con `tan()`, máscara en los bordes, pausa con el cursor).
- **Descartado del original**: las imágenes de picsum.photos (regla: ninguna URL externa salvo Google Fonts) y el
  fondo crema y el `h1` propio (la hoja ya es blanca y la página ya tiene su `h1`). Se usan las 7 fotos de `img/`;
  como hay 8 características, la foto del hangar se repite (Electrónica y Materiales Aeronáuticos están ahí).
- Textos de las tarjetas: tomados de lo que la página ya tiene (`data/edificios.js`, `data/modulos.js`, asistente).
- **Cambios para leer**: el original solo tenía fotos; aquí cada tarjeta lleva título y una línea. Como la
  perspectiva encoge las tarjetas del fondo a ~60 %, todo el carrusel va a `--carrusel-escala: 1.5rem` para que el
  texto quede ≥ 13 px en pantalla. El orden se lee de izquierda a derecha (ángulo con signo negativo).
- **Movimiento** (`/emil-design-eng`): giro lineal continuo de 40 s (30 s en el original), solo `transform`; corre
  únicamente con la sección en pantalla (IntersectionObserver) para no gastar GPU en este equipo.
- **Accesibilidad** (`/impeccable`): botón Pausar / Reanudar (`aria-pressed`; WCAG 2.2.2, algo que se mueve más de
  5 s necesita pausa); lista `ul/li` con `h3` por tarjeta; fotos decorativas (`alt=""`); con movimiento reducido,
  cuadrícula plana.
- `.caract__escena` usa `overflow: hidden`, pero no es ancestro del stage: no rompe el sticky.
- Respaldo: `respaldos/2026-11-30/`. Probado con servidor local a 1366×768 (no con `file://`).
- **Fotos del autor (30-nov-2026, más tarde)**: el carrusel pasó a 7 tarjetas con las capturas y títulos que
  entregó el autor, en su orden: Microlearning, Asistente virtual, Realidad virtual, Recursos interactivos,
  Infografías dinámicas, Videotutoriales y Ejercicios resueltos (`img/carrusel-*.png`, registradas a mano en
  `data/assets.js`). Sin texto bajo el título: el autor decidió dejar solo títulos.
  Campo nuevo opcional `encuadre` (object-position) para que las capturas con texto muestren su parte de arriba.
  Nota: la captura de "Realidad virtual" muestra una ficha de Realidad Aumentada; se dejó el título que pidió el autor.
  Infografías (225×338) y Videotutoriales (206×114) son muy chicas y se ven borrosas a ~420 px: pedir versiones más grandes.
  Respaldos: `respaldos/2026-11-30/data/assets.js` y `contenido-carrusel-v1.js`.

## Sesión 30-nov-2026 · Sección "Deserción"
- Base: `seccion-desercion.html` del autor. No se pegó tal cual: se volvió una sección de datos
  (`desercion` en `data/contenido.js`) + `js/ui/dropout-section.js` + `css/desercion.css`.
- **Lugar**: entre la banda de edificios y el carrusel, para leerse como historia: problema (9 de cada 100) →
  patrón de las empresas (necesidad → experiencia) → la biblioteca hace lo mismo → carrusel con esas experiencias.
- **Contenido**: la cifra (9 de 100), las empresas y sus frases son las del autor, sin cambios. Lo nuevo sale de
  la propia página: las tres necesidades son las de la Justificación y las experiencias son los títulos del
  carrusel. "Casi 1 de cada 10 estudiantes" es la misma cifra dicha de otra forma. Fuente de la cifra: `// PENDIENTE`
  (vacía, no se muestra).
- **Gráficas** (`/design-taste-frontend`): se conservan las tres del original (pictograma, dona y barra) pero con la
  paleta de la página: guinda para el dato y gris claro para el resto (`--grafica-dato`, `--grafica-base`). Se
  descartaron los colores naranja/verde del original y los colores de marca de Netflix/Spotify/Uber (regla: solo
  negro, blanco y guinda); las empresas van como columnas numeradas sobre filete, igual que los pasos 01-02-03.
  Las cifras salen de `total` y `desertan` (no hay números escritos a mano en el código).
- **Movimiento** (`/emil-design-eng`): las gráficas se llenan una vez al entrar (dona y barra 1.2 s ease-out, los
  9 puntos con escalón de 50 ms), usando la aparición de `js/ui/reveal.js`; `@property --pct` permite animar la dona
  con transición. Movimiento reducido: llenas desde el principio.
- **Accesibilidad** (`/impeccable`): cada gráfica es `figure` + `figcaption` con `role="img"` y `aria-label` con la
  cifra; los puntos y segmentos son decorativos. El patrón "Necesidad → Experiencia" lleva su frase completa para
  lectores de pantalla.
- Respaldo: `respaldos/2026-11-30/antes-desercion/`. Probado con servidor local a 1366×768 (no con `file://`).
