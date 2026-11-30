# Roadmap (la base queda abierta; nada aquí está "terminado")

## Primero: probar y calibrar
- [ ] Abrir `index.html` **con doble clic** y revisar el flujo completo (intro → recorrido por frames → puntos →
      edificio 3 → información). El 16-nov-2026 se probó con un servidor local temporal, no con `file://`.
- [x] Recorrido principal con la secuencia de 511 frames controlada por scroll (16-nov-2026).
- [x] Calibrar los 4 puntos sobre el último frame (16-nov-2026). Ajuste fino: `?debug=1` + `hotspot` en `data/edificios.js`.
- [ ] Confirmar el rótulo de la vista final ("Panorámica del plantel", `data/transiciones.js` → `vistas`).
- [ ] Probar el recorrido en el equipo donde se va a presentar: si se ve entrecortado, exportar los frames a
      1280×720 (ajustar `ancho`/`alto` en `secuencias`) o subir `SCROLL_LENGTH_VH`.
- [x] Carpeta autosuficiente para subirla a internet (27-nov-2026): assets copiados a `img/`, `logos/`, `videos/`
      y `frames/`; los 3 videos que ya no se usan no se copiaron y salieron de `data/assets.js`.
- [ ] Subir `Archivo-De-La-PáginaW/` y probarla en el hosting real (se probó sirviendo solo esta carpeta con un
      servidor local; no en internet). Revisar que el hosting acepte archivos de ~12 MB (videos) y 524 archivos de assets.
- [ ] Opcional: borrar a mano de `../Videos-Transiciones` los 3 videos que ya no se usan (la página ya no los lee).
- [ ] Verificar el guinda contra el logo del IPN (`--guinda` en `css/tokens.css`).
- [ ] Revisar cómo se ven los dos logos en el encabezado y el pie.
- [ ] Rediseño del 19-nov-2026: abrirlo con doble clic y revisar intro, recorrido, puntos, panel e información.
- [ ] Probarlo con "reducir movimiento" activado (Windows: Configuración → Accesibilidad → Efectos visuales →
      Efectos de animación: desactivado): todo debe aparecer con fundidos cortos, sin desplazamientos.
- [ ] Instalar Node (opcional) para usar `scripts/escanear-assets.js` y `node --check`.
- [ ] Laboratorio dentro de la Biblioteca (23-nov-2026): abrir `index.html` **con doble clic** → Hangar → Electrónica.
      Revisar que cargue (se probó con servidor, no con `file://`), cuánto tarda la primera vez en el equipo del autor,
      que "Volver" regrese al panel y que el circuito siga igual al volver a entrar.
- [ ] Decidir si el subtítulo del lab ("Biblioteca Inteligente Digital", junto a su título) se cambia dentro de la
      Biblioteca (por ejemplo por "Hangar · Electrónica"); está en `lab/idiomas/es.js` → `ui.subtitulo`.

- [ ] Guías de matemáticas (23-nov-2026): abrir `index.html` **con doble clic** → Edificio 2 → Geometría Analítica y
      Cálculo Diferencial; Edificio 3 → Cálculo Integral. Revisar que la guía se vea dentro del marco (se probó con
      servidor, no con `file://`) y que "Volver" regrese al panel. También abrir cada `materias/*.html` con doble clic.
- [ ] Escape rooms (23-nov-2026): con doble clic en `index.html` → Edificio 2 → cada materia → sección "Escape room"
      → "Entrar al escape room" → jugar → "Volver a las materias" → reabrir la materia (debe verse la guía). Se probó
      con servidor, no con `file://`. También abrir cada `materias/escape-rooms/*.html` con doble clic.
- [ ] Decidir con el autor si se corrige en el escape room de Cálculo Diferencial la frase final "…y **geometría
      analítica** para proteger la fauna" (la pantalla de victoria es la misma en ambos). No se tocó: pidió no
      modificar los archivos.
- [ ] Cálculo Diferencial por temas (25-nov-2026): con doble clic en `index.html` → Edificio 2 → desplegar Cálculo
      Diferencial → abrir los 5 temas y volver. Se probó con servidor, no con `file://`. También abrir con doble clic
      cada `materias/calculo-diferencial/*.html`.
- [ ] Decidir si Geometría Analítica se queda con un solo candado en "Desbloquea la caja" (guia.html solo trae uno
      de Pitágoras) o si el autor agrega más preguntas de sus temas.

