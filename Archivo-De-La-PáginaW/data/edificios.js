/* Edificios y hangar. Los puntos de la escena final se generan desde esta lista (no son 4 fijos).
   Campos:
     id               también es el id de su vista en data/transiciones.js y el hash reservado (#edificio-3)
     tipo             'edificio' | 'hangar'
     etiqueta         título corto
     semestres        texto de semestres ('' si no aplica)
     detalle          opcional; sustituye a "semestres" en las tarjetas y en el nombre accesible del punto
     explicacion      texto del panel ('' = no se muestra)
     activo           true = el punto se puede abrir. false = todavía no abre nada ("Próximamente" en su tarjeta).
                      (El video solo decide si la entrada es con video o con fundido.)
     hotspot          { x, y, etiqueta }
                      x, y      posición del punto en % del ÚLTIMO FRAME del recorrido (0,0 = esquina superior
                                izquierda; 100,100 = inferior derecha). Al ser % de la imagen, el punto sigue
                                a su edificio con cualquier tamaño de ventana. Calibrar con ?debug=1.
                      etiqueta  texto de la pestaña que aparece al pasar el cursor
     transicionIda    id (data/transiciones.js) del VIDEO DE ACERCAMIENTO de este punto (se reproduce al hacer clic).
     transicionRegreso  id del video de regreso con X
     transicionSalon  null hasta que exista el pasillo al salón (muestra el botón "Comenzar")
     semestresPanel   opcional; números de semestre, p. ej. [1, 2]. El panel muestra bajo "Materias" una sección
                      por semestre ("1.er semestre", "2.º semestre"…) con las materias cuyo campo semestre coincide;
                      una sección sin materias dice "Próximamente". Sin este campo (hangar) la lista es una sola.
     materias         [] de objetos:
                      { id, nombre, descripcion, semestre (número; elige la sección), temas: [ { id, nombre,
                        recursos: { videos: [], lecturas: [], ejercicios: [], infografias: [], pdfs: [] } } ] }
                      Con modulo: '<id de data/modulos.js>' la tarjeta abre ese módulo a pantalla completa
                      (estado SUBJECT_MODULE) en lugar de la página de materia.
                      Temas con modulo (materia SIN modulo): la tarjeta se despliega y muestra los temas en
                      el orden de la lista, numerados; cada uno abre su módulo. Los ids de tema no se repiten
                      en todo el archivo. */
window.BID_DATA = window.BID_DATA || {};

