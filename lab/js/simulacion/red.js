/* =====================================================================================================
   MOTOR DE CABLEADO · RED DE CONEXIONES (netlist)
   -----------------------------------------------------------------------------------------------------
   Convierte el dibujo en "redes": grupos de pines que están unidos eléctricamente.
   Dos pines quedan unidos cuando:
   1. Caen en el mismo punto de la rejilla (una pata metida en un orificio de la protoboard, el imán).
   2. Están unidos por dentro de la pieza (columnas de la protoboard, GND de una placa, patas del botón).
   3. Un cable va de uno al otro.
   Usa unión-búsqueda (union-find): rápido aunque haya miles de orificios.
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, C = LAB.circuito;

  function construir() {
    var padre = [], pinPz = [], pinId = [], porClave = {}, porPos = {};

    function nuevo(pz, id) { var i = padre.length; padre.push(i); pinPz.push(pz); pinId.push(id); return i; }
    function raiz(i) { while (padre[i] !== i) { padre[i] = padre[padre[i]]; i = padre[i]; } return i; }
    function unir(a, b) { a = raiz(a); b = raiz(b); if (a !== b) padre[b] = a; }

    var piezas = C.piezas;
    // 1) un nodo por pin + unión por posición
    for (var i = 0; i < piezas.length; i++) {
      var pz = piezas[i], lista = C.pines(pz);
      for (var j = 0; j < lista.length; j++) {
        var n = nuevo(pz, lista[j].id);
        porClave[pz.id + '|' + lista[j].id] = n;
        var m = C.aMundo(pz, lista[j].x, lista[j].y), k = m.x + ',' + m.y;
        if (porPos[k] === undefined) porPos[k] = n; else unir(porPos[k], n);
      }
      // 2) uniones internas
      var d = C.def(pz), fam = d && d._fam;
      if (fam && fam.internos) {
        var grupos = fam.internos(pz, d) || [];
        for (var g = 0; g < grupos.length; g++) {
          var prim = porClave[pz.id + '|' + grupos[g][0]];
          for (var h = 1; h < grupos[g].length; h++) {
            var otro = porClave[pz.id + '|' + grupos[g][h]];
            if (prim !== undefined && otro !== undefined) unir(prim, otro);
          }
        }
      }
    }
    // 3) cables
    function nodoExtremo(e) {
      if (e.p) {
        var n = porClave[e.p + '|' + e.pin];
        if (n !== undefined) return n;
      }
      var pos = C.posExtremo(e), k = pos.x + ',' + pos.y;
      if (porPos[k] !== undefined) return porPos[k];
      return (porPos[k] = nuevo(null, null));   // extremo suelto
    }
    var cables = C.cables;
    for (var c = 0; c < cables.length; c++) unir(nodoExtremo(cables[c].a), nodoExtremo(cables[c].b));

    // 4) numerar redes
    var redDe = new Int32Array(padre.length), num = {}, total = 0;
    for (var q = 0; q < padre.length; q++) {
      var r = raiz(q);
      if (num[r] === undefined) num[r] = total++;
      redDe[q] = num[r];
    }
    var pinesDeRed = [], piezasDeRed = [];
    for (var t = 0; t < total; t++) { pinesDeRed.push([]); piezasDeRed.push([]); }
    for (var s = 0; s < padre.length; s++) {
      if (!pinPz[s]) continue;
      var red = redDe[s];
      pinesDeRed[red].push({ pz: pinPz[s], pin: pinId[s] });
      var dd = C.def(pinPz[s]);
      if (dd && dd._fam && dd._fam.capa !== 0 && piezasDeRed[red].indexOf(pinPz[s]) < 0) piezasDeRed[red].push(pinPz[s]);
    }
    // ¿qué cables tocan cada red? (para resaltar y para saber si un pin está "conectado")
    var cablesDeRed = [];
    for (var z = 0; z < total; z++) cablesDeRed.push([]);
    for (var y = 0; y < cables.length; y++) {
      var na = redDe[nodoExtremo(cables[y].a)];
      cablesDeRed[na].push(cables[y].id);
    }

    return {
      total: total,
      red: function (pzId, pin) { var n = porClave[pzId + '|' + pin]; return n === undefined ? -1 : redDe[n]; },
      pines: function (red) { return pinesDeRed[red] || []; },
      piezas: function (red) { return piezasDeRed[red] || []; },
      cables: function (red) { return cablesDeRed[red] || []; },
      /** ¿El pin toca algún otro componente (sin contar orificios de la protoboard)? */
      conectado: function (pz, pin) {
        var r = this.red(pz.id, pin);
        if (r < 0) return false;
        var l = piezasDeRed[r];
        for (var i = 0; i < l.length; i++) if (l[i] !== pz) return true;
        // también cuenta un pin de la misma pieza unido por un cable (p. ej. un puente)
        return false;
      }
    };
  }

  LAB.red = { construir: construir };
})(window);
