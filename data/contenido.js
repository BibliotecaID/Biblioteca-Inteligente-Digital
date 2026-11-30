/* Textos de la página. Todo el contenido es dato: agregar una sección = agregar un objeto a "secciones".
   Sección: { id, titulo, estilo?, texto | items: [ { subtitulo, texto | lista: [] } ] }
     estilo: 'paso'   → tarjeta numerada (01, 02, 03…), en el orden de la lista
             (omitido) → bloque normal
   Una sección sin texto ni items con contenido NO se muestra. */
window.BID_DATA = window.BID_DATA || {};

window.BID_DATA.contenido = {
  /*   = espacio de no separación: "CECyT 17" nunca se parte en dos renglones. */
  proyecto: {
    nombre: 'Biblioteca Inteligente Digital',
    subtitulo: 'CECyT 17 · IPN · León, Guanajuato',
    corto: 'CECyT 17 · IPN',
    destino: 'CECyT 17',
    pie: 'IPN · CECyT 17 · León, Guanajuato'
  },

  /* entrada: párrafo corto bajo el título ('' = no se muestra).
     vista:   id de una vista de data/transiciones.js; su imagen acompaña al título ('' = sin imagen). */
  informacion: {
    etiqueta: 'Información',
    titulo: 'Acerca del proyecto',
    entrada: '', // PENDIENTE: párrafo de entrada de la sección
    vista: 'panoramica-izquierda'
  },

  /* Sección "Deserción": por qué existe la biblioteca (js/ui/dropout-section.js, css/desercion.css).
     Va entre los edificios y el carrusel: problema → patrón de las empresas → respuesta de la biblioteca.
     Cifras: las entregó el autor (30-nov-2026, seccion-desercion.html). Las gráficas se calculan de
     "total" y "desertan"; cambiar esos dos números actualiza las tres.
     fuente: de dónde sale la cifra ('' = no se muestra). */
  desercion: {
    titulo: 'La deserción estudiantil en números',
    entrada: 'De cada 100 estudiantes, 9 desertan: en total, un 9 %. Cada punto es una persona que dejó de estudiar y una oportunidad para crear experiencias que la mantengan dentro.',
    total: 100,
    desertan: 9,
    fuente: '', // PENDIENTE: fuente de la cifra (institución y año)

    empresas: {
      titulo: 'Lo que tienen en común las empresas más exitosas',
      entrada: 'Identifican una necesidad y crean una experiencia que la resuelve.',
      items: [
        { nombre: 'Netflix', texto: 'Transformó la manera en que vemos contenido.' },
        { nombre: 'Spotify', texto: 'Cambió la forma en que escuchamos música.' },
        { nombre: 'Uber', texto: 'Revolucionó la movilidad.' }
      ]
    },

    /* Necesidades: las de la Justificación (secciones → justificacion); experiencias: títulos del carrusel. */
    biblioteca: {
      titulo: 'La Biblioteca hace lo mismo con las matemáticas',
      items: [
        { necesidad: 'Visualizar conceptos complejos', experiencias: ['Realidad virtual', 'Infografías dinámicas'] },
        { necesidad: 'Favorecer el aprendizaje autónomo', experiencias: ['Microlearning', 'Videotutoriales', 'Asistente virtual'] },
        { necesidad: 'Relacionar las matemáticas con problemas reales', experiencias: ['Ejercicios resueltos', 'Recursos interactivos'] }
      ]
    }
  },

  /* Carrusel 3D de características, al final de la hoja (js/ui/feature-carousel.js).
     items: { id, titulo, texto, imagen, encuadre? }
       imagen   = nombre base de data/assets.js (imagenes); fotos que entregó el autor el 30-nov-2026 (img/carrusel-*).
       texto    = línea bajo el título ('' = solo título; el autor decidió solo títulos, 30-nov-2026).
       encuadre = qué parte de la foto se ve si no cabe completa ('top', 'center'…; omitido = centro).
     El orden de la lista es el orden en que aparecen. Agregar una = agregar un objeto. Sin items, no se muestra. */
  caracteristicas: {
    titulo: 'Qué hay en la biblioteca',
    items: [
      { id: 'microlearning', titulo: 'Microlearning', texto: '', imagen: 'carrusel-microlearning' },
      { id: 'asistente-virtual', titulo: 'Asistente virtual', texto: '', imagen: 'carrusel-asistente-virtual', encuadre: 'top' },
      { id: 'realidad-virtual', titulo: 'Realidad virtual', texto: '', imagen: 'carrusel-realidad-virtual', encuadre: 'top' },
      { id: 'recursos-interactivos', titulo: 'Recursos interactivos', texto: '', imagen: 'carrusel-recursos-interactivos' },
      { id: 'infografias-dinamicas', titulo: 'Infografías dinámicas', texto: '', imagen: 'carrusel-infografias-dinamicas', encuadre: 'top' },
      { id: 'videotutoriales', titulo: 'Videotutoriales', texto: '', imagen: 'carrusel-videotutoriales' },
      { id: 'ejercicios-resueltos', titulo: 'Ejercicios resueltos', texto: '', imagen: 'carrusel-ejercicios-resueltos', encuadre: 'top' }
    ]
  },

  secciones: [
    {
      id: 'reto',
      titulo: 'Reto',
      estilo: 'paso',
      texto: 'Diseñar e implementar una Biblioteca Inteligente Digital de Matemáticas que integre realidad aumentada, realidad virtual, inteligencia artificial, infografías, videotutoriales, ejercicios resueltos paso a paso y aplicaciones reales para mejorar la comprensión del cálculo integral y su relación con otras disciplinas.'
    },
    {
      id: 'justificacion',
      titulo: 'Justificación',
      estilo: 'paso',
      texto: 'Las matemáticas continúan representando una de las principales áreas de dificultad en el nivel medio superior. La incorporación de tecnologías emergentes permite visualizar conceptos complejos, favorecer el aprendizaje autónomo, desarrollar competencias digitales y relacionar las matemáticas con problemas reales de la industria aeronáutica, la física y la química.'
    },
    {
      id: 'impacto-social',
      titulo: 'Impacto social',
      estilo: 'paso',
      texto: 'Incrementar el desempeño académico, reducir índices de reprobación, fortalecer habilidades digitales, fomentar la inclusión educativa mediante recursos accesibles y generar materiales permanentes para beneficio de generaciones futuras del plantel.'
    },
    {
      id: 'vinculacion',
      titulo: 'Vinculación',
      items: [
        {
          subtitulo: 'Interna',
          lista: ['Biblioteca Escolar', 'Academia de Matemáticas', 'Academia de Ciencias Básicas', 'Academia de Tecnología Aeronáutica', 'Campus Virtual']
        },
        {
          subtitulo: 'Externa',
          texto: 'instituciones de educación superior, empresas aeronáuticas, desarrolladores de software educativo y comunidades STEM.'
        }
      ]
    },
    {
      id: 'socializacion',
      titulo: 'Socialización',
      texto: 'Presentación del proyecto durante actividades académicas, ferias de ciencia, redes sociales en el plantel y en actividades de divulgación para estudiantes de semestres inferiores.'
    },
    {
      id: 'difusion',
      titulo: 'Difusión',
      texto: 'Página web institucional, Campus Virtual, redes sociales oficiales, Feria de Proyectos Aula, carteles digitales y videos promocionales.'
    },
    {
      id: 'evidencia-integradora',
      titulo: 'Evidencia integradora',
      texto: 'Biblioteca Inteligente Digital de Matemáticas funcional con repositorio de recursos multimedia, experiencias de RA y RV, chatbot académico, videotutoriales, infografías, ejercicios resueltos y aplicaciones contextualizadas.'
    },

    /* Secciones creadas y vacías: aparecen solas en cuanto tengan texto. */
    { id: 'objetivo', titulo: 'Objetivo', texto: '' }, // PENDIENTE
    { id: 'mision', titulo: 'Misión', texto: '' }, // PENDIENTE
    { id: 'vision', titulo: 'Visión', texto: '' }, // PENDIENTE
    { id: 'quien-hizo-la-pagina', titulo: 'Quién hizo la página', texto: '' }, // PENDIENTE
    { id: 'colaboradores', titulo: 'Colaboradores', texto: '' } // PENDIENTE
  ]
};
