/* Secuencia de frames controlada por scroll: muestra el frame que pide el recorrido.
   No hay reproducción: el frame visible depende SOLO de la posición de scroll (adelante y atrás).

   Por qué <img> apilados y no <canvas>: decodificar un frame 1080p cuesta decenas de ms. En Chrome,
   canvas.drawImage() y createImageBitmap() decodifican en el hilo principal (la página se traba);
   img.decode() decodifica FUERA del hilo principal y el navegador conserva lo ya decodificado.
   (Medido en este equipo: ~60-80 ms por frame; con canvas eran bloqueos de 60-90 ms por frame.)

   - Lectura (disco → memoria, datos comprimidos): primero los frames cercanos al pedido y, en segundo
     plano, el resto en orden piramidal (1 de cada 64, 32, 16… hasta todos), así un salto de scroll
     siempre encuentra un frame cercano ya leído. Nunca más de FRAME_LOAD_PARALLEL a la vez.
   - Decodificación: una a la vez (el navegador las hace en fila) y lo decodificado queda en la caché
     del navegador: volver a pedirlo cuesta ~0 ms. Por eso, en cada reposo (intro, pausas del scroll)
     se adelantan los frames que siguen (FRAME_WARM_AHEAD / FRAME_WARM_BEHIND): el siguiente avance
     encuentra sus frames ya listos y se ve completo, frame por frame.
   - Si el scroll va más rápido de lo que el equipo decodifica, se pide el frame donde ESTARÁ el scroll
     cuando termine la decodificación: se saltan frames intermedios de forma pareja en vez de atrasarse.
   - Mostrar: el frame nuevo se pone ENCIMA del anterior (nunca hay un hueco ni un destello) y solo si
     queda entre el que se ve y el destino del scroll (nunca retrocede). Si se saltaron frames, entra
     con una mezcla corta (FRAME_BLEND_MS) que suaviza el corte.
   - En reposo queda exactamente el frame de la posición de scroll.
   js/ui/stage.js llama a setProgress() + paint() en cada frame de animación mientras hay movimiento;
   onChange avisa cuando cambió el frame visible. */
