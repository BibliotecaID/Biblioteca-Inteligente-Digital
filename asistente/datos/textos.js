/* Textos del asistente: interfaz de la ventanilla y plantillas de respuesta. Ningún texto visible está escrito
   dentro del código: se cambia aquí. Las llaves {asi} se reemplazan con datos al responder.
   Formato: JSON estricto (comillas dobles, sin comas al final) dentro de una asignación de JavaScript, porque
   con doble clic (file://) el navegador no deja leer archivos .json. */
window.BID_DATA = window.BID_DATA || {};
window.BID_DATA.asistente = window.BID_DATA.asistente || {};

window.BID_DATA.asistente.textos = {
  "interfaz": {
    "abrir": "Abrir el asistente de la biblioteca",
    "cerrar": "Cerrar el asistente",
    "titulo": "Asistente",
    "subtitulo": "Pregúntame sobre las materias o los espacios del plantel",
    "sugeridasTitulo": "Puedes preguntar",
    "campo": "Escribe tu pregunta",
    "placeholder": "Escribe tu pregunta…",
    "enviar": "Enviar pregunta",
    "cargando": "Preparando las respuestas…",
    "errorCarga": "No pude cargar las respuestas. Recarga la página e inténtalo de nuevo.",
    "registroConversacion": "Conversación con el asistente",
    "tu": "Tú",
    "asistente": "Asistente",
    "si": "Sí",
    "no": "No",
    "tambienPuedes": "También puedes preguntar:",
    "temasDisponibles": "Puedo ayudarte con:",
    "opcionesAclaracion": "Elige a qué te refieres"
  },

  "respuestas": {
    "bienvenida": "¡Hola! Soy el asistente de la Biblioteca Inteligente Digital. Toca una pregunta o escribe la tuya.",
    "saludoCorto": "¡Hola!",
    "saludo": "¡Hola! ¿En qué te ayudo? Puedo explicarte temas de las materias o decirte dónde está cada espacio del plantel.",
    "agradecimiento": "¡Con gusto! Si tienes otra duda, aquí sigo.",
    "despedida": "¡Hasta luego! Vuelve cuando quieras.",
    "vaga": "Aquí puedes recorrer el plantel y entrar a cada edificio para estudiar sus materias. Te puedo explicar un tema o guiarte hasta donde se practica.",
    "sinInformacion": "No tengo información sobre eso, y prefiero no inventar una respuesta.",
    "sinTemaPrevio": "¿Sobre qué tema? Primero hazme una pregunta y luego te doy más detalles.",
    "sinFacil": "No tengo una versión más sencilla guardada para este tema. Esta es la explicación que tengo:",
    "sinEjemplo": "No tengo un ejemplo guardado para «{titulo}».",
    "ejemploDe": "Ejemplo de «{titulo}»:",
    "facilDe": "En pocas palabras, «{titulo}»:",
    "sinUbicacion": "No tengo registrado un lugar de la página para «{titulo}».",
    "sinRelacionados": "Ya viste los temas relacionados que tengo. Puedes preguntarme por otro tema.",
    "relacionadosDe": "Temas relacionados con «{titulo}»:",
    "dosTemas": "Respondo tus dos preguntas:",
    "respuestaNo": "Muy bien. ¿Qué más quieres saber?",
    "guiando": "Te llevo a {lugar}.",
    "guiaNoDisponible": "Por ahora no puedo llevarte a {lugar}.",
    "recomendacionMateria": "Esto se practica en {materia}: te recomiendo visitar {lugar}.",
    "recomendacionLugar": "Te recomiendo visitar {lugar}.",
    "tambienEn": "También aparece en {lugares}.",
    "preguntaGuia": "¿Quieres que te guíe hasta ahí?",
    "ubicacionDe": "«{titulo}» se practica en {materia}: te recomiendo visitar {lugar}.",
    "edificioMaterias": "{descripcion} Materias: {materias}.",
    "edificioSinMaterias": "{descripcion} Sus materias se agregarán próximamente.",

    "avisoGuia": "Si en algún momento quieres que te guíe a una materia, edificio o parte específica de la página, solo indícamelo.",
    "aclaracion": "¿Te refieres a {termino} en {opciones}?",
    "aclaracionUnion": " o en ",
    "dominioAclarado": "Entendido: en {dominio}.",
    "sinInformacionDominio": "No tengo esa información sobre «{tema}» en {dominio}.",
    "temasDelDominio": "De {dominio} puedo ayudarte con estos temas:",
    "avisoIA": "Más adelante se conectará una IA para responder preguntas como esta.",
    "masDe": "Más sobre «{titulo}»:",
    "sinMas": "Es todo lo que tengo guardado sobre «{titulo}»."
  }
};
