/* Léxico del buscador: palabras vacías, abreviaturas, sinónimos y jerga, e intenciones (saludo, ayuda…).
   Todo se escribe SIN acentos y en minúsculas da igual: el buscador normaliza antes de comparar.
   Formato: JSON estricto dentro de una asignación de JavaScript (file:// no deja leer .json).

   - vacias        palabras que no cuentan para buscar ("el", "de", "que"…)
   - abreviaturas  se cambian antes de buscar: "dnd" → "donde", "q" → "que"
   - sinonimos     grupos; la PRIMERA forma es la que se busca. Una frase ("taller de aviones") o una palabra
                   ("ancar") del grupo se cambia por la primera ("hangar"). Agregar jerga = agregar una forma.
   - intenciones   frases de saludo, agradecimiento, despedida, preguntas vagas y de lugar
   - seguimientos  frases que dependen del tema anterior ("dame un ejemplo", "¿y dónde practico eso?", "explícame más")
   - respuestasGuia  "sí" / "no" escritos justo después de "¿Quieres que te guíe hasta ahí?" (la frase completa)
   - conectores    palabras que separan dos preguntas en una ("qué es un límite y qué es una derivada") */
window.BID_DATA = window.BID_DATA || {};
window.BID_DATA.asistente = window.BID_DATA.asistente || {};

