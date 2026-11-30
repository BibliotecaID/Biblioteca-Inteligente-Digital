/* Casos de prueba del asistente. Se corren EN ORDEN (los seguimientos dependen de la pregunta anterior).
   espera: fuente ('banco' | 'conocimiento' | 'sistema' | 'ninguna' | 'banco+conocimiento'), y opcionalmente
           id (de la pregunta base o de la entrada de conocimiento) y tipo (respuesta, seguimiento-…, saludo…).
   reiniciar: true = se borra la memoria de la visita antes de este caso. */
window.CASOS_ASISTENTE = [
  /* Seguimiento sin tema previo */
  { grupo: 'Seguimiento', pregunta: 'dame un ejemplo', reiniciar: true, espera: { fuente: 'sistema', tipo: 'sin-tema' } },

  /* Matemáticas */
  { grupo: 'Matemáticas', pregunta: '¿Qué es una derivada?', espera: { fuente: 'banco', id: 'pb-que-es-derivada' } },
  { grupo: 'Matemáticas', pregunta: 'explícame los límites', espera: { fuente: 'banco', id: 'pb-que-es-limite' } },
  { grupo: 'Matemáticas', pregunta: 'qué es un coeficiente', espera: { fuente: 'conocimiento', id: 'mat-partes-polinomio' } },
  { grupo: 'Matemáticas', pregunta: 'regla de la potencia', espera: { fuente: 'conocimiento', id: 'mat-reglas-derivacion' } },
  { grupo: 'Matemáticas', pregunta: 'cómo encuentro el máximo de una función', espera: { fuente: 'conocimiento', id: 'mat-maximos-minimos' } },
  { grupo: 'Matemáticas', pregunta: 'qué es una indeterminación', espera: { fuente: 'conocimiento', id: 'mat-indeterminacion' } },
  { grupo: 'Matemáticas', pregunta: 'qué es el seno de un ángulo', espera: { fuente: 'conocimiento', id: 'mat-razones-trigonometricas' } },
  { grupo: 'Matemáticas', pregunta: 'hay escape room de geometría', espera: { fuente: 'conocimiento', id: 'mat-escape-geometria' } },

  /* Aeronáutica */
  { grupo: 'Aeronáutica', pregunta: '¿Qué es el módulo de Young?', espera: { fuente: 'banco', id: 'pb-modulo-young' } },
  { grupo: 'Aeronáutica', pregunta: 'fórmula del esfuerzo', espera: { fuente: 'banco', id: 'pb-esfuerzo-deformacion' } },
  { grupo: 'Aeronáutica', pregunta: 'qué es la estricción', espera: { fuente: 'conocimiento', id: 'aero-curva' } },
  { grupo: 'Aeronáutica', pregunta: 'cuántos pascales es un megapascal', espera: { fuente: 'conocimiento', id: 'aero-conversiones' } },

  /* Simulador */
  { grupo: 'Simulador', pregunta: '¿Qué puedo hacer en el simulador de electrónica?', espera: { fuente: 'banco', id: 'pb-que-es-simulador' } },
  { grupo: 'Simulador', pregunta: 'ley de ohm', espera: { fuente: 'banco', id: 'pb-ley-ohm' } },
  { grupo: 'Simulador', pregunta: 'qué es PWM', espera: { fuente: 'conocimiento', id: 'sim-potenciometro' } },
  { grupo: 'Simulador', pregunta: 'cómo conecto un cable en el simulador', espera: { fuente: 'conocimiento', id: 'sim-como-usar' } },

  /* Ubicaciones */
  { grupo: 'Ubicación', pregunta: '¿Dónde está el hangar?', espera: { fuente: 'banco', id: 'pb-donde-hangar' } },
  { grupo: 'Ubicación', pregunta: 'donde esta el taller de aviones', espera: { fuente: 'banco', id: 'pb-donde-hangar' } },
  { grupo: 'Ubicación', pregunta: 'qué hay en el edificio 2', espera: { fuente: 'conocimiento', id: 'ubic-edificio-2' } },
  { grupo: 'Ubicación', pregunta: 'en qué edificio está cálculo integral', espera: { fuente: 'banco', id: 'pb-donde-matematicas' } },
  { grupo: 'Ubicación', pregunta: 'dónde practico derivadas', espera: { fuente: 'banco', id: 'pb-que-es-derivada', tipo: 'seguimiento-ubicacion' } },

  /* Secciones de la página */
  { grupo: 'Sección', pregunta: 'cuál es la justificación del proyecto', espera: { fuente: 'conocimiento', id: 'pag-justificacion' } },
  { grupo: 'Sección', pregunta: 'con quién se vincula el proyecto', espera: { fuente: 'conocimiento', id: 'pag-vinculacion' } },
  { grupo: 'Sección', pregunta: 'qué es el reto', espera: { fuente: 'banco', id: 'pb-de-que-trata' } },
  { grupo: 'Sección', pregunta: 'cuál es el objetivo del proyecto', espera: { fuente: 'ninguna' } },

  /* Errores de ortografía y jerga */
  { grupo: 'Ortografía', pregunta: 'dnd esta el ancar', espera: { fuente: 'banco', id: 'pb-donde-hangar' } },
  { grupo: 'Ortografía', pregunta: 'que es una derivda', espera: { fuente: 'banco', id: 'pb-que-es-derivada' } },
  { grupo: 'Ortografía', pregunta: 'teorema de pitagoraz', espera: { fuente: 'banco', id: 'pb-pitagoras' } },
  { grupo: 'Ortografía', pregunta: 'q es un logaritmso', espera: { fuente: 'banco', id: 'pb-que-es-logaritmo' } },
  { grupo: 'Ortografía', pregunta: 'simulasion de circuitos', espera: { fuente: 'banco', id: 'pb-que-es-simulador' } },
  { grupo: 'Ortografía', pregunta: 'modulo de yung', espera: { fuente: 'banco', id: 'pb-modulo-young' } },

  /* Vagas, saludos, agradecimientos */
  { grupo: 'Vaga', pregunta: 'ayuda', espera: { fuente: 'sistema', tipo: 'vaga' } },
  { grupo: 'Vaga', pregunta: '¿qué hay aquí?', espera: { fuente: 'sistema', tipo: 'vaga' } },
  { grupo: 'Saludo', pregunta: 'hola', espera: { fuente: 'sistema', tipo: 'saludo' } },
  { grupo: 'Saludo', pregunta: 'hola, ¿qué es un logaritmo?', espera: { fuente: 'banco', id: 'pb-que-es-logaritmo' } },
  { grupo: 'Agradecimiento', pregunta: 'muchas gracias', espera: { fuente: 'sistema', tipo: 'agradecimiento' } },
  { grupo: 'Despedida', pregunta: 'adiós', espera: { fuente: 'sistema', tipo: 'despedida' } },

  /* Dos temas */
  { grupo: 'Dos temas', pregunta: 'qué es una derivada y qué es un límite', espera: { fuente: 'banco', tipo: 'dos-temas', id: 'pb-que-es-derivada + pb-que-es-limite' } },
  { grupo: 'Dos temas', pregunta: 'explícame el teorema de Pitágoras y la ley de Ohm', espera: { fuente: 'banco', tipo: 'dos-temas', id: 'pb-pitagoras + pb-ley-ohm' } },
  { grupo: 'Dos temas', pregunta: 'máximos y mínimos', espera: { fuente: 'conocimiento', id: 'mat-maximos-minimos' } },

  /* Fuera de tema */
  { grupo: 'Fuera de tema', pregunta: 'quién ganó el mundial de futbol', espera: { fuente: 'ninguna' } },
  { grupo: 'Fuera de tema', pregunta: 'cuál es la capital de Francia', espera: { fuente: 'ninguna' } },
  { grupo: 'Fuera de tema', pregunta: 'recomiéndame una película', espera: { fuente: 'ninguna' } },

  /* Seguimientos que dependen del contexto */
  { grupo: 'Seguimiento', pregunta: '¿Qué es una derivada?', espera: { fuente: 'banco', id: 'pb-que-es-derivada' } },
  { grupo: 'Seguimiento', pregunta: 'explícamelo más fácil', espera: { fuente: 'banco', id: 'pb-que-es-derivada', tipo: 'seguimiento-facil' } },
  { grupo: 'Seguimiento', pregunta: 'dame un ejemplo', espera: { fuente: 'banco', id: 'pb-que-es-derivada', tipo: 'seguimiento-ejemplo' } },
  { grupo: 'Seguimiento', pregunta: '¿y dónde practico eso?', espera: { fuente: 'banco', id: 'pb-que-es-derivada', tipo: 'seguimiento-ubicacion' } },
  { grupo: 'Seguimiento', pregunta: 'qué más puedo ver', espera: { fuente: 'banco', id: 'pb-que-es-derivada', tipo: 'seguimiento-relacionado' } },
  { grupo: 'Seguimiento', pregunta: 'dame un ejemplo de logaritmos', espera: { fuente: 'banco', id: 'pb-que-es-logaritmo', tipo: 'seguimiento-ejemplo' } },
  { grupo: 'Seguimiento', pregunta: '¿Qué es un ensayo de tensión?', espera: { fuente: 'banco', id: 'pb-ensayo-tension' } },
  { grupo: 'Seguimiento', pregunta: 'pon un ejemplo', espera: { fuente: 'banco', id: 'pb-ensayo-tension', tipo: 'seguimiento-ejemplo' } },
  { grupo: 'Seguimiento', pregunta: 'no entendí', espera: { fuente: 'banco', id: 'pb-ensayo-tension', tipo: 'seguimiento-facil' } },

  /* ===== Contexto: las 7 pruebas obligatorias (29-nov-2026) ===== */
  { grupo: 'Obligatoria 1', pregunta: '¿Dónde está el simulador de electrónica?', reiniciar: true,
    espera: { fuente: 'banco', id: 'pb-que-es-simulador', tipo: 'ubicacion', aviso: true, guia: true, dominio: 'electronica' } },
  { grupo: 'Obligatoria 2', pregunta: '¿Cómo se usa el simulador?',
    espera: { fuente: 'conocimiento', id: 'sim-como-usar', aviso: false, guia: false, dominio: 'electronica' } },
  { grupo: 'Obligatoria 3', pregunta: '¿Qué es una resistencia?',
    espera: { fuente: 'conocimiento', id: 'sim-resistencia', opciones: false, aviso: false, guia: false, dominio: 'electronica' } },
  { grupo: 'Obligatoria 4', pregunta: '¿Qué es una resistencia?', reiniciar: true,
    espera: { fuente: 'sistema', tipo: 'aclaracion', opciones: true, dominio: null } },
  { grupo: 'Obligatoria 5', pregunta: 'Electrónica',
    espera: { fuente: 'conocimiento', id: 'sim-resistencia', tipo: 'aclarada-respuesta', dominio: 'electronica', fijado: true } },
  { grupo: 'Obligatoria 6', pregunta: '¿Qué es un capacitor?',
    espera: { fuente: 'ninguna', tipo: 'sin-respuesta-dominio', dominio: 'electronica', fijado: true, sugerenciasDe: 'electronica' } },
  { grupo: 'Obligatoria 6', pregunta: '¿Cómo funciona un transistor?',
    espera: { fuente: 'ninguna', tipo: 'sin-respuesta-dominio', dominio: 'electronica', fijado: true, sugerenciasDe: 'electronica' } },
  { grupo: 'Obligatoria 7', pregunta: '¿Qué es una derivada?',
    espera: { fuente: 'banco', id: 'pb-que-es-derivada', dominio: 'matematicas', fijado: false } },

  /* ===== Contexto: casos extra ===== */
  /* el dominio activo (matemáticas) resuelve otra palabra ambigua sin preguntar */
  { grupo: 'Contexto', pregunta: '¿y qué es la pendiente?',
    espera: { fuente: 'conocimiento', id: 'mat-derivadas', opciones: false, dominio: 'matematicas' } },
  /* corrección: "no, me refería a…" vuelve a contestar la última pregunta solo en ese dominio */
  { grupo: 'Corrección', pregunta: 'no, me refería a materiales aeronáuticos',
    espera: { fuente: 'conocimiento', id: 'aero-modulo-young', dominio: 'materiales-aeronauticos', fijado: true } },
  { grupo: 'Corrección', pregunta: '¿Qué es una pendiente?', reiniciar: true, espera: { tipo: 'aclaracion', opciones: true } },
  { grupo: 'Corrección', pregunta: 'la de matemáticas', espera: { id: 'mat-derivadas', dominio: 'matematicas', fijado: true } },
  { grupo: 'Corrección', pregunta: '¿Qué es una resistencia?', reiniciar: true, espera: { tipo: 'aclaracion' } },
  { grupo: 'Corrección', pregunta: 'me refiero a la de los materiales',
    espera: { id: 'aero-ensayo-tension', dominio: 'materiales-aeronauticos', fijado: true } },
  { grupo: 'Corrección', pregunta: '¿Qué es un capacitor?',
    espera: { fuente: 'ninguna', dominio: 'materiales-aeronauticos', sugerenciasDe: 'materiales-aeronauticos' } },
  { grupo: 'Corrección', pregunta: 'no, de electrónica',
    espera: { fuente: 'ninguna', tipo: 'aclarada-sin-respuesta-dominio', dominio: 'electronica', fijado: true,
      contiene: '«capacitor» en electrónica', sugerenciasDe: 'electronica' } },
  /* la misma pregunta trae su propio contexto: no hace falta preguntar */
  { grupo: 'Ambigua', pregunta: '¿Qué es la resistencia eléctrica?', reiniciar: true,
    espera: { id: 'sim-resistencia', opciones: false, dominio: 'electronica' } },
  { grupo: 'Ambigua', pregunta: 'regla de la potencia', reiniciar: true,
    espera: { id: 'mat-reglas-derivacion', opciones: false, dominio: 'matematicas' } },
  { grupo: 'Ambigua', pregunta: '¿Dónde está el laboratorio?', reiniciar: true, espera: { tipo: 'aclaracion', opciones: true } },
  { grupo: 'Ambigua', pregunta: 'Laboratorio Verde', espera: { id: 'mat-escape-calculo', dominio: 'matematicas', fijado: true } },
  /* con dominio fijado: una pregunta de un lugar es un cambio claro de tema */
  { grupo: 'Cambio de tema', pregunta: '¿Dónde está el hangar?', espera: { id: 'pb-donde-hangar', dominio: 'plantel', fijado: false } },
  /* seguimientos cortos */
  { grupo: 'Seguimiento corto', pregunta: '¿Qué puedo hacer en el simulador de electrónica?', reiniciar: true,
    espera: { id: 'pb-que-es-simulador', dominio: 'electronica' } },
  { grupo: 'Seguimiento corto', pregunta: '¿y cómo se usa?', espera: { id: 'sim-como-usar', dominio: 'electronica' } },
  { grupo: 'Seguimiento corto', pregunta: 'explícame más', espera: { id: 'sim-como-usar', tipo: 'seguimiento-mas' } },
  /* oferta de guía: "No" a un lugar → no se vuelve a ofrecer, salvo que se pregunte dónde está */
  { grupo: 'Guía', pregunta: '¿Dónde está el hangar?', reiniciar: true, espera: { id: 'pb-donde-hangar', guia: true, aviso: true } },
  { grupo: 'Guía', pregunta: 'no', espera: { tipo: 'guia-no' } },
  { grupo: 'Guía', pregunta: '¿Qué es un ensayo de tensión?', espera: { id: 'pb-ensayo-tension', guia: false, aviso: false } },
  { grupo: 'Guía', pregunta: '¿Cómo llego al hangar?', espera: { id: 'pb-donde-hangar', guia: true, aviso: false } },
  { grupo: 'Guía', pregunta: 'sí', espera: { tipo: 'guiar' } },
  /* un lugar nuevo sí se ofrece una vez */
  { grupo: 'Guía', pregunta: '¿Qué es una derivada?', espera: { id: 'pb-que-es-derivada', guia: true, aviso: false } },
  { grupo: 'Guía', pregunta: '¿Qué es un límite?', espera: { id: 'pb-que-es-limite', guia: false, aviso: false } },
  /* el aviso sale a más tardar en el 2.º mensaje aunque el 1.º sea un saludo */
  { grupo: 'Guía', pregunta: 'hola', reiniciar: true, espera: { tipo: 'saludo', aviso: false } },
  { grupo: 'Guía', pregunta: 'gracias', espera: { tipo: 'agradecimiento', aviso: true } }
];
