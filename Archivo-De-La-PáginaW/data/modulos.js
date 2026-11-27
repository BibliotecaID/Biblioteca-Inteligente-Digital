/* Módulos de materia: aplicaciones completas que abre una materia con "modulo" (data/edificios.js).
   Se muestran a pantalla completa en el estado SUBJECT_MODULE (js/ui/subject-module.js) y el botón
   "Volver" regresa al panel de materias del edificio.
   Campos:
     etiqueta     texto bajo el nombre de la materia en su tarjeta del panel
     titulo       nombre del módulo abierto (lo anuncian los lectores de pantalla)
     contenedor   id del bloque del módulo en index.html (su marcado ya está ahí, oculto)
     carpeta      carpeta del módulo, relativa a index.html, con "/" al final
     scripts      archivos de la carpeta EN ORDEN. Se cargan la primera vez que se abre la materia (el
                  recorrido no paga su peso al arrancar). El último da de alta el módulo con
                  BID.modulos.registrar(id, { iniciar, abrir, cerrar }).
   Agregar un módulo: su carpeta + su bloque en index.html (y sus CSS en <head>) + una entrada aquí +
   modulo: '<id>' en la materia. */
window.BID_DATA = window.BID_DATA || {};

window.BID_DATA.modulos = {
  'laboratorio-electronica': {
    etiqueta: 'Laboratorio virtual',
    titulo: 'Laboratorio de electrónica',
    contenedor: 'modulo-laboratorio-electronica',
    carpeta: 'lab/',
    scripts: [
      /* Núcleo */
      'js/nucleo/lab.js',
      'idiomas/es.js',
      'js/nucleo/documento.js',
      /* Catálogo: familias (cómo se ve y se comporta cada tipo) */
      'catalogo/familias/base.js',
      'catalogo/familias/modelos.js',
      'catalogo/familias/protoboard.js',
      'catalogo/familias/placa.js',
      'catalogo/familias/pasivos.js',
      'catalogo/familias/semiconductores.js',
      'catalogo/familias/fuentes.js',
      'catalogo/familias/actuadores.js',
      'catalogo/familias/modulos.js',
      'catalogo/familias/instrumentos.js',
      'catalogo/familias/logica.js',
      /* Catálogo: piezas (datos) */
      'catalogo/piezas/placas.js',
      'catalogo/piezas/componentes.js',
      'catalogo/piezas/modulos.js',
      /* Pantallas, sensores, drivers y teclados manejados por código (después de las piezas) */
      'catalogo/familias/perifericos.js',
      /* Cableado y simulación */
      'js/simulacion/red.js',
      'js/simulacion/solver.js',
      'js/simulacion/motor.js',
      /* Código propio: intérprete de Arduino */
      'js/simulacion/arduino/lexico.js',
      'js/simulacion/arduino/sintaxis.js',
      'js/simulacion/arduino/perfiles.js',
      'js/simulacion/arduino/ejecucion.js',
      'js/simulacion/arduino/api.js',
      'js/simulacion/arduino/lib-pantallas.js',
      'js/simulacion/arduino/lib-sensores.js',
      'js/simulacion/arduino/lib-motores.js',
      'js/simulacion/arduino/lib-oled.js',
      'js/simulacion/arduino/generador.js',
      'js/simulacion/arduino/programa.js',
      /* Revisión del circuito */
      'js/revision/revisor.js',
      /* Lecciones */
      'lecciones/programas.js',
      'lecciones/ejemplos-codigo.js',
      'lecciones/lecciones.js',
      'js/lecciones/motor-lecciones.js',
      /* Interfaz */
      'js/lienzo/lienzo.js',
      'js/ui/barra.js',
      'js/ui/biblioteca.js',
      'js/ui/propiedades.js',
      'js/ui/avisos.js',
      'js/ui/ficha.js',
      'js/ui/serial.js',
      'js/ui/editor-codigo.js',
      'js/ui/leccion.js',
      'js/ui/tutorial.js',
      'js/main.js',
      /* Alta en la Biblioteca (siempre al final) */
      'js/modulo.js'
    ]
  },

  /* Guías interactivas de matemáticas (Edificios 2 y 3): un HTML independiente por materia, mostrado en
     el <iframe> de su bloque. Campo extra:
       pagina   archivo de la guía dentro de "carpeta" (materias/visor-guia.js lo pone en el iframe). */
  'geometria-analitica': {
    etiqueta: 'Guía interactiva',
    titulo: 'Geometría Analítica',
    contenedor: 'modulo-geometria-analitica',
    carpeta: 'materias/',
    pagina: 'geometria-analitica.html',
    scripts: ['visor-guia.js']
  },
  'calculo-diferencial': {
    etiqueta: 'Guía interactiva',
    titulo: 'Cálculo Diferencial',
    contenedor: 'modulo-calculo-diferencial',
    carpeta: 'materias/',
    pagina: 'calculo-diferencial.html',
    scripts: ['visor-guia.js']
  },
  /* Temas 2–5 de Cálculo Diferencial (data/edificios.js → temas). Guías del autor en materias/calculo-diferencial/. */
  'calculo-diferencial-grado': {
    etiqueta: 'Guía interactiva',
    titulo: 'Grado de las funciones',
    contenedor: 'modulo-calculo-diferencial-grado',
    carpeta: 'materias/',
    pagina: 'calculo-diferencial/grado-de-las-funciones.html',
    scripts: ['visor-guia.js']
  },
  'calculo-diferencial-limites': {
    etiqueta: 'Guía interactiva',
    titulo: 'Límites',
    contenedor: 'modulo-calculo-diferencial-limites',
    carpeta: 'materias/',
    pagina: 'calculo-diferencial/limites.html',
    scripts: ['visor-guia.js']
  },
  'calculo-diferencial-derivadas': {
    etiqueta: 'Guía interactiva',
    titulo: 'Derivadas',
    contenedor: 'modulo-calculo-diferencial-derivadas',
    carpeta: 'materias/',
    pagina: 'calculo-diferencial/derivadas.html',
    scripts: ['visor-guia.js']
  },
  'calculo-diferencial-maximos-minimos': {
    etiqueta: 'Guía interactiva',
    titulo: 'Máximos y mínimos',
    contenedor: 'modulo-calculo-diferencial-maximos-minimos',
    carpeta: 'materias/',
    pagina: 'calculo-diferencial/maximos-y-minimos.html',
    scripts: ['visor-guia.js']
  },
  'calculo-integral': {
    etiqueta: 'Guía interactiva',
    titulo: 'Cálculo Integral',
    contenedor: 'modulo-calculo-integral',
    carpeta: 'materias/',
    pagina: 'calculo-integral.html',
    scripts: ['visor-guia.js']
  },
  /* Hangar · Materiales Aeronáuticos (5.º semestre), tema 1. Las piezas 3D (Fase 2) irán en
     materias/materiales-aeronauticos/piezas/ y las carga la propia guía. */
  'materiales-ensayo-tension': {
    etiqueta: 'Problemas interactivos',
    titulo: 'Ensayo de tensión',
    contenedor: 'modulo-materiales-ensayo-tension',
    carpeta: 'materias/',
    pagina: 'materiales-aeronauticos/ensayo-de-tension.html',
    scripts: ['visor-guia.js']
  }
};
