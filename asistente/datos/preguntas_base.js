/* Banco de preguntas base. Agregar una pregunta = agregar una entrada; no se toca código.
   Estas 15 son EJEMPLOS del formato para reemplazarlas después.
   Formato: JSON estricto dentro de una asignación de JavaScript (file:// no deja leer .json).
   Campos:
     id                    único
     pregunta_visible      cómo aparece en la ventanilla
     variantes             [ ] otras formas de preguntarlo
     palabras_clave        [ ] palabras que la identifican
     sinonimos             [ ] jerga o errores comunes ("ancar")
     respuesta             texto de la respuesta…
     respuesta_id          …o el id de una entrada de datos/conocimiento.js (se usa su "contenido").
                           Si están los dos, se usa "respuesta" y respuesta_id sirve para los seguimientos
                           ("dame un ejemplo", "más fácil").
     ubicacion_id          id de datos/ubicaciones.js (a donde se ofrece guiar; null si no aplica)
     tema                  materia o área
     dominio               id de datos/dominios.js (el mismo de su respuesta_id); da el contexto de la conversación
     visible_en_ventanilla true = puede salir entre las 3 preguntas de la ventanilla */
window.BID_DATA = window.BID_DATA || {};
window.BID_DATA.asistente = window.BID_DATA.asistente || {};

