/* Dominios del asistente y términos ambiguos. Sirven para entender el CONTEXTO de la conversación:
   si el alumno viene hablando del simulador y pregunta "¿qué es una resistencia?", se refiere a la
   resistencia eléctrica, no a la de los materiales. Todo se edita aquí; la lógica no tiene palabras escritas.
   Se escribe SIN acentos y en minúsculas da igual: el buscador normaliza antes de comparar.
   Formato: JSON estricto dentro de una asignación de JavaScript (file:// no deja leer .json).

   - lista       los dominios. Cada entrada de datos/conocimiento.js y datos/preguntas_base.js dice en su campo
                 "dominio" a cuál pertenece (el id de aquí).
       id        identificador (se usa en el campo "dominio" de las entradas)
       nombre    cómo se dice dentro de una frase: "No tengo esa información sobre X en {nombre}"
       etiqueta  texto del botón cuando el asistente pregunta "¿te refieres a…?"
       nombres   palabras que NOMBRAN el dominio ("me refería a electrónica", "en matemáticas"): sirven para
                 aclarar, corregir y cambiar de tema
       senales   vocabulario propio del dominio ("ohm", "probeta"): desempatan una palabra ambigua dentro de la
                 misma pregunta ("resistencia en un circuito" → electrónica). No poner aquí palabras ambiguas.

   - ambiguos    palabras que significan cosas distintas en dos o más dominios.
       termino   la palabra ("resistencia")
       formas    otras formas que también cuentan (plural, abreviatura)
       activo    true = se usa; false = queda escrito pero no se pregunta (la base todavía no tiene contenido de
                 esa palabra en dos dominios: preguntar llevaría a "no tengo esa información")
       pregunta  (opcional) pregunta de aclaración propia; si falta se arma con textos.respuestas.aclaracion
       opciones  [ { dominio, etiqueta? (texto del botón; si falta, la etiqueta del dominio), nota } ]
                 "nota" solo documenta qué significa la palabra en ese dominio (no se muestra)

   - correcciones  frases con que el alumno corrige o aclara ("me refería a", "no, de…"). Solo cuentan si la
                   misma frase nombra un dominio ("no, de electrónica"). */
window.BID_DATA = window.BID_DATA || {};
window.BID_DATA.asistente = window.BID_DATA.asistente || {};

