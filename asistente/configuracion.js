/* Configuración del asistente (ventanilla de preguntas). Todo lo ajustable vive aquí; los textos, preguntas,
   palabras clave y respuestas viven en asistente/datos/. Sin ES modules ni fetch: funciona con doble clic (file://).
   Se carga siempre (es pequeño). Los datos y el buscador se cargan la primera vez que se abre la ventanilla. */
(function () {
  'use strict';

  var BID = window.BID = window.BID || {};
  var A = BID.asistente = BID.asistente || {};

  A.config = {
    /* --- Confianza del buscador (0 a 1) ----------------------------------------------------------
       Más alto = más estricto (responde menos, pero se equivoca menos).
       Más bajo = más permisivo (responde más, pero puede elegir un tema equivocado). */
    UMBRAL_BANCO: 0.62,          // (a) banco de preguntas base
    UMBRAL_CONOCIMIENTO: 0.5,    // (b) base de conocimiento general
    COBERTURA_MIN: 0.55,         // parte mínima de la pregunta que la entrada debe reconocer: evita contestar
                                 // "¿cuál es el objetivo del proyecto?" solo porque dice "proyecto"
    BANCO_SEGURO: 0.85,          // desde aquí el banco gana siempre…
    MARGEN_CONOCIMIENTO: 0.05,   // …por debajo, gana la base general si la supera por este margen
    UMBRAL_SEGUIMIENTO: 0.55,    // "dame un ejemplo de X": confianza mínima para cambiar de tema a X
    SIMILITUD_PALABRA_MIN: 0.5,  // similitud de n-gramas mínima para contar una palabra mal escrita

    /* --- Ventanilla ------------------------------------------------------------------------------- */
    PREGUNTAS_VENTANILLA: 3,     // cuántas preguntas base se muestran al abrir (rotan cada vez)
    SUGERENCIAS_RELACIONADAS: 2, // temas relacionados que se ofrecen después de una respuesta
    CERRAR_AL_GUIAR: true,       // al tocar "Sí" se cierra la ventanilla para dejar ver el camino

    /* --- guiarA() ---------------------------------------------------------------------------------
       'resaltar' = baja hasta el punto o la sección y lo resalta (el alumno decide si entra).
       'abrir'    = además abre el edificio (video de acercamiento + panel).
       SCAAAM reemplazará esta función sin tocar lo demás: BID.asistente.guia.reemplazar(fn). */
    GUIA_MODO: 'resaltar',
    GUIA_RESALTE_MS: 4000,       // cuánto dura el resalte del punto o de la sección
    GUIA_ESPERA_MAX_MS: 6000,    // espera máxima a que el recorrido llegue a la escena final

    /* --- Contexto de la conversación (dominios: asistente/datos/dominios.js) ----------------------
       Dominio activo = el de la última respuesta clara (electrónica, matemáticas…). Da prioridad, no filtra.
       Dominio fijado = el que el alumno eligió o corrigió ("me refería a electrónica"): filtra duro, solo se
       busca dentro de él. Los umbrales de arriba (UMBRAL_BANCO / UMBRAL_CONOCIMIENTO) son el puntaje mínimo
       también dentro del dominio: si nada lo alcanza, "No tengo esa información sobre X en Y". */
    BONO_DOMINIO_ACTIVO: 0.1,    // se suma al puntaje de las entradas del dominio activo SOLO para ordenarlas;
                                 // para aceptar una respuesta cuenta el puntaje real (el bono no la vuelve válida)
    UMBRAL_CAMBIO_DOMINIO: 0.75, // con dominio fijado: una coincidencia así de fuerte en OTRO dominio (y ninguna
                                 // dentro) se toma como cambio claro de tema
    DOMINIO_CADUCA_TRAS: 3,      // preguntas seguidas sin respuesta tras las que se olvida el dominio activo
                                 // (no aplica al fijado; 0 = nunca caduca así)
    SEGUIMIENTO_CORTO_PALABRAS: 2, // "¿y cómo se usa?": con tan pocas palabras, si no hay respuesta directa se
                                   // intenta otra vez junto con el último tema
    SUGERENCIAS_SIN_RESPUESTA: 3,  // temas del mismo dominio que se ofrecen cuando no hay respuesta

    /* --- Oferta de guía ----------------------------------------------------------------------------
       El aviso ("Si en algún momento quieres que te guíe…") sale UNA sola vez por visita: en la primera
       respuesta con contenido o, a más tardar, en este número de mensaje. Después solo se ofrece guiar si el
       alumno pregunta por un lugar ("¿dónde está…?") o si sale un lugar que todavía no se le ofreció.
       Si dijo "No" a un lugar, ya no se le vuelve a ofrecer salvo que pregunte "¿dónde está…?". */
    GUIA_AVISO_MENSAJE_MAX: 2,

    /* --- Memoria de la visita (sessionStorage: se borra al cerrar la pestaña) --------------------- */
    MEMORIA_PREGUNTAS: 5,        // últimas preguntas que se recuerdan (con su dominio) para entender seguimientos

    /* --- Registro de preguntas (localStorage: solo en este navegador) ----------------------------- */
    REGISTRO_ACTIVO: true,
    REGISTRO_MAX: 500,           // preguntas distintas que se guardan como máximo

    /* Valores válidos del campo "origen" de la base de conocimiento. 'reglamento' y 'escolar' están
       reservados: se usarán cuando existan los reglamentos y la información escolar. */
    ORIGENES: ['matematicas', 'aeronautica', 'simulador', 'pagina', 'ubicacion', 'reglamento', 'escolar'],

    /* Claves de almacenamiento del navegador */
    CLAVES: {
      conversacion: 'bid.asistente.conversacion',
      registro: 'bid.asistente.registro',
      mostradas: 'bid.asistente.mostradas'
    },

    /* --- IA (NO conectada) --------------------------------------------------------------------------
       activa:false = solo buscador local. Para conectar una IA gratuita ver asistente/respuesta/ia.js.
       usarCuando: 'sin-respuesta' (solo cuando el buscador no encuentra nada) | 'baja-confianza'. */
    IA: { activa: false, proveedor: '', usarCuando: 'sin-respuesta' },

    /* --- Carga diferida: archivos que se piden al abrir la ventanilla por primera vez, EN ORDEN.
       Rutas relativas a index.html. Un dato nuevo = un archivo nuevo en esta lista. */
    CARPETA: 'asistente/',
    SCRIPTS_DIFERIDOS: [
      'datos/textos.js',
      'datos/lexico.js',
      'datos/ubicaciones.js',
      'datos/conocimiento.js',
      'datos/preguntas_base.js',
      'datos/dominios.js',
      /* Reservados para después (estructura lista, sin archivo todavía):
         'datos/reglamentos.js', 'datos/informacion_escolar.js' */
      'buscador/texto.js',
      'buscador/validar.js',
      'buscador/buscador.js',
      'buscador/dominios.js',
      'memoria/conversacion.js',
      'memoria/registro.js',
      'memoria/rotacion.js',
      'respuesta/ia.js',
      'respuesta/responder.js'
    ]
  };
})();