## Contenido pendiente (solo datos)
- [ ] `explicacion` de cada edificio y del hangar.
- [ ] Materias de cada edificio (`materias: []`). Hechas el 23-nov-2026: Geometría Analítica y Cálculo Diferencial
      (Edificio 2), Cálculo Integral (Edificio 3). Faltan las demás y todo el Edificio 1.
      Cada materia nueva lleva `semestre: n` para caer en su sección del panel (1.er … 6.º semestre).
- [ ] Probar con doble clic (`file://`) el panel por semestres (probado el 23-nov-2026 solo con servidor local).
- [ ] Objetivo, Misión, Visión, Quién hizo la página, Colaboradores (`data/contenido.js`).

## Videos
Videos de acercamiento (integrados el 22-nov-2026, los 4 puntos activos):
- [x] Edificio 1, 2, 3 y hangar: en `data/assets.js`, `activo: true`, precarga al llegar a la escena final.
- [ ] Revisar con doble clic que el último fotograma de cada video coincide con su foto frontal (se probó por
      tiempos, no a ojo). Ojo: las fotos de los edificios son 1376×768 y los videos 1280×720 (casi la misma
      proporción; el recorte puede variar ~0,4 %). La del hangar es 1672×941.
- [x] Velocidad de los acercamientos: 1.5× (`VIDEO_PLAYBACK_RATE`), confirmada por el autor.
- [ ] Confirmar cuánto antes entra el panel lateral (`PANEL_BEFORE_VIDEO_END_MS: 2500` en `js/core/config.js`;
      el autor pidió "que entre antes" que 1200 ms).
