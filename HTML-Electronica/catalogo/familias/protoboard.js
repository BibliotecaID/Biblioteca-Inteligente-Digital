/* =====================================================================================================
   FAMILIA · PROTOBOARD (830, 400 y 170 puntos)
   -----------------------------------------------------------------------------------------------------
   Conexiones internas como en la vida real:
   - Cada columna numerada está unida en dos mitades: filas a–e y filas f–j (el canal central las separa).
   - Cada riel de alimentación es una tira continua; en la de 830 puede ir "dividido" a la mitad.
   Los orificios son pines (capa 0): cualquier pata que caiga encima queda conectada (el "imán").
   Nombres de pin: "a12" (fila a, columna 12), "rs+7" (riel superior +, orificio 7), "ri-3" (riel inferior −).
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, S = LAB.svg;

  var FILAS = 'abcdefghij';

  /** Medidas de cada tamaño. y de cada fila y de los rieles; x de la columna 1. */
  var TAM = {
    '830': { cols: 63, x0: 30, w: 680, h: 210, filas: [50, 60, 70, 80, 90, 120, 130, 140, 150, 160], rieles: [10, 20, 190, 200], ranuras: 60, rx0: 40 },
    '400': { cols: 30, x0: 30, w: 350, h: 210, filas: [50, 60, 70, 80, 90, 120, 130, 140, 150, 160], rieles: [10, 20, 190, 200], ranuras: 30, rx0: 40 },
    '170': { cols: 17, x0: 20, w: 200, h: 150, filas: [20, 30, 40, 50, 60, 90, 100, 110, 120, 130], rieles: null }
  };
  var RIELES = [{ id: 'rs+', nombre: 'Riel superior +' }, { id: 'rs-', nombre: 'Riel superior −' },
    { id: 'ri+', nombre: 'Riel inferior +' }, { id: 'ri-', nombre: 'Riel inferior −' }];

  /** Calcula orificios y grupos internos (en caché por tamaño + tipo de riel). */
  var cache = {};
  function geometria(tam, dividido) {
    var k = tam + (dividido ? 'd' : 'c');
    if (cache[k]) return cache[k];
    var t = TAM[tam] || TAM['830'];
    var pines = [], grupos = [];
    for (var c = 1; c <= t.cols; c++) {
      var x = t.x0 + (c - 1) * 10, arriba = [], abajo = [];
      for (var f = 0; f < 10; f++) {
        var id = FILAS[f] + c;
        pines.push(LAB.pin(id, x, t.filas[f], 'Fila ' + FILAS[f] + ', columna ' + c, [], { hueco: true }));
        (f < 5 ? arriba : abajo).push(id);
      }
      grupos.push(arriba, abajo);
    }
    if (t.rieles) {
      for (var r = 0; r < 4; r++) {
        var izq = [], der = [], n = 0;
        for (var s = 0; s < t.ranuras; s++) {
          if (s % 6 === 5) continue;
          n++;
          var rid = RIELES[r].id + n;
          pines.push(LAB.pin(rid, t.rx0 + s * 10, t.rieles[r], RIELES[r].nombre + ', orificio ' + n,
            [RIELES[r].id.slice(-1) === '+' ? 'Riel +' : 'Riel −'], { hueco: true }));
          (dividido && s >= t.ranuras / 2 ? der : izq).push(rid);
        }
        grupos.push(izq);
        if (der.length) grupos.push(der);
      }
    }
    cache[k] = { pines: pines, grupos: grupos, t: t };
    return cache[k];
  }

  LAB.familia('protoboard', {
    capa: 0,
    propsBase: { tamano: '830', rieles: 'continuo', numeros: true },

    caja: function (pz) { var t = TAM[pz.props.tamano] || TAM['830']; return { x: 0, y: 0, w: t.w, h: t.h }; },

    pines: function (pz) {
      var g = geometria(pz.props.tamano, pz.props.rieles === 'dividido');
      // copia superficial: cada pieza necesita su propio arreglo (se le cuelga porId)
      return g.pines.slice();
    },

    internos: function (pz) { return geometria(pz.props.tamano, pz.props.rieles === 'dividido').grupos; },

    dibujar: function (pz) {
      var g = geometria(pz.props.tamano, pz.props.rieles === 'dividido'), t = g.t;
      var s = '';
      // cuerpo
      s += S.rect(0, 0, t.w, t.h, '#f1efe9', 6, ' stroke="#cfcac0" stroke-width="1"');
      s += S.rect(2, 2, t.w - 4, t.h - 4, 'url(#lab-g-pcb)', 5);
      // canal central
      var yc = (t.filas[4] + t.filas[5]) / 2;
      s += S.rect(6, yc - 4, t.w - 12, 8, '#dcd7cc', 2);
      s += S.rect(6, yc - 1, t.w - 12, 2, '#cfc9bd', 1);
      // rieles: línea roja junto al +, azul junto al −
      if (t.rieles) {
        var xa = t.rx0 - 10, xb = t.rx0 + (t.ranuras - 1) * 10;
        s += S.rect(xa, t.rieles[0] - 7, xb - xa, 1.4, '#d6332b');
        s += S.rect(xa, t.rieles[1] + 5.6, xb - xa, 1.4, '#2a5fd6');
        s += S.rect(xa, t.rieles[2] - 7, xb - xa, 1.4, '#d6332b');
        s += S.rect(xa, t.rieles[3] + 5.6, xb - xa, 1.4, '#2a5fd6');
        s += S.texto(xa - 5, t.rieles[0] + 2, '+', 7, '#d6332b') + S.texto(xa - 5, t.rieles[1] + 2.5, '−', 8, '#2a5fd6');
        s += S.texto(xa - 5, t.rieles[2] + 2, '+', 7, '#d6332b') + S.texto(xa - 5, t.rieles[3] + 2.5, '−', 8, '#2a5fd6');
        s += S.texto(xb + 6, t.rieles[0] + 2, '+', 7, '#d6332b') + S.texto(xb + 6, t.rieles[1] + 2.5, '−', 8, '#2a5fd6');
        s += S.texto(xb + 6, t.rieles[2] + 2, '+', 7, '#d6332b') + S.texto(xb + 6, t.rieles[3] + 2.5, '−', 8, '#2a5fd6');
        if (pz.props.rieles === 'dividido') {
          var xm = t.rx0 + (t.ranuras / 2) * 10 - 10;
          s += S.rect(xm, t.rieles[0] - 8, 3, 15, '#f1efe9') + S.rect(xm, t.rieles[2] - 8, 3, 15, '#f1efe9');
        }
      }
      // orificios: un solo <path> para todos (rápido aunque sean 830)
      var d = '';
      for (var i = 0; i < g.pines.length; i++) {
        var p = g.pines[i];
        d += 'M' + (p.x - 2) + ' ' + (p.y - 2) + 'h4v4h-4z';
      }
      s += '<path d="' + d + '" fill="#3a3a3c"/>';
      // números de columna y letras de fila
      if (pz.props.numeros) {
        var yTop = t.filas[0] - 8, yBot = t.filas[9] + 12;
        for (var c = 1; c <= t.cols; c++) {
          if (c === 1 || c % 5 === 0) {
            var x = t.x0 + (c - 1) * 10;
            s += S.texto(x, yTop, c, 5, '#8a857a') + S.texto(x, yBot, c, 5, '#8a857a');
          }
        }
        for (var f = 0; f < 10; f++) {
          s += S.texto(t.x0 - 11, t.filas[f] + 1.8, FILAS[f], 5.5, '#8a857a');
          s += S.texto(t.x0 + (t.cols - 1) * 10 + 11, t.filas[f] + 1.8, FILAS[f], 5.5, '#8a857a');
        }
      }
      return s;
    },

    editables: function (pz) {
      var l = [
        { clave: 'tamano', etiqueta: 'Tamaño', tipo: 'select', opciones: [['830', '830 puntos (completa)'], ['400', '400 puntos (media)'], ['170', '170 puntos (mini)']] },
        { clave: 'numeros', etiqueta: 'Mostrar números de fila y columna', tipo: 'check' }
      ];
      if (pz.props.tamano === '830') l.splice(1, 0, { clave: 'rieles', etiqueta: 'Rieles de alimentación', tipo: 'select', opciones: [['continuo', 'Continuos'], ['dividido', 'Divididos a la mitad']] });
      return l;
    }
  });
})(window);
