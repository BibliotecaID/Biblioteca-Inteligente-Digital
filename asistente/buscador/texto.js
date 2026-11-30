/* Herramientas de texto del buscador: normalizar, separar en palabras, aplicar abreviaturas y sinónimos,
   y medir parecido entre palabras (distancia de edición + n-gramas) para tolerar errores de ortografía.
   No contiene palabras ni frases: todas vienen de asistente/datos/lexico.js. */
(function () {
  'use strict';

  var A = window.BID.asistente;

  /* minúsculas, sin acentos, sin signos; "¿Dónde está el Hangar?" → "donde esta el hangar" */
  function normalizar(texto) {
    var t = String(texto == null ? '' : texto).toLowerCase();
    if (t.normalize) t = t.normalize('NFD').replace(/[̀-ͯ]/g, '');
    t = t.replace(/[²]/g, '2').replace(/[³]/g, '3');
    return t.replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  /* Distancia de edición (Levenshtein con transposición de dos letras vecinas). */
  function distancia(a, b) {
    var i, j, costo, filaAnt2, filaAnt, fila;
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    filaAnt2 = [];
    filaAnt = [];
    for (j = 0; j <= b.length; j++) filaAnt[j] = j;
    for (i = 1; i <= a.length; i++) {
      fila = [i];
      for (j = 1; j <= b.length; j++) {
        costo = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
        fila[j] = Math.min(filaAnt[j] + 1, fila[j - 1] + 1, filaAnt[j - 1] + costo);
        if (i > 1 && j > 1 && a.charAt(i - 1) === b.charAt(j - 2) && a.charAt(i - 2) === b.charAt(j - 1)) {
          fila[j] = Math.min(fila[j], filaAnt2[j - 2] + 1);
        }
      }
      filaAnt2 = filaAnt;
      filaAnt = fila;
    }
    return filaAnt[b.length];
  }

  function trigramas(p) {
    var s = ' ' + p + ' ';
    var lista = [];
    var i;
    for (i = 0; i < s.length - 2; i++) lista.push(s.substr(i, 3));
    return lista;
  }

  /* Coeficiente de Dice sobre trigramas: 1 = iguales, 0 = nada en común. */
  function dice(a, b) {
    var ta = trigramas(a);
    var tb = trigramas(b);
    var usados = {};
    var comunes = 0;
    var i, j;
    for (i = 0; i < ta.length; i++) {
      for (j = 0; j < tb.length; j++) {
        if (!usados[j] && ta[i] === tb[j]) { usados[j] = true; comunes++; break; }
      }
    }
    return (2 * comunes) / (ta.length + tb.length);
  }

  /* Parecido entre dos palabras ya normalizadas (0 a 1). Los números solo valen si son iguales
     ("edificio 2" no debe confundirse con "edificio 3"). */
  function similitud(a, b) {
    var largo, corto, d, s;
    if (a === b) return 1;
    if (/^\d+$/.test(a) || /^\d+$/.test(b)) return 0;
    largo = Math.max(a.length, b.length);
    corto = Math.min(a.length, b.length);
    if (corto >= 4 && (a.indexOf(b) === 0 || b.indexOf(a) === 0)) return 0.9; // plural, derivada/derivadas
    if (corto < 3) return 0;
    d = distancia(a, b);
    if (largo >= 4 && d === 1) return 0.85;
    if (largo >= 7 && d === 2) return 0.75;
    s = dice(a, b);
    return s >= A.config.SIMILITUD_PALABRA_MIN ? s * 0.8 : 0;
  }

  /* Prepara el léxico una sola vez: índices de palabras vacías, abreviaturas y sinónimos. */
  var lex = null;

  function lexico() {
    var datos;
    var formas = [];
    if (lex) return lex;
    datos = (window.BID_DATA.asistente || {}).lexico || {};
    lex = { vacias: {}, abreviaturas: {}, frases: [], palabras: {} };
    (datos.vacias || []).forEach(function (p) { lex.vacias[normalizar(p)] = true; });
    Object.keys(datos.abreviaturas || {}).forEach(function (k) {
      lex.abreviaturas[normalizar(k)] = normalizar(datos.abreviaturas[k]);
    });
    (datos.sinonimos || []).forEach(function (grupo) {
      var canonica = normalizar(grupo[0]);
      grupo.forEach(function (forma) {
        var f = normalizar(forma);
        if (!f || f === canonica) return;
        formas.push({ forma: f, canonica: canonica });
      });
    });
    formas.forEach(function (x) {
      if (x.forma.indexOf(' ') !== -1) lex.frases.push(x);
      else lex.palabras[x.forma] = x.canonica;
    });
    /* las frases más largas primero: "modulo de young" antes que "modulo" */
    lex.frases.sort(function (a, b) { return b.forma.length - a.forma.length; });
    lex.datos = datos;
    return lex;
  }

  function aplicarAbreviaturas(normal) {
    var L = lexico();
    return normal.split(' ').map(function (p) {
      return Object.prototype.hasOwnProperty.call(L.abreviaturas, p) ? L.abreviaturas[p] : p;
    }).join(' ');
  }

  /* Cambia frases y palabras sinónimas por su forma principal. Exacto, o con un error de ortografía
     en palabras de 5 letras o más ("hangr" → "hangar"). */
  function aplicarSinonimos(normal) {
    var L = lexico();
    var t = ' ' + normal + ' ';
    L.frases.forEach(function (x) {
      while (t.indexOf(' ' + x.forma + ' ') !== -1) t = t.replace(' ' + x.forma + ' ', ' ' + x.canonica + ' ');
    });
    return t.trim().split(' ').map(function (p) {
      var forma;
      if (!p) return p;
      if (Object.prototype.hasOwnProperty.call(L.palabras, p)) return L.palabras[p];
      if (p.length >= 5 && !L.vacias[p]) {
        for (forma in L.palabras) {
          if (Object.prototype.hasOwnProperty.call(L.palabras, forma) && forma.length >= 5 &&
              distancia(p, forma) === 1) return L.palabras[forma];
        }
      }
      return p;
    }).join(' ');
  }

  /* Texto → forma comparable completa: normalizado, abreviaturas y sinónimos. */
  function preparar(texto) {
    return aplicarSinonimos(aplicarAbreviaturas(normalizar(texto)));
  }

  /* Texto → palabras que cuentan para buscar (sin vacías ni repetidas). */
  function palabras(texto) {
    var L = lexico();
    var vistas = {};
    return preparar(texto).split(' ').filter(function (p) {
      if (!p || L.vacias[p] || vistas[p]) return false;
      vistas[p] = true;
      return true;
    });
  }

  /* ¿El texto (normalizado con abreviaturas) contiene la frase como palabras completas? */
  function contieneFrase(normal, frase) {
    var f = aplicarAbreviaturas(normalizar(frase));
    return !!f && (' ' + normal + ' ').indexOf(' ' + f + ' ') !== -1;
  }

  A.texto = {
    normalizar: normalizar,
    distancia: distancia,
    dice: dice,
    similitud: similitud,
    lexico: lexico,
    aplicarAbreviaturas: aplicarAbreviaturas,
    preparar: preparar,
    palabras: palabras,
    contieneFrase: contieneFrase
  };
})();