- [ ] Opcional: renombrar los videos de los edificios 2 y 3 sin el acento grave (`` ` ``) antes de `.mp4` y
      actualizar `data/assets.js`.
- [ ] Decidir si `Imágenes/foto-frontal-hangar.png` (la anterior) se sigue usando; hoy el hangar usa `foto-frontal-hangar-1.png`
      (27-nov-2026: no se copió a `img/` ni está en `data/assets.js`).

Otros:
- [ ] Regreso con X (opcionales): `video-transicion-edificio-1-a-panoramica-derecha` / `edificio-2` / `edificio-3` / `hangar-a-panoramica-derecha`
- [ ] Reservados: `video-transicion-edificio-{1,2,3}-a-salon`, `video-transicion-salon-a-edificio-{1,2,3}`

## Slots (detalle en `data/slots.js`)
- [ ] Pasillo al salón (`CORRIDOR_TRANSITION`, `transicionSalon`, botón "Comenzar").
- [ ] Subpágina de selección de materia (`CLASSROOM_PANEL`, `#classroom-panel`).
- [ ] Página vertical por materia: temas, PDFs, infografías, guías, ejercicios (`SUBJECT_PAGE`, `#subject-page`).
- [ ] Espiral de archivos giratoria (`[data-slot="espiral-archivos"]`).
- [x] Hangar: materia "Electrónica" con el laboratorio de electrónica virtual (`SUBJECT_MODULE`, 23-nov-2026).
- [ ] Hangar: hidráulica, superficies móviles y simulador 3D (cada uno puede ser otro módulo: README "Agregar un
      módulo de materia").
- [ ] Laboratorio: pendientes propios en `lab/TODO.md` (OLED por SPI, MCP23017, transitorios, más lecciones…).
- [ ] Más materias y áreas.
- [x] Asistente con buscador local (`CHATBOT: true`, `#chatbot-fab`, carpeta `asistente/`) · 28-nov-2026.

## Asistente (ventanilla del avión) · 28-nov-2026
- [ ] Reemplazar las 15 preguntas de ejemplo de `asistente/datos/preguntas_base.js` por las definitivas.
- [ ] Revisar `exportarPreguntas()` cada cierto tiempo y convertir las "sin respuesta" en preguntas base.
- [ ] Reglamentos e información escolar: crear `asistente/datos/reglamentos.js` / `informacion_escolar.js`
      (origen `reglamento` / `escolar`) y agregarlos a `SCRIPTS_DIFERIDOS`.
- [ ] Cuando se escriba la sección Objetivo (`data/contenido.js`): entrada `pag-objetivo` en `conocimiento.js`
      con `importar` (igual que `pag-reto`) y descripción en la ubicación `objetivo`.
- [ ] Débiles en las pruebas: "derivada de x al cuadrado" (sin respuesta) y "qué es un LED" (responde la lista de
      lecciones). Se mejoran con datos: sinónimos o una entrada propia por concepto.
- [ ] Probar con doble clic (`file://`): probado solo con servidor local.
- [ ] SCAAAM: `BID.asistente.guia.reemplazar(fn)` (ver `asistente/guia/guiar.js`).
- [ ] IA gratuita de respaldo: `asistente/respuesta/ia.js` (requiere cambiar antes la regla de CLAUDE.md que prohíbe APIs externas).
- [ ] Contexto (29-nov-2026): "¿qué es la tensión?" con electrónica activa contesta esfuerzo (materiales). Para
      resolverlo hace falta una entrada de electrónica que hable de "tensión = voltaje" y activar `tension` en
      `asistente/datos/dominios.js` (y revisar el grupo de sinónimos "esfuerzo, sigma, tension" de `lexico.js`).
- [ ] Contexto: al agregar contenido de un segundo dominio para carga, módulo, función, corriente, campo, grado o
      ley, cambiar su `activo` a `true` en `dominios.js` (la validación avisa si una opción no tiene contenido).
- [ ] Contexto: "resistencia de materiales" responde con el ensayo de tensión; no hay entrada propia sobre la
      resistencia de un material (dato pendiente del autor).
- [ ] Contexto: el grupo de sinónimos "simulador" de `lexico.js` (electrónica, laboratorio, circuitos, arduino…)
      mezcla el lugar con la materia ("circuito" se busca como "simulador"); revisar si estorba al agregar más
      entradas de electrónica (no se tocó para no romper los casos que pasan).
- [ ] Módulos RA y RV (`RA`, `RV`, `#modulo-ra`, `#modulo-rv`).
- [ ] Botón "Saltar intro" (`SKIP_INTRO_BUTTON`; ya funciona al encender el flag).
- [ ] Contador de visitas (`COUNTER`; necesita backend).
- [ ] Enrutamiento por hash (`HASH_ROUTING`, `BID.router.resolver`).
- [ ] Versión móvil (breakpoints declarados en `css/tokens.css`).

## Mejoras técnicas posibles
- [ ] Frames del recorrido a menor resolución (1280×720) si el equipo de presentación es lento (ver README).
- [ ] Tipografía definitiva (hoy Manrope desde Google Fonts, pesos 400/500/600) y, si se quiere sin internet, fuente
      local. Se cambia solo en `css/tokens.css` (`--fuente`) y en el `<link>` de `index.html`.
- [ ] `informacion.etiqueta` ya no se muestra (antetítulo quitado en el rediseño): decidir si se borra el dato.
- [ ] Favicon propio a tamaño pequeño (hoy usa el PNG completo del logo).

## Materiales Aeronáuticos (Hangar) · 25-nov-2026
- [ ] Abrir `index.html` **con doble clic** → Hangar → Materiales Aeronáuticos → Ensayo de tensión; revisar la guía
      dentro del marco y "Volver". También abrir `materias/materiales-aeronauticos/ensayo-de-tension.html` solo.
- [ ] Confirmar que Electrónica es de 5.º semestre (`semestre: 5` en `data/edificios.js`).
- [x] Fase 2: visor 3D propio y convertidor (25-nov-2026).
- [ ] Exportar de Fusion la probeta del P3 (titanio) en STL binario, en mm, y convertirla (README → Materiales Aeronáuticos).
- [ ] Con la primera pieza real: revisar en el equipo del autor que gire fluido y que la zona calibrada detectada sea la correcta.
- [ ] Aclarar el factor de seguridad del informe de titanio frente a los datos del P3 antes de mostrar sus capturas.
- [ ] Piezas pendientes: P2 (acero 4130) y P5 (probetas A y B); decidir si P4 usa la pieza de aluminio del P1.
- [ ] Decidir si el estudio de pandeo (aluminio 2024‑T3) se usa como nota extra.

## Carrusel de características (30-nov-2026)
- [ ] Abrirlo con doble clic (`file://`) en el equipo del autor y revisar que gire fluido (Intel HD 4000).
- [ ] Capturas más grandes de Infografías dinámicas y Videotutoriales (se ven borrosas); reemplazar el archivo en `img/` con el mismo nombre.
- [ ] Probarlo con "reducir movimiento" activado (debe verse como cuadrícula plana).
- [ ] Opcional: que cada tarjeta lleve a su sección o materia al hacer clic.

## Sección "Deserción" (30-nov-2026)
- [ ] Fuente de la cifra de deserción (9 de cada 100): institución y año → `desercion.fuente` en `data/contenido.js`.
- [ ] Revisar las tres necesidades y sus experiencias (`desercion.biblioteca`).
- [ ] Abrirla con doble clic (`file://`) y revisar que las gráficas se llenen al bajar.