window.BID_DATA.asistente.preguntasBase = (window.BID_DATA.asistente.preguntasBase || []).concat([
  {
    "id": "pb-que-es-derivada",
    "pregunta_visible": "¿Qué es una derivada?",
    "variantes": ["para qué sirve una derivada", "explícame las derivadas", "qué significa derivar"],
    "palabras_clave": ["derivada", "derivar"],
    "sinonimos": ["f prima", "razon de cambio"],
    "respuesta_id": "mat-derivadas",
    "ubicacion_id": "edificio-2",
    "tema": "Cálculo Diferencial",
    "dominio": "matematicas",
    "visible_en_ventanilla": true
  },
  {
    "id": "pb-que-es-limite",
    "pregunta_visible": "¿Qué es un límite?",
    "variantes": ["cómo se resuelve un límite", "explícame los límites", "qué significa x tiende a"],
    "palabras_clave": ["limite", "limites", "tiende"],
    "sinonimos": ["lim"],
    "respuesta_id": "mat-limites",
    "ubicacion_id": "edificio-2",
    "tema": "Cálculo Diferencial",
    "dominio": "matematicas",
    "visible_en_ventanilla": true
  },
  {
    "id": "pb-pitagoras",
    "pregunta_visible": "¿Qué dice el teorema de Pitágoras?",
    "variantes": ["cómo saco la hipotenusa", "fórmula de Pitágoras", "para qué sirve el teorema de Pitágoras"],
    "palabras_clave": ["pitagoras", "teorema", "hipotenusa", "catetos"],
    "sinonimos": ["pitagora", "pitagoraz"],
    "respuesta_id": "mat-pitagoras",
    "ubicacion_id": "edificio-2",
    "tema": "Geometría Analítica y Cálculo Integral",
    "dominio": "matematicas",
    "visible_en_ventanilla": true
  },
  {
    "id": "pb-que-es-logaritmo",
    "pregunta_visible": "¿Qué es un logaritmo?",
    "variantes": ["cómo se calcula un logaritmo", "propiedades de los logaritmos", "explícame los logaritmos"],
    "palabras_clave": ["logaritmo", "logaritmos"],
    "sinonimos": ["log"],
    "respuesta_id": "mat-logaritmos",
    "ubicacion_id": "edificio-2",
    "tema": "Cálculo Diferencial y Cálculo Integral",
    "dominio": "matematicas",
    "visible_en_ventanilla": true
  },
  {
    "id": "pb-grado-funcion",
    "pregunta_visible": "¿Cómo encuentro el grado de una función?",
    "variantes": ["qué es el grado de una función", "grado de un polinomio", "cómo saco el grado"],
    "palabras_clave": ["grado", "funcion", "polinomio"],
    "sinonimos": ["grado del polinomio"],
    "respuesta_id": "mat-grado-funciones",
    "ubicacion_id": "edificio-2",
    "tema": "Cálculo Diferencial",
    "dominio": "matematicas",
    "visible_en_ventanilla": false
  },
  {
    "id": "pb-ensayo-tension",
    "pregunta_visible": "¿Qué es un ensayo de tensión?",
    "variantes": ["para qué sirve el ensayo de tensión", "cómo se prueba un material de avión", "qué es una probeta"],
    "palabras_clave": ["ensayo", "tension", "probeta"],
    "sinonimos": ["prueba de tension", "ensayo de traccion"],
    "respuesta_id": "aero-ensayo-tension",
    "ubicacion_id": "hangar",
    "tema": "Materiales Aeronáuticos",
    "dominio": "materiales-aeronauticos",
    "visible_en_ventanilla": true
  },
  {
    "id": "pb-modulo-young",
    "pregunta_visible": "¿Qué es el módulo de Young?",
    "variantes": ["cómo se calcula el módulo de Young", "qué es el módulo de elasticidad"],
    "palabras_clave": ["young", "modulo", "elasticidad"],
    "sinonimos": ["modulo de elasticidad"],
    "respuesta_id": "aero-modulo-young",
    "ubicacion_id": "hangar",
    "tema": "Materiales Aeronáuticos",
    "dominio": "materiales-aeronauticos",
    "visible_en_ventanilla": true
  },
  {
    "id": "pb-esfuerzo-deformacion",
    "pregunta_visible": "¿Cómo calculo el esfuerzo y la deformación?",
    "variantes": ["fórmula del esfuerzo", "fórmula de la deformación", "qué es sigma y epsilon"],
    "palabras_clave": ["esfuerzo", "deformacion", "formula"],
    "sinonimos": ["sigma", "epsilon"],
    "respuesta_id": "aero-esfuerzo-deformacion",
    "ubicacion_id": "hangar",
    "tema": "Materiales Aeronáuticos",
    "dominio": "materiales-aeronauticos",
    "visible_en_ventanilla": false
  },
  {
    "id": "pb-que-es-simulador",
    "pregunta_visible": "¿Qué puedo hacer en el simulador de electrónica?",
    "variantes": ["qué es el laboratorio de electrónica", "para qué sirve el simulador", "puedo armar circuitos"],
    "palabras_clave": ["simulador", "laboratorio", "electronica", "circuitos"],
    "sinonimos": ["laboratorio virtual", "arduino"],
    "respuesta_id": "sim-laboratorio",
    "ubicacion_id": "simulador",
    "tema": "Electrónica",
    "dominio": "electronica",
    "visible_en_ventanilla": true
  },
  {
    "id": "pb-ley-ohm",
    "pregunta_visible": "¿Qué es la ley de Ohm?",
    "variantes": ["fórmula de la ley de Ohm", "cómo calculo la corriente", "qué es V igual a I por R"],
    "palabras_clave": ["ohm", "voltaje", "corriente", "resistencia"],
    "sinonimos": ["ley de ohm"],
    "respuesta_id": "sim-ley-ohm",
    "ubicacion_id": "simulador",
    "tema": "Electrónica",
    "dominio": "electronica",
    "visible_en_ventanilla": true
  },
  {
    "id": "pb-lecciones-simulador",
    "pregunta_visible": "¿Qué lecciones tiene el simulador?",
    "variantes": ["qué aprendo en el laboratorio", "lecciones de electrónica", "modo aprender"],
    "palabras_clave": ["lecciones", "aprender", "simulador"],
    "sinonimos": ["lecciones guiadas"],
    "respuesta_id": "sim-lecciones",
    "ubicacion_id": "simulador",
    "tema": "Electrónica",
    "dominio": "electronica",
    "visible_en_ventanilla": false
  },
  {
    "id": "pb-donde-hangar",
    "pregunta_visible": "¿Dónde está el hangar?",
    "variantes": ["cómo llego al hangar", "qué hay en el hangar", "dónde está el taller de aviones"],
    "palabras_clave": ["hangar"],
    "sinonimos": ["ancar", "angar", "taller de aviones"],
    "respuesta_id": "ubic-hangar",
    "ubicacion_id": "hangar",
    "tema": "Espacios del plantel",
    "dominio": "plantel",
    "visible_en_ventanilla": true
  },
  {
    "id": "pb-donde-matematicas",
    "pregunta_visible": "¿Dónde están las materias de matemáticas?",
    "variantes": ["en qué edificio está matemáticas", "dónde estudio cálculo", "dónde está geometría analítica"],
    "palabras_clave": ["matematicas", "calculo", "geometria"],
    "sinonimos": ["mate", "mates"],
    "respuesta": "Geometría Analítica (3.er semestre) y Cálculo Diferencial (4.º semestre) están en el Edificio 2. Cálculo Integral (5.º semestre) está en el Edificio 3.",
    "ubicacion_id": "edificio-2",
    "tema": "Espacios del plantel",
    "dominio": "plantel",
    "visible_en_ventanilla": true
  },
  {
    "id": "pb-edificio-1",
    "pregunta_visible": "¿Qué hay en el Edificio 1?",
    "variantes": ["qué materias tiene el edificio 1", "dónde está primer semestre", "edificio uno"],
    "palabras_clave": ["edificio 1", "primer semestre", "segundo semestre"],
    "sinonimos": ["edificio uno"],
    "respuesta_id": "ubic-edificio-1",
    "ubicacion_id": "edificio-1",
    "tema": "Espacios del plantel",
    "dominio": "plantel",
    "visible_en_ventanilla": false
  },
  {
    "id": "pb-de-que-trata",
    "pregunta_visible": "¿De qué trata este proyecto?",
    "variantes": ["qué es la Biblioteca Inteligente Digital", "cuál es el reto del proyecto", "para qué sirve esta página"],
    "palabras_clave": ["proyecto", "reto", "biblioteca"],
    "sinonimos": ["biblioteca inteligente digital"],
    "respuesta_id": "pag-reto",
    "ubicacion_id": "reto",
    "tema": "Proyecto",
    "dominio": "proyecto",
    "visible_en_ventanilla": true
  }
]);