window.BID_DATA.edificios = [
  {
    /* Edificio izquierdo de la escena final */
    id: 'edificio-1',
    tipo: 'edificio',
    etiqueta: 'Edificio 1',
    semestres: 'Semestres 1 y 2',
    explicacion: '', // PENDIENTE: texto de explicación del edificio 1
    activo: true,
    hotspot: { x: 17, y: 36, etiqueta: 'Primero y segundo semestre' }, // x ≥ 15 para que no se corte en ventanas 4:3
    transicionIda: 'panoramica-derecha-a-edificio-1', // video de acercamiento al edificio izquierdo
    transicionRegreso: 'edificio-1-a-panoramica-derecha',
    transicionSalon: null,
    semestresPanel: [1, 2],
    materias: [] // PENDIENTE: materias de los semestres 1 y 2 (cada una con semestre: 1 o semestre: 2)
  },
  {
    /* Edificio central de la escena final */
    id: 'edificio-2',
    tipo: 'edificio',
    etiqueta: 'Edificio 2',
    semestres: 'Semestres 3 y 4',
    explicacion: '', // PENDIENTE: texto de explicación del edificio 2
    activo: true,
    hotspot: { x: 33.5, y: 36.2, etiqueta: 'Tercero y cuarto semestre' },
    transicionIda: 'panoramica-derecha-a-edificio-2', // video de acercamiento al edificio central
    transicionRegreso: 'edificio-2-a-panoramica-derecha',
    transicionSalon: null,
    semestresPanel: [3, 4],
    materias: [
      {
        /* 3.er semestre. Abre materias/geometria-analitica.html (data/modulos.js); su escape room está en
           materias/escape-rooms/EscapeRoom_Geometria_Analitica.html y se entra desde la guía. */
        id: 'geometria-analitica',
        nombre: 'Geometría Analítica',
        descripcion: 'Relaciones trigonométricas y teorema de Pitágoras, con ejemplos resueltos, minijuegos y un escape room.',
        semestre: 3,
        modulo: 'geometria-analitica',
        temas: []
      },
      {
        /* 4.º semestre. Sin "modulo" propio: la tarjeta despliega sus temas y cada tema abre su guía
           (tema.modulo → data/modulos.js). Orden = orden en que se aprenden. El escape room
           (materias/escape-rooms/EscapeRoom_Calculo_Diferencial.html) se entra desde la guía del tema 1. */
        id: 'calculo-diferencial',
        nombre: 'Cálculo Diferencial',
        descripcion: 'Del repaso de trigonometría y logaritmos al grado de las funciones, límites, derivadas y máximos y mínimos, con ejemplos resueltos y ejercicios.',
        semestre: 4,
        temas: [
          { id: 'cd-bases', nombre: 'Bases: trigonometría, identidades y logaritmos', modulo: 'calculo-diferencial' },
          { id: 'cd-grado', nombre: 'Grado de las funciones', modulo: 'calculo-diferencial-grado' },
          { id: 'cd-limites', nombre: 'Límites', modulo: 'calculo-diferencial-limites' },
          { id: 'cd-derivadas', nombre: 'Derivadas', modulo: 'calculo-diferencial-derivadas' },
          { id: 'cd-maximos-minimos', nombre: 'Máximos y mínimos', modulo: 'calculo-diferencial-maximos-minimos' }
        ]
      }
    ]
  },
  {
    /* Edificio derecho de la escena final */
    id: 'edificio-3',
    tipo: 'edificio',
    etiqueta: 'Edificio 3',
    semestres: 'Semestres 5 y 6',
    explicacion: '', // PENDIENTE: texto de explicación del edificio 3
    activo: true,
    hotspot: { x: 50, y: 36.7, etiqueta: 'Quinto y sexto semestre' },
    transicionIda: 'panoramica-derecha-a-edificio-3', // video de acercamiento al edificio derecho
    transicionRegreso: 'edificio-3-a-panoramica-derecha',
    transicionSalon: null,
    semestresPanel: [5, 6],
    materias: [ // PENDIENTE: resto de las materias de los semestres 5 y 6
      {
        /* 5.º semestre. Abre materias/calculo-integral.html (data/modulos.js) */
        id: 'calculo-integral',
        nombre: 'Cálculo Integral',
        descripcion: 'Teorema de Pitágoras, identidades trigonométricas y logaritmos, con ejemplos resueltos y minijuegos.',
        semestre: 5,
        modulo: 'calculo-integral',
        temas: []
      }
    ]
  },
  {
    /* Hangar (derecha de la escena final) */
    id: 'hangar',
    tipo: 'hangar',
    etiqueta: 'Hangar',
    semestres: 'Semestre 5',
    detalle: 'Taller de aeronáutica',
    explicacion: '', // PENDIENTE: texto de explicación del hangar
    activo: true,
    hotspot: { x: 72.8, y: 51.8, etiqueta: 'Hangar' },
    transicionIda: 'panoramica-derecha-a-hangar', // video de acercamiento al hangar
    transicionRegreso: 'hangar-a-panoramica-derecha',
    transicionSalon: null,
    /* Desde 25-nov-2026 el panel agrupa por semestre, como los edificios. Una materia sin semestre válido
       aparece en la lista única debajo de la sección. */
    semestresPanel: [5],
    materias: [
      {
        /* Abre el laboratorio de electrónica virtual (lab/) a pantalla completa: data/modulos.js.
           semestre 5: el autor indicó que las materias del hangar son de 5.º (25-nov-2026). */
        id: 'electronica',
        nombre: 'Electrónica',
        descripcion: 'Arma circuitos, prográmalos como un Arduino y aprende con lecciones guiadas.',
        semestre: 5,
        modulo: 'laboratorio-electronica',
        temas: []
      },
      {
        /* 5.º semestre. Sin "modulo" propio: la tarjeta despliega sus temas (como Cálculo Diferencial) para
           sumar temas después. Tema 1: materias/materiales-aeronauticos/ensayo-de-tension.html. */
        id: 'materiales-aeronauticos',
        nombre: 'Materiales Aeronáuticos',
        descripcion: 'Ensayo de tensión: calcula esfuerzo, deformación y módulo de Young con problemas paso a paso.',
        semestre: 5,
        temas: [
          { id: 'ma-ensayo-tension', nombre: 'Ensayo de tensión', modulo: 'materiales-ensayo-tension' }
        ]
      }
    ]
  }
];