window.BID_DATA.asistente.lexico = {
  "vacias": [
    "el", "la", "los", "las", "un", "una", "unos", "unas", "lo", "le", "les", "al", "del", "de", "a", "en", "por",
    "para", "con", "sin", "sobre", "y", "e", "o", "u", "que", "cual", "cuales", "quien", "como", "cuando", "cuanto",
    "cuantos", "cuanta", "cuantas", "encuentro", "encontrar", "obtener", "hallar", "saco", "sacar",
    "donde", "es", "son", "esta", "estan", "esto", "eso", "esa", "ese", "este", "estos", "esas", "aqui", "ahi", "alla",
    "me", "mi", "mis", "te", "tu", "tus", "se", "su", "sus", "yo", "nos", "hay", "ser", "fue", "era", "muy", "mas",
    "dime", "explica", "explicame", "quiero", "saber", "puedes", "podrias", "puedo", "favor", "porfa", "porfavor",
    "significa", "sirve", "hace", "hacer", "tengo", "tiene", "ver", "busco", "necesito", "ayudas", "oye", "pues",
    "entonces", "bueno", "ok", "va", "algo", "acerca", "trata", "tema", "temas", "pagina"
  ],

  "abreviaturas": {
    "dnd": "donde", "dnde": "donde", "dond": "donde", "q": "que", "k": "que", "qe": "que", "xq": "porque",
    "pq": "porque", "porq": "porque", "tmb": "tambien", "tb": "tambien", "x": "por", "pls": "porfavor",
    "xfa": "porfavor", "xfavor": "porfavor", "uno": "1", "dos": "2", "tres": "3", "primero": "1",
    "segundo": "2", "tercero": "3", "edif": "edificio", "edi": "edificio", "simu": "simulador", "lab": "laboratorio"
  },

  "sinonimos": [
    ["hangar", "ancar", "angar", "jangar", "hangares", "taller de aviones", "taller de aeronautica",
     "taller aeronautico", "donde estan los aviones", "edificio de aviones"],
    ["simulador", "simulador de electronica", "laboratorio de electronica", "laboratorio virtual", "laboratorio",
     "simuladores", "simulacion", "electronica", "arduino", "circuitos"],
    ["edificio", "edificios", "edifisio", "edicifio", "salon", "salones"],
    ["derivada", "derivadas", "derivar", "derivacion", "derivacion de funciones", "razon de cambio"],
    ["limite", "limites", "limte", "tiende a"],
    ["logaritmo", "logaritmos", "log", "logaritmico"],
    ["pitagoras", "teorema de pitagoras", "pitagora", "pitagoraz", "hipotenusa"],
    ["trigonometria", "trigonometricas", "trigonometrica", "razones trigonometricas", "seno coseno tangente",
     "seno", "coseno", "tangente", "sen", "cos"],
    ["identidad", "identidades", "identidades trigonometricas", "identidad trigonometrica"],
    ["grado", "grado de una funcion", "grado de las funciones", "grado del polinomio"],
    ["maximos", "maximo", "minimos", "minimo", "maximos y minimos", "optimizacion", "puntos criticos"],
    ["matematicas", "mate", "mates", "matematica", "calculo"],
    ["young", "modulo de young", "modulo de elasticidad", "elasticidad"],
    ["esfuerzo", "sigma", "tension"],
    ["deformacion", "epsilon", "alargamiento", "estiramiento"],
    ["ensayo", "ensayo de tension", "prueba de tension", "ensayo de traccion", "traccion", "probeta"],
    ["aeronautica", "aeronauticos", "aviacion", "aviones", "avion", "materiales aeronauticos"],
    ["ohm", "ley de ohm", "ohms", "ohmios"],
    ["escape", "escape room", "escaperoom", "escape rooms", "cuarto de escape"],
    ["minijuego", "minijuegos", "juegos", "juego", "memorama"],
    ["reto", "el reto", "desafio"],
    ["justificacion", "por que se hizo", "por que existe"],
    ["proyecto", "biblioteca", "biblioteca inteligente", "biblioteca inteligente digital", "biblioteca digital"]
  ],

  "intenciones": {
    "saludo": ["hola", "holi", "holis", "buenas", "buen dia", "buenos dias", "buenas tardes", "buenas noches",
               "que tal", "hey", "saludos", "que onda"],
    "agradecimiento": ["gracias", "muchas gracias", "mil gracias", "te agradezco", "muy amable", "grax", "thanks",
                       "ok gracias", "gracias amigo", "excelente gracias", "genial"],
    "despedida": ["adios", "bye", "hasta luego", "nos vemos", "chao", "hasta pronto"],
    "vaga": ["ayuda", "ayudame", "que hay aqui", "que hay", "que puedo hacer", "que puedo hacer aqui", "que es esto",
             "no se", "no se que hacer", "que me recomiendas", "opciones", "menu", "que haces", "para que sirves",
             "que sabes", "como funciona esto", "estoy perdido", "info"],
    "ubicacion": ["donde", "como llego", "llevame", "ubicacion", "en que edificio", "donde queda", "donde se encuentra",
                  "donde encuentro", "como voy", "donde practico", "donde se practica"]
  },

  "seguimientos": {
    "facil": ["mas facil", "mas sencillo", "mas simple", "no entendi", "no le entendi", "no entiendo",
              "explicamelo", "explicalo mejor", "en palabras simples", "en pocas palabras", "resumen",
              "resumelo", "otra vez", "de nuevo"],
    "ejemplo": ["dame un ejemplo", "un ejemplo", "pon un ejemplo", "ponme un ejemplo", "ejemplo", "ejemplos",
                "ejercicio resuelto"],
    "ubicacion": ["donde practico eso", "donde lo practico", "donde practico", "donde lo encuentro", "donde esta eso",
                  "y donde", "donde lo veo", "donde puedo practicar", "donde se practica"],
    "relacionado": ["que mas", "que sigue", "temas relacionados", "algo relacionado", "que mas puedo ver",
                    "que mas hay"],
    "mas": ["explicame mas", "explica mas", "dime mas", "cuentame mas", "mas informacion", "mas detalles",
            "quiero saber mas", "sigue explicando", "amplia la explicacion"]
  },

  "respuestasGuia": {
    "si": ["si", "sip", "claro", "dale", "va", "si por favor", "si porfa", "si gracias", "claro que si",
           "si llevame", "llevame", "guiame", "si guiame", "por favor"],
    "no": ["no", "nop", "no gracias", "ahorita no", "mejor no", "asi esta bien", "no por ahora"]
  },

  "conectores": ["y", "e", "tambien", "ademas", "aparte"]
};
