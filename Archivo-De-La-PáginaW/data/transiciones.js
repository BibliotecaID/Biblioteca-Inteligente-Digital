/* Secuencias de frames, vistas (estados de reposo) y registro declarativo de transiciones.
   - Una secuencia = carpeta de imágenes numeradas que el scroll recorre frame a frame (sin video).
   - Una vista = una imagen fija. Es el reposo y el fallback de cualquier transición.
     Con "frame" la vista reposa sobre un frame de una secuencia (la misma imagen que deja el scroll,
     sin salto); "still" es su foto fija y el respaldo si la secuencia no existe.
   - Una transición = { id, from, to, type: 'scrub' | 'auto', returnId? }.
     · 'scrub': la controla el scroll; "secuencia" = id de la secuencia de frames y
                "tramo" = [inicio, fin] del progreso de scroll (0 a 1). Después del último tramo
                empieza la zona de pausa: el último frame queda fijo y aparecen los puntos.
     · 'auto' : video convencional que se reproduce solo (acercamiento a un edificio, regreso con X).
                "src" = nombre base del video en videos/ (copia de Videos-Transiciones).
                "velocidad" (opcional) = velocidad de reproducción de ese video (1 = normal); si falta,
                se usa VIDEO_PLAYBACK_RATE de js/core/config.js.
   - NO hay campo "status": un video está listo si su nombre base (src) aparece en data/assets.js.
     Si no aparece, la transición se resuelve con un fundido entre las imágenes de from y to.
   - "reservado: true" = pieza futura todavía sin vista de destino; no genera avisos. */
window.BID_DATA = window.BID_DATA || {};

/* Los archivos se llaman prefijo + número con ceros + '.' + extensión (frame_0001.webp … frame_0511.webp).
   Para cambiar la secuencia: reemplazar los archivos de la carpeta y ajustar "total" (y ancho/alto). */
window.BID_DATA.secuencias = {
  'transicion-principal': {
    carpeta: 'frames',  // copia de Frames-Transicion-Principal dentro de esta carpeta (27-nov-2026)
    prefijo: 'frame_',
    digitos: 4,
    extension: 'webp',
    primero: 1,
    total: 511,
    ancho: 1920,
    alto: 1080
  }
};

window.BID_DATA.vistas = {
  'superior':             { still: 'foto-superior-instalaciones',    nombre: 'Vista superior de las instalaciones',
                            frame: { secuencia: 'transicion-principal', numero: 1 } },
  'panoramica-izquierda': { still: 'foto-panoramica-lado-izquierdo', nombre: 'Panorámica, lado izquierdo' },
  /* Escena final del recorrido: sobre ella viven los puntos (data/edificios.js). */
  'panoramica-derecha':   { still: 'foto-panoramica-lado-derecho',   nombre: 'Panorámica del plantel',
                            frame: { secuencia: 'transicion-principal', numero: 'ultimo' } },
  'edificio-1':           { still: 'foto-frontal-edificio-1',        nombre: 'Frente del edificio 1' },
  'edificio-2':           { still: 'foto-frontal-edificio-2',        nombre: 'Frente del edificio 2' },
  'edificio-3':           { still: 'foto-frontal-edificio-3',        nombre: 'Frente del edificio 3' },
  'hangar':               { still: 'foto-frontal-hangar-1',          nombre: 'Frente del hangar' }
};