window.BID_DATA.asistente.dominios = {
  "lista": [
    {
      "id": "matematicas",
      "nombre": "matemáticas",
      "etiqueta": "Matemáticas",
      "nombres": ["matematicas", "matematica", "mate", "mates", "calculo diferencial", "calculo integral",
                  "geometria", "geometria analitica"],
      "senales": ["derivada", "derivadas", "derivar", "limite", "limites", "logaritmo", "logaritmos", "pitagoras",
                  "hipotenusa", "cateto", "catetos", "trigonometria", "seno", "coseno", "tangente", "polinomio",
                  "exponente", "coeficiente", "maximos", "minimos", "indeterminacion", "integral", "funcion",
                  "funciones", "regla de la potencia", "recta tangente", "laboratorio verde", "escape room",
                  "circunferencia"]
    },
    {
      "id": "electronica",
      "nombre": "electrónica",
      "etiqueta": "Electrónica",
      "nombres": ["electronica", "electrica", "electrico", "simulador", "simulador de electronica",
                  "laboratorio de electronica", "laboratorio virtual"],
      "senales": ["circuito", "circuitos", "ohm", "ohms", "ohmios", "voltaje", "volts", "voltios", "corriente",
                  "amperes", "arduino", "led", "multimetro", "potenciometro", "pwm", "pila", "bateria", "placa",
                  "protoboard", "cable", "pin", "esp32", "componente", "componentes", "sensor", "servomotor",
                  "buzzer", "resistor", "resistores", "bandas de color"]
    },
    {
      "id": "materiales-aeronauticos",
      "nombre": "materiales aeronáuticos",
      "etiqueta": "Materiales aeronáuticos",
      "nombres": ["materiales aeronauticos", "materiales", "material", "aeronautica", "aeronautico", "aeronauticos"],
      "senales": ["avion", "aviones", "probeta", "young", "elasticidad", "traccion", "esfuerzo", "deformacion",
                  "fluencia", "estriccion", "pascal", "megapascal", "ensayo", "rigidez", "sigma", "epsilon"]
    },
    {
      "id": "proyecto",
      "nombre": "el proyecto",
      "etiqueta": "El proyecto",
      "nombres": ["proyecto", "biblioteca inteligente digital", "biblioteca"],
      "senales": ["reto", "justificacion", "vinculacion", "socializacion", "difusion", "impacto social",
                  "evidencia integradora", "objetivo"]
    },
    {
      "id": "plantel",
      "nombre": "los espacios del plantel",
      "etiqueta": "Espacios del plantel",
      "nombres": ["plantel", "escuela", "cecyt"],
      "senales": ["edificio", "edificios", "hangar", "salon", "semestre"]
    }
  ],

  "ambiguos": [
    {
      "termino": "resistencia",
      "formas": ["resistencias"],
      "activo": true,
      "opciones": [
        { "dominio": "electronica", "nota": "resistencia eléctrica: ohms, circuitos, ley de Ohm" },
        { "dominio": "materiales-aeronauticos", "nota": "resistencia de un material: ensayo de tensión, esfuerzo" }
      ]
    },
    {
      "termino": "potencia",
      "formas": ["potencias"],
      "activo": true,
      "opciones": [
        { "dominio": "matematicas", "nota": "regla de la potencia al derivar" },
        { "dominio": "electronica", "nota": "potencia que disipa una resistencia (watts)" }
      ]
    },
    {
      "termino": "pendiente",
      "formas": ["pendientes"],
      "activo": true,
      "opciones": [
        { "dominio": "matematicas", "nota": "pendiente de la recta tangente (derivada)" },
        { "dominio": "materiales-aeronauticos", "nota": "pendiente de la recta esfuerzo-deformación (módulo de Young)" }
      ]
    },
    {
      "termino": "laboratorio",
      "formas": ["laboratorios"],
      "activo": true,
      "pregunta": "¿Te refieres al simulador de electrónica o al escape room «Laboratorio Verde» de Cálculo Diferencial?",
      "opciones": [
        { "dominio": "electronica", "etiqueta": "Simulador de electrónica", "nota": "laboratorio de electrónica virtual" },
        { "dominio": "matematicas", "etiqueta": "Laboratorio Verde", "nota": "escape room de Cálculo Diferencial" }
      ]
    },

    /* Escritos pero apagados: hoy la base solo tiene contenido de estas palabras en un dominio (o en ninguno).
       Cuando se agregue contenido del otro dominio, cambiar "activo" a true. */
    {
      "termino": "tensión",
      "formas": ["tensiones"],
      "activo": false,
      "opciones": [
        { "dominio": "materiales-aeronauticos", "nota": "ensayo de tensión (jalar una probeta)" },
        { "dominio": "electronica", "nota": "tensión = voltaje (todavía sin entrada en la base)" }
      ]
    },
    {
      "termino": "carga",
      "formas": ["cargas"],
      "activo": false,
      "opciones": [
        { "dominio": "electronica", "nota": "carga eléctrica (sin entrada); \"cargar código\" en la placa" },
        { "dominio": "materiales-aeronauticos", "nota": "carga = fuerza aplicada a la probeta (sin entrada)" }
      ]
    },
    {
      "termino": "módulo",
      "formas": ["modulos"],
      "activo": false,
      "opciones": [
        { "dominio": "materiales-aeronauticos", "nota": "módulo de Young" },
        { "dominio": "electronica", "nota": "módulos del simulador (sin entrada)" }
      ]
    },
    {
      "termino": "función",
      "formas": ["funciones"],
      "activo": false,
      "opciones": [
        { "dominio": "matematicas", "nota": "función matemática" },
        { "dominio": "electronica", "nota": "función de un programa de Arduino (sin entrada)" }
      ]
    },
    {
      "termino": "corriente",
      "formas": ["corrientes"],
      "activo": false,
      "opciones": [
        { "dominio": "electronica", "nota": "corriente eléctrica" },
        { "dominio": "materiales-aeronauticos", "nota": "sin significado en la base todavía" }
      ]
    },
    {
      "termino": "campo",
      "formas": ["campos"],
      "activo": false,
      "opciones": [
        { "dominio": "electronica", "nota": "campo eléctrico o magnético (sin entrada)" },
        { "dominio": "matematicas", "nota": "campo vectorial (sin entrada)" }
      ]
    },
    {
      "termino": "grado",
      "formas": ["grados"],
      "activo": false,
      "opciones": [
        { "dominio": "matematicas", "nota": "grado de una función; grados de un ángulo" },
        { "dominio": "electronica", "nota": "grados de temperatura del sensor TMP36 (sin entrada)" }
      ]
    },
    {
      "termino": "ley",
      "formas": ["leyes"],
      "activo": false,
      "opciones": [
        { "dominio": "electronica", "nota": "ley de Ohm" },
        { "dominio": "matematicas", "nota": "leyes de los logaritmos o de los exponentes (sin entrada propia)" }
      ]
    }
  ],

  "correcciones": ["me referia a", "me referia", "me refiero a", "me refiero", "no me referia a", "quise decir",
                   "queria decir", "hablaba de", "hablo de", "no de", "no en", "no la de", "no el de", "pero de",
                   "pero en", "mejor de", "la de", "el de", "lo de"],

  /* Verbos que se saltan al principio cuando se repite lo que preguntó el alumno en
     "No tengo esa información sobre «…»": "¿Cómo funciona un transistor?" → «transistor». No afectan la búsqueda. */
  "omitirEnTema": ["funciona", "funcionan", "sirve", "sirven", "usa", "usan", "utiliza", "calcula", "calculo", "mide"]
};
