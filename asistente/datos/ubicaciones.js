/* Mapa de ubicaciones: cada punto (hotspot) y cada sección de la página a donde el asistente puede guiar.
   Formato: JSON estricto dentro de una asignación de JavaScript (file:// no deja leer .json).
   Campos:
     id           el que usan ubicacion_id (conocimiento y preguntas) y guiarA(id)
     nombre       nombre corto que se muestra
     lugar        cómo se nombra en una frase: "Te recomiendo visitar {lugar}."
     descripcion  descripción corta
     contenidos   qué materias o contenidos hay ahí (texto; lo vacío dice "Próximamente")
     tipo         "hotspot" (punto de la escena final) | "seccion" (sección de Información)
     destino      { "hotspot": id de data/edificios.js }  o  { "seccion": id de data/contenido.js }
     selector     selector CSS exacto del elemento en index.html
     respaldo     (opcional) id de otra ubicación si esta no se ve (p. ej. una sección todavía vacía) */
// PENDIENTE: "objetivo" no tiene texto en data/contenido.js; mientras tanto guiarA('objetivo') lleva a Información.
// PENDIENTE: el Edificio 1 todavía no tiene materias (data/edificios.js).
window.BID_DATA = window.BID_DATA || {};
window.BID_DATA.asistente = window.BID_DATA.asistente || {};

window.BID_DATA.asistente.ubicaciones = [
  {
    "id": "edificio-1",
    "nombre": "Edificio 1",
    "lugar": "el Edificio 1",
    "descripcion": "Edificio izquierdo de la escena final del recorrido. Semestres 1 y 2.",
    "contenidos": [],
    "tipo": "hotspot",
    "destino": { "hotspot": "edificio-1" },
    "selector": "#hotspots .hotspot[data-id=\"edificio-1\"]"
  },
  {
    "id": "edificio-2",
    "nombre": "Edificio 2",
    "lugar": "el Edificio 2",
    "descripcion": "Edificio central de la escena final del recorrido. Semestres 3 y 4.",
    "contenidos": ["Geometría Analítica (3.er semestre)", "Cálculo Diferencial (4.º semestre)"],
    "tipo": "hotspot",
    "destino": { "hotspot": "edificio-2" },
    "selector": "#hotspots .hotspot[data-id=\"edificio-2\"]"
  },
  {
    "id": "edificio-3",
    "nombre": "Edificio 3",
    "lugar": "el Edificio 3",
    "descripcion": "Edificio derecho de la escena final del recorrido. Semestres 5 y 6.",
    "contenidos": ["Cálculo Integral (5.º semestre)"],
    "tipo": "hotspot",
    "destino": { "hotspot": "edificio-3" },
    "selector": "#hotspots .hotspot[data-id=\"edificio-3\"]"
  },
  {
    "id": "hangar",
    "nombre": "Hangar",
    "lugar": "el Hangar",
    "descripcion": "Taller de aeronáutica, a la derecha de la escena final del recorrido. Semestre 5.",
    "contenidos": ["Electrónica (laboratorio virtual)", "Materiales Aeronáuticos (ensayo de tensión)"],
    "tipo": "hotspot",
    "destino": { "hotspot": "hangar" },
    "selector": "#hotspots .hotspot[data-id=\"hangar\"]"
  },
  {
    "id": "simulador",
    "nombre": "Laboratorio de electrónica",
    "lugar": "el Hangar, materia Electrónica",
    "descripcion": "Simulador de circuitos con placas tipo Arduino. Se abre desde la materia Electrónica del Hangar.",
    "contenidos": ["Modo Práctica", "Modo Aprender (10 lecciones guiadas)"],
    "tipo": "hotspot",
    "destino": { "hotspot": "hangar" },
    "selector": "#hotspots .hotspot[data-id=\"hangar\"]"
  },
  {
    "id": "informacion",
    "nombre": "Información",
    "lugar": "la sección «Acerca del proyecto»",
    "descripcion": "Sección de información del proyecto, debajo del recorrido.",
    "contenidos": ["Reto", "Justificación", "Impacto social", "Vinculación", "Socialización", "Difusión", "Evidencia integradora"],
    "tipo": "seccion",
    "destino": { "seccion": "informacion" },
    "selector": "#informacion"
  },
  {
    "id": "reto",
    "nombre": "Reto",
    "lugar": "la sección «Reto»",
    "descripcion": "Qué se propone construir el proyecto.",
    "contenidos": ["Reto del proyecto"],
    "tipo": "seccion",
    "destino": { "seccion": "reto" },
    "selector": "#info-reto",
    "respaldo": "informacion"
  },
  {
    "id": "justificacion",
    "nombre": "Justificación",
    "lugar": "la sección «Justificación»",
    "descripcion": "Por qué se hace el proyecto.",
    "contenidos": ["Justificación del proyecto"],
    "tipo": "seccion",
    "destino": { "seccion": "justificacion" },
    "selector": "#info-justificacion",
    "respaldo": "informacion"
  },
  {
    "id": "impacto-social",
    "nombre": "Impacto social",
    "lugar": "la sección «Impacto social»",
    "descripcion": "Qué beneficios busca el proyecto.",
    "contenidos": ["Impacto social del proyecto"],
    "tipo": "seccion",
    "destino": { "seccion": "impacto-social" },
    "selector": "#info-impacto-social",
    "respaldo": "informacion"
  },
  {
    "id": "vinculacion",
    "nombre": "Vinculación",
    "lugar": "la sección «Vinculación»",
    "descripcion": "Con quién se vincula el proyecto, dentro y fuera del plantel.",
    "contenidos": ["Vinculación interna", "Vinculación externa"],
    "tipo": "seccion",
    "destino": { "seccion": "vinculacion" },
    "selector": "#info-vinculacion",
    "respaldo": "informacion"
  },
  {
    "id": "socializacion",
    "nombre": "Socialización",
    "lugar": "la sección «Socialización»",
    "descripcion": "Dónde se presenta el proyecto.",
    "contenidos": ["Socialización del proyecto"],
    "tipo": "seccion",
    "destino": { "seccion": "socializacion" },
    "selector": "#info-socializacion",
    "respaldo": "informacion"
  },
  {
    "id": "difusion",
    "nombre": "Difusión",
    "lugar": "la sección «Difusión»",
    "descripcion": "Por qué medios se difunde el proyecto.",
    "contenidos": ["Difusión del proyecto"],
    "tipo": "seccion",
    "destino": { "seccion": "difusion" },
    "selector": "#info-difusion",
    "respaldo": "informacion"
  },
  {
    "id": "evidencia-integradora",
    "nombre": "Evidencia integradora",
    "lugar": "la sección «Evidencia integradora»",
    "descripcion": "El producto final del proyecto.",
    "contenidos": ["Evidencia integradora"],
    "tipo": "seccion",
    "destino": { "seccion": "evidencia-integradora" },
    "selector": "#info-evidencia-integradora",
    "respaldo": "informacion"
  },
  {
    "id": "objetivo",
    "nombre": "Objetivo",
    "lugar": "la sección «Objetivo»",
    "descripcion": "",
    "contenidos": [],
    "tipo": "seccion",
    "destino": { "seccion": "objetivo" },
    "selector": "#info-objetivo",
    "respaldo": "informacion"
  }
];