window.BID_DATA.transiciones = [
  /* --- Recorrido principal: secuencia de frames controlada por scroll ------------------------ */
  { id: 'recorrido-principal', from: 'superior', to: 'panoramica-derecha', type: 'scrub', tramo: [0, 0.88],
    secuencia: 'transicion-principal' },

  /* --- Videos de acercamiento a cada punto (convencionales, sin scroll) ----------------------
     Integrados el 22-nov-2026 (los 4 están en data/assets.js). Cada uno se reproduce solo al elegir
     su punto en la escena final y termina en la vista frontal de su edificio (js/core/transition-manager.js);
     js/ui/video-preload.js los precarga al llegar a la escena final.
     Para cambiar uno: copiar el video nuevo a videos/ y ajustar su nombre en data/assets.js.
     Continuidad: primer fotograma = último frame del recorrido; último = foto frontal del edificio. */
  /* Edificio izquierdo (primero y segundo semestre) */
  { id: 'panoramica-derecha-a-edificio-1', from: 'panoramica-derecha', to: 'edificio-1', type: 'auto',
    src: 'video-transicion-panoramica-derecha-a-edificio-1', returnId: 'edificio-1-a-panoramica-derecha' },
  /* Edificio central (tercero y cuarto semestre) */
  { id: 'panoramica-derecha-a-edificio-2', from: 'panoramica-derecha', to: 'edificio-2', type: 'auto',
    src: 'video-transicion-panoramica-derecha-a-edificio-2', returnId: 'edificio-2-a-panoramica-derecha' },
  /* Edificio derecho (quinto y sexto semestre) */
  { id: 'panoramica-derecha-a-edificio-3', from: 'panoramica-derecha', to: 'edificio-3', type: 'auto',
    src: 'video-transicion-panoramica-derecha-a-edificio-3', returnId: 'edificio-3-a-panoramica-derecha' },
  /* Hangar */
  { id: 'panoramica-derecha-a-hangar', from: 'panoramica-derecha', to: 'hangar', type: 'auto',
    src: 'video-transicion-panoramica-derecha-a-hangar', returnId: 'hangar-a-panoramica-derecha' },

  /* --- Regreso con X (exportados ya invertidos) --------------------------------------------- */
  { id: 'edificio-1-a-panoramica-derecha', from: 'edificio-1', to: 'panoramica-derecha', type: 'auto',
    src: 'video-transicion-edificio-1-a-panoramica-derecha', returnId: 'panoramica-derecha-a-edificio-1' },
  { id: 'edificio-2-a-panoramica-derecha', from: 'edificio-2', to: 'panoramica-derecha', type: 'auto',
    src: 'video-transicion-edificio-2-a-panoramica-derecha', returnId: 'panoramica-derecha-a-edificio-2' },
  { id: 'edificio-3-a-panoramica-derecha', from: 'edificio-3', to: 'panoramica-derecha', type: 'auto',
    src: 'video-transicion-edificio-3-a-panoramica-derecha', returnId: 'panoramica-derecha-a-edificio-3' },
  { id: 'hangar-a-panoramica-derecha', from: 'hangar', to: 'panoramica-derecha', type: 'auto',
    src: 'video-transicion-hangar-a-panoramica-derecha', returnId: 'panoramica-derecha-a-hangar' },

  /* --- Reservadas (futuro): pasillo del edificio al salón y regreso ------------------------- */
  { id: 'edificio-1-a-salon', from: 'edificio-1', to: 'salon-edificio-1', type: 'auto', reservado: true,
    src: 'video-transicion-edificio-1-a-salon', returnId: 'salon-a-edificio-1' },
  { id: 'edificio-2-a-salon', from: 'edificio-2', to: 'salon-edificio-2', type: 'auto', reservado: true,
    src: 'video-transicion-edificio-2-a-salon', returnId: 'salon-a-edificio-2' },
  { id: 'edificio-3-a-salon', from: 'edificio-3', to: 'salon-edificio-3', type: 'auto', reservado: true,
    src: 'video-transicion-edificio-3-a-salon', returnId: 'salon-a-edificio-3' },
  { id: 'salon-a-edificio-1', from: 'salon-edificio-1', to: 'edificio-1', type: 'auto', reservado: true,
    src: 'video-transicion-salon-a-edificio-1', returnId: 'edificio-1-a-salon' },
  { id: 'salon-a-edificio-2', from: 'salon-edificio-2', to: 'edificio-2', type: 'auto', reservado: true,
    src: 'video-transicion-salon-a-edificio-2', returnId: 'edificio-2-a-salon' },
  { id: 'salon-a-edificio-3', from: 'salon-edificio-3', to: 'edificio-3', type: 'auto', reservado: true,
    src: 'video-transicion-salon-a-edificio-3', returnId: 'edificio-3-a-salon' }
];