(function () {
  'use strict';

  var BID = window.BID = window.BID || {};

  var DECODE_TIMEOUT_MS = 1500;   // si decode() no contesta (pestaña en segundo plano) se muestra igual
  var CALIENTES_INICIAL = 200;    // frames que se suponen vivos en la caché del navegador (se ajusta solo)
  var FRIO_MS = 25;               // una decodificación más lenta que esto NO salió de la caché

  /* Orden de la lectura de fondo: extremos, luego 1 de cada 64, 32, 16, 8, 4, 2 y todos. */
  function ordenPiramidal(total) {
    var visto = new Uint8Array(total);
    var lista = [];
    var paso;
    var i;
    function agregar(indice) {
      if (visto[indice]) return;
      visto[indice] = 1;
      lista.push(indice);
    }
    agregar(0);
    agregar(total - 1);
    for (paso = 64; paso >= 1; paso >>= 1) {
      for (i = 0; i < total; i += paso) agregar(i);
    }
    return lista;
  }

  /* def: entrada de BID_DATA.secuencias (+ id). capa: contenedor donde se apilan los <img>.
     onChange: cambió el frame visible (o la secuencia falló). */
  BID.createFrameSequence = function (def, capa, onChange) {
    var cfg = BID.config;
    var util = BID.util;
    var total = def.total;
    var paralelo = Math.max(1, cfg.FRAME_LOAD_PARALLEL || 6);
    var tibiosAdelante = Math.max(0, cfg.FRAME_WARM_AHEAD || 0);
    var tibiosAtras = Math.max(0, cfg.FRAME_WARM_BEHIND || 0);
    var mezclaMs = Math.max(0, cfg.FRAME_BLEND_MS || 0);
    var tau = Math.max(1, cfg.SCRUB_SMOOTHING_MS || 1);

    var imgs = new Array(total);         // <img> de cada frame (se crea al leerlo)
    var estado = new Uint8Array(total);  // 0 sin pedir · 1 leyendo · 2 leído · 3 no existe o falló
    var caliente = new Uint8Array(total);// 1 = se supone decodificado en la caché del navegador
    var cola = [];                       // los calientes, del más viejo al más nuevo
    var capacidad = CALIENTES_INICIAL;   // tamaño de la cola; baja si se detecta que la caché es más chica
    var anims = {};                      // índice → mezcla de entrada en curso
    var nLeyendo = 0;
    var nLeidos = 0;
    var nErrores = 0;
    var fondo = ordenPiramidal(total);
    var cursorFondo = 0;

    var pos = 0;            // posición suavizada del scroll, en frames (decimal)
    var posFinal = 0;       // dónde quedará cuando termine la inercia
    var objetivo = 0;       // frame de la posición suavizada
    var direccion = 1;
    var mostrado = -1;      // frame que se ve; -1 = todavía nada
    var enVuelo = -1;       // frame frío que se está decodificando (uno a la vez)
    var rapido = -1;        // frame caliente que se está pidiendo para mostrar (no espera turno)
    var tDecod = 60;        // ms que tarda una decodificación en frío (promedio móvil)
    var fallida = false;

    function avisar() {
      if (onChange) onChange();
    }

    function valido(i) {
      return i >= 0 && i < total;
    }

    /* El índice pedido, o el más cercano si ese archivo no existe. -1 si no hay ninguno. */
    function existente(i) {
      var d;
      if (estado[i] !== 3) return i;
      for (d = 1; d < total; d++) {
        if (valido(i - d) && estado[i - d] !== 3) return i - d;
        if (valido(i + d) && estado[i + d] !== 3) return i + d;
      }
      return -1;
    }

    /* --- Lectura ------------------------------------------------------------------------------- */
    function leer(i) {
      var img = new Image();
      estado[i] = 1;
      nLeyendo += 1;
      img.className = 'stage__frame';
      img.alt = '';
      img.decoding = 'async';
      img.draggable = false;
      img.bidFrame = i;
      /* Dimensiones reales declaradas (el tamaño en pantalla lo pone css/stage.css). */
      if (def.ancho && def.alto) {
        img.width = def.ancho;
        img.height = def.alto;
      }
      img.onload = function () {
        estado[i] = 2;
        imgs[i] = img;
        nLeyendo -= 1;
        nLeidos += 1;
        bombear();
      };
      img.onerror = function () {
        estado[i] = 3;
        nLeyendo -= 1;
        nErrores += 1;
        /* Si no aparece ningún frame la secuencia no existe: el stage usa fundido entre imágenes. */
        if (!nLeidos && nErrores >= 3 && !fallida) {
          fallida = true;
          util.warn('No se encontró la secuencia de frames "' + def.id + '" en ' + def.carpeta + ': el recorrido usa fundido entre imágenes.');
        }
        bombear();
        avisar();
      };
      img.src = BID.assets.frameUrl(def.id, def.primero + i);
    }

    /* Siguiente frame sin pedir cerca del objetivo (más lejos en la dirección del scroll), o -1. */
    function cercanoSinLeer() {
      var k;
      var i;
      for (k = 0; k <= 64; k++) {
        i = objetivo + k * direccion;
        if (valido(i) && estado[i] === 0) return i;
        i = objetivo - k * direccion;
        if (k <= 16 && valido(i) && estado[i] === 0) return i;
      }
      return -1;
    }

    function bombearLectura() {
      var i;
      while (nLeyendo < paralelo) {
        i = cercanoSinLeer();
        if (i === -1) {
          while (cursorFondo < fondo.length && estado[fondo[cursorFondo]] !== 0) cursorFondo += 1;
          if (cursorFondo >= fondo.length) return;
          i = fondo[cursorFondo];
        }
        leer(i);
      }
    }

    /* --- Caché del navegador: qué se supone ya decodificado ---------------------------------------- */
    function marcarCaliente(i) {
      var donde;
      if (caliente[i]) {
        donde = cola.indexOf(i);
        if (donde !== -1) cola.splice(donde, 1);
      }
      caliente[i] = 1;
      cola.push(i);
      while (cola.length > capacidad) caliente[cola.shift()] = 0;
    }

    /* Un frame que se suponía en caché tardó en decodificar: el navegador ya soltó ese y los más
       viejos. La cola se recorta y, desde ahora, se adelantan menos frames. */
    function cacheMasChica(i) {
      var donde = cola.indexOf(i);
      if (donde === -1) return;
      cola.splice(0, donde + 1).forEach(function (viejo) { caliente[viejo] = 0; });
      capacidad = Math.max(12, cola.length);
    }

    /* --- Qué pedir ------------------------------------------------------------------------------------ */
    function destino() {
      return existente(util.clamp(Math.round(posFinal), 0, total - 1));
    }

    /* Frame donde estará el scroll suavizado dentro de "ms", sin pasarse del destino. */
    function prediccion(ms) {
      var falta = posFinal - pos;
      return existente(util.clamp(Math.round(posFinal - falta * Math.exp(-ms / tau)), 0, total - 1));
    }

    /* Frame cercano al que se ve que todavía no está en caché (primero hacia donde va el scroll), o -1. */
    function vecinoTibio() {
      var adelante = Math.min(tibiosAdelante, Math.floor(capacidad * 0.6));
      var atras = Math.min(tibiosAtras, Math.floor(capacidad * 0.2));
      var k;
      var i;
      if (mostrado === -1) return -1;
      for (k = 1; k <= Math.max(adelante, atras); k++) {
        i = mostrado + k * direccion;
        if (k <= adelante && valido(i) && estado[i] === 2 && !caliente[i]) return i;
        i = mostrado - k * direccion;
        if (k <= atras && valido(i) && estado[i] === 2 && !caliente[i]) return i;
      }
      return -1;
    }

    /* Devuelve un frío utilizable: si aún no se lee de disco lo pide y contesta -1 (se reintenta al leerlo). */
    function leido(i) {
      if (i === -1 || estado[i] === 2) return i;
      if (estado[i] === 0) leer(i);
      return -1;
    }

    function bombear() {
      var meta;
      var sentido;
      var ahora;
      var listo = -1;    // frame en caché que conviene mostrar ya
      var frio = -1;     // frame que hay que decodificar para poder mostrarlo
      var i;
      if (fallida) return;

      meta = destino();
      if (mostrado === -1) {
        frio = leido(existente(objetivo));
      } else {
        if (meta !== -1 && meta !== mostrado) {
          sentido = meta > mostrado ? 1 : -1;
          /* El frame de este instante; si no está en caché, el más cercano que sí lo esté entre lo que se ve y él. */
          ahora = prediccion(16);
          for (i = ahora; i !== -1 && (i - mostrado) * sentido > 0; i -= sentido) {
            if (caliente[i] && estado[i] === 2) { listo = i; break; }
          }
          /* Si falta decodificar, se pide el frame de cuando termine la decodificación (no el de ahora). */
          if (listo !== ahora) {
            i = prediccion(tDecod + 16);
            if (i !== -1 && (i - mostrado) * sentido > 0 && !caliente[i]) frio = leido(i);
          }
        }
      }

      if (listo !== -1 && rapido === -1) pedir(listo, true);
      if (enVuelo === -1) {
        /* Solo en reposo se adelantan los frames que siguen: las peticiones de decodificación hacen
           fila en el navegador y, en movimiento, la fila debe quedar libre para lo que se va a mostrar. */
        if (frio === -1 && mostrado !== -1 && meta === mostrado && rapido === -1) frio = vecinoTibio();
        if (frio !== -1) pedir(frio, false);
      }
      bombearLectura();
    }

    /* --- Mostrar ------------------------------------------------------------------------------------ */
    /* Quita los <img> tapados por uno ya opaco (el de más arriba que no está mezclando). Debajo de
       ese se deja UNO más como respaldo: si el navegador tarda un instante en pintar el nuevo, se ve
       el frame anterior y no la imagen fija del fondo. */
    function limpiar() {
      var hijos = capa.children;
      var tope = -1;
      var i;
      for (i = hijos.length - 1; i >= 0; i--) {
        if (!anims[hijos[i].bidFrame]) { tope = i; break; }
      }
      /* Demasiadas mezclas encimadas (equipo rápido): la más antigua se da por terminada. */
      if (tope === -1 && hijos.length > 4) tope = hijos.length - 3;
      for (i = tope - 2; i >= 0; i--) capa.removeChild(hijos[i]);
    }

    function mostrar(i) {
      var img = imgs[i];
      var salto = mostrado === -1 ? 0 : Math.abs(i - mostrado);
      var anim = null;
      if (anims[i]) {
        anim = anims[i];
        delete anims[i];
        anim.cancel();
        anim = null;
      }
      capa.appendChild(img);
      if (mezclaMs && salto > 1 && img.animate) {
        anim = img.animate([{ opacity: 0 }, { opacity: 1 }], { duration: mezclaMs, easing: 'linear' });
        anims[i] = anim;
        anim.onfinish = anim.oncancel = function () {
          if (anims[i] !== anim) return;
          delete anims[i];
          limpiar();
        };
      }
      mostrado = i;
      limpiar();
    }

    /* ¿Sirve mostrar el frame recién decodificado? Solo si queda entre lo que se ve y el destino. */
    function sirve(i) {
      var meta;
      if (mostrado === -1) return true;
      if (i === mostrado) return false;
      meta = destino();
      return i >= Math.min(mostrado, meta) && i <= Math.max(mostrado, meta);
    }

    /* Pide la decodificación de un frame. urgente = ya está en caché y es para mostrar ahora (no ocupa
       el turno de las decodificaciones en frío). Al terminar se muestra si todavía sirve. */
    function pedir(i, urgente) {
      var img = imgs[i];
      var t0 = window.performance.now();
      /* Con otra petición en la fila el tiempo medido incluye la espera: no dice nada de la caché. */
      var enFila = enVuelo !== -1 || rapido !== -1;
      var hecho = false;
      var reloj;

      function fin(ok, sinMedir) {
        var dt = window.performance.now() - t0;
        if (hecho) return;
        hecho = true;
        window.clearTimeout(reloj);
        if (urgente) rapido = -1; else enVuelo = -1;
        if (ok) {
          if (!sinMedir) {
            if (dt > FRIO_MS && !enFila) {
              /* Frío de verdad. Si se suponía en caché, la caché es más chica; si era nuevo, se
                 vuelve a probar poco a poco una caché más grande (el tamaño se ajusta solo). */
              if (caliente[i]) cacheMasChica(i);
              else if (capacidad < CALIENTES_INICIAL) capacidad += 1;
              tDecod = util.clamp(tDecod * 0.7 + dt * 0.3, FRIO_MS, 250);
            }
            marcarCaliente(i);
          }
          if (sirve(i)) {
            mostrar(i);
            avisar();
          }
        } else {
          estado[i] = 3;
          caliente[i] = 0;
          nErrores += 1;
          avisar();
        }
        bombear();
      }

      if (urgente) rapido = i; else enVuelo = i;
      reloj = window.setTimeout(function () { fin(true, true); }, DECODE_TIMEOUT_MS);
      if (img.decode) img.decode().then(function () { fin(true, false); }, function () { fin(false, false); });
      else fin(true, true);
    }

    bombear();

    return {
      capa: capa,
      total: total,

      /* fraccion: posición suavizada (0 = primer frame, 1 = último). fraccionFinal: dónde quedará
         el scroll cuando termine la inercia (si se omite, la misma). */
      setProgress: function (fraccion, fraccionFinal) {
        var nuevo;
        pos = util.clamp(fraccion, 0, 1) * (total - 1);
        posFinal = fraccionFinal == null ? pos : util.clamp(fraccionFinal, 0, 1) * (total - 1);
        nuevo = Math.round(pos);
        if (nuevo !== objetivo) {
          direccion = nuevo > objetivo ? 1 : -1;
          objetivo = nuevo;
        }
      },

      /* Se llama en cada frame de animación: pide lo que falte. */
      paint: bombear,

      /* true si ya se ve exactamente el frame de la posición de scroll. */
      settled: function () {
        return !fallida && mostrado !== -1 && mostrado === existente(objetivo);
      },

      /* true si ya hay algún frame a la vista (la capa se puede mostrar sin destello). */
      hasFrame: function () {
        return mostrado !== -1;
      },

      /* true si la secuencia no existe: el stage cae al fundido entre imágenes. */
      failed: function () {
        return fallida;
      },

      /* Para ?debug=1: números de frame en base 1, como los archivos. */
      info: function () {
        return { frame: mostrado + 1, pedido: objetivo + 1, total: total, leidos: nLeidos, errores: nErrores, decodMs: Math.round(tDecod), enCache: cola.length };
      }
    };
  };
})();
