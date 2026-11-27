/* =====================================================================================================
   SIMULACIÓN · SOLVER DE CORRIENTE DIRECTA (análisis nodal)
   -----------------------------------------------------------------------------------------------------
   Calcula el voltaje de cada red y la corriente de cada elemento. Todo se reduce a conductancias y
   fuentes de corriente (equivalente de Norton), así que no hace falta agregar filas extra.
   Los elementos no lineales (diodos, LED, transistores, MOSFET, reguladores, fuentes con límite) se
   resuelven por estados: se supone un estado, se resuelve, se corrige y se repite hasta que no cambie.
   Cada "isla" (grupo de redes unidas por elementos) se resuelve por separado con su propia tierra.
   Elementos: R {a,b,r} · V {p,n,v,r,ilim} · D {a,k,vf,ron,vz} · Q {c,b,e,tipo,beta,vbe} ·
              M {d,g,s,tipo,vth,vfull,ron} · REG {ent,ref,sal,v,caida,eficiencia,elevador,iq} · I {a,b,i}
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab;

  var GMIN = 1e-9, RBE = 40, RSAT = 0.4, VCESAT = 0.2, RREG = 0.05;

  /** Resuelve A·x = b (Gauss con pivoteo parcial). A se modifica. */
  function gauss(A, b, n) {
    for (var c = 0; c < n; c++) {
      var piv = c, max = Math.abs(A[c * n + c]);
      for (var r = c + 1; r < n; r++) { var v = Math.abs(A[r * n + c]); if (v > max) { max = v; piv = r; } }
      if (max < 1e-18) continue;
      if (piv !== c) {
        for (var k = 0; k < n; k++) { var t = A[c * n + k]; A[c * n + k] = A[piv * n + k]; A[piv * n + k] = t; }
        var tb = b[c]; b[c] = b[piv]; b[piv] = tb;
      }
      var d = A[c * n + c];
      for (var r2 = c + 1; r2 < n; r2++) {
        var f = A[r2 * n + c] / d;
        if (f === 0) continue;
        for (var k2 = c; k2 < n; k2++) A[r2 * n + k2] -= f * A[c * n + k2];
        b[r2] -= f * b[c];
      }
    }
    var x = new Float64Array(n);
    for (var i = n - 1; i >= 0; i--) {
      var s = b[i];
      for (var j = i + 1; j < n; j++) s -= A[i * n + j] * x[j];
      x[i] = Math.abs(A[i * n + i]) < 1e-18 ? 0 : s / A[i * n + i];
    }
    return x;
  }

  function terminales(e) {
    switch (e.t) {
      case 'R': case 'I': return [e.a, e.b];
      case 'V': return [e.p, e.n];
      case 'D': return [e.a, e.k];
      case 'Q': return [e.c, e.b, e.e];
      case 'M': return [e.d, e.g, e.s];
      case 'REG': return [e.ent, e.ref, e.sal];
      default: return [];
    }
  }

  /**
   * resolver(elementos, totalRedes, tierras, previo)
   *   tierras: { red: prioridad } (la de mayor prioridad de cada isla será 0 V)
   *   previo : estados del cálculo anterior por clave de elemento (arranque en caliente)
   * Devuelve { V: Float64Array, isla: Int32Array, islas: [{ ref, vmax, fuente }], estados }
   */
  function resolver(els, total, tierras, previo) {
    previo = previo || {};
    var V = new Float64Array(total), isla = new Int32Array(total).fill(-1);
    // --- islas por unión-búsqueda sobre redes usadas por elementos
    var padre = new Int32Array(total);
    for (var i = 0; i < total; i++) padre[i] = i;
    function raiz(x) { while (padre[x] !== x) { padre[x] = padre[padre[x]]; x = padre[x]; } return x; }
    var usada = new Uint8Array(total);
    els.forEach(function (e) {
      var t = terminales(e).filter(function (n) { return n >= 0; });
      t.forEach(function (n) { usada[n] = 1; });
      for (var k = 1; k < t.length; k++) { var a = raiz(t[0]), b = raiz(t[k]); if (a !== b) padre[b] = a; }
    });
    var islas = [], idIsla = {};
    for (var n = 0; n < total; n++) {
      if (!usada[n]) continue;
      var r = raiz(n);
      if (idIsla[r] === undefined) { idIsla[r] = islas.length; islas.push({ nodos: [], ref: -1, prio: -1, vmax: 0, fuente: false }); }
      var is = islas[idIsla[r]];
      isla[n] = idIsla[r];
      is.nodos.push(n);
      var p = tierras[n];
      if (p != null && p > is.prio) { is.prio = p; is.ref = n; }
    }
    islas.forEach(function (is) { if (is.ref < 0) is.ref = is.nodos[0]; });
    els.forEach(function (e) {
      var t = terminales(e)[0];
      if (t >= 0 && e.fuente && isla[t] >= 0) { islas[isla[t]].fuente = true; islas[isla[t]].vmax = Math.max(islas[isla[t]].vmax, Math.abs(e.v)); }
      if (e.t === 'REG' && isla[e.sal] >= 0) islas[isla[e.sal]].fuente = true;
    });

    // --- estados iniciales
    els.forEach(function (e) {
      var p = previo[e.clave];
      if (e.t === 'D') e.st = p || 'off';
      else if (e.t === 'Q') e.st = p || 'corte';
      else if (e.t === 'V') e.st = p || 'cv';
      else if (e.t === 'M') e.rm = previo[e.clave + 'r'] || 1e9;
      else if (e.t === 'REG') { e.iout = previo[e.clave + 'i'] || 0; e.vin = 0; }
    });

    // --- índice de cada nodo dentro de su isla
    var pos = new Int32Array(total).fill(-1);
    islas.forEach(function (is) {
      var k = 0;
      is.nodos.forEach(function (nn) { if (nn !== is.ref) pos[nn] = k++; else pos[nn] = -1; });
      is.n = k;
    });
    var porIsla = islas.map(function () { return []; });
    els.forEach(function (e) { var t = terminales(e).filter(function (q) { return q >= 0; }); if (t.length && isla[t[0]] >= 0) porIsla[isla[t[0]]].push(e); });

    function volt(nn) { return nn >= 0 ? V[nn] : 0; }

    for (var it = 0; it < 60; it++) {
      // --- armar y resolver cada isla
      for (var s = 0; s < islas.length; s++) {
        var is2 = islas[s], N = is2.n;
        if (!N) { V[is2.ref] = 0; continue; }
        var A = new Float64Array(N * N), B = new Float64Array(N);
        var g = function (a, b, val) {
          var ia = a >= 0 ? pos[a] : -1, ib = b >= 0 ? pos[b] : -1;
          if (ia >= 0) A[ia * N + ia] += val;
          if (ib >= 0) A[ib * N + ib] += val;
          if (ia >= 0 && ib >= 0) { A[ia * N + ib] -= val; A[ib * N + ia] -= val; }
        };
        var fc = function (de, a, val) {   // corriente val que sale de "de" y entra en "a"
          var ia = de >= 0 ? pos[de] : -1, ib = a >= 0 ? pos[a] : -1;
          if (ia >= 0) B[ia] -= val;
          if (ib >= 0) B[ib] += val;
        };
        var gm = function (fila, ctrlP, ctrlN, val) { // corriente que SALE de "fila" = val·(V(ctrlP) − V(ctrlN))
          var f = fila >= 0 ? pos[fila] : -1; if (f < 0) return;
          var p1 = ctrlP >= 0 ? pos[ctrlP] : -1, p2 = ctrlN >= 0 ? pos[ctrlN] : -1;
          if (p1 >= 0) A[f * N + p1] += val;
          if (p2 >= 0) A[f * N + p2] -= val;
        };
        for (var q = 0; q < is2.nodos.length; q++) { var nd = is2.nodos[q]; if (pos[nd] >= 0) A[pos[nd] * N + pos[nd]] += GMIN; }
        var lista = porIsla[s];
        for (var m = 0; m < lista.length; m++) {
          var e = lista[m];
          switch (e.t) {
            case 'R': g(e.a, e.b, 1 / e.r); break;
            case 'I': fc(e.a, e.b, e.i); break;
            case 'V':
              if (e.st === 'cc') { g(e.p, e.n, 1e-6); fc(e.n, e.p, e.ilim); }
              else { g(e.p, e.n, 1 / e.r); fc(e.n, e.p, e.v / e.r); }
              break;
            case 'D':
              if (e.st === 'on') { g(e.a, e.k, 1 / e.ron); fc(e.k, e.a, e.vf / e.ron); }
              else if (e.st === 'z') { g(e.a, e.k, 1 / e.ron); fc(e.a, e.k, e.vz / e.ron); }
              else g(e.a, e.k, GMIN);
              break;
            case 'Q': {
              var npn = e.tipo !== 'pnp';
              var ba = npn ? e.b : e.e, bk = npn ? e.e : e.b;     // diodo base-emisor
              var de = npn ? e.c : e.e, a2 = npn ? e.e : e.c;     // camino colector-emisor
              if (e.st === 'corte') { g(ba, bk, GMIN); g(de, a2, GMIN); break; }
              g(ba, bk, 1 / RBE); fc(bk, ba, e.vbe / RBE);
              if (e.st === 'sat') { g(de, a2, 1 / RSAT); fc(a2, de, VCESAT / RSAT); }
              else {
                var k = e.beta / RBE;                            // Ic = β·(Vbe − vbe)/Rbe
                gm(de, ba, bk, k); gm(a2, ba, bk, -k);
                var ia = de >= 0 ? pos[de] : -1, ib2 = a2 >= 0 ? pos[a2] : -1;
                if (ia >= 0) B[ia] += k * e.vbe;
                if (ib2 >= 0) B[ib2] -= k * e.vbe;
                g(de, a2, GMIN);
              }
              break;
            }
            case 'M': g(e.d, e.s, 1 / e.rm); break;
            case 'REG': {
              var gr = 1 / RREG;
              g(e.sal, e.ref, gr); fc(e.ref, e.sal, e.vset * gr || 0);
              fc(e.ent, e.ref, e.iin || 0);
              break;
            }
          }
        }
        var x = gauss(A, B, N);
        V[is2.ref] = 0;
        for (var z = 0; z < is2.nodos.length; z++) { var nz = is2.nodos[z]; if (pos[nz] >= 0) V[nz] = x[pos[nz]]; }
      }

      // --- corregir estados
      var cambio = false;
      for (var u = 0; u < els.length; u++) {
        var el = els[u];
        if (el.t === 'D') {
          var vd = volt(el.a) - volt(el.k), st = el.st;
          if (st === 'off') { if (vd > el.vf + 1e-6) st = 'on'; else if (el.vz && -vd > el.vz + 1e-6) st = 'z'; }
          else if (st === 'on') { if ((vd - el.vf) / el.ron < -1e-7) st = 'off'; }
          else if (st === 'z') { if ((-vd - el.vz) / el.ron < -1e-7) st = 'off'; }
          if (st !== el.st) { el.st = st; cambio = true; }
        } else if (el.t === 'Q') {
          var n1 = el.tipo !== 'pnp';
          var vbe = n1 ? volt(el.b) - volt(el.e) : volt(el.e) - volt(el.b);
          var vce = n1 ? volt(el.c) - volt(el.e) : volt(el.e) - volt(el.c);
          var ib = (vbe - el.vbe) / RBE, nuevo = el.st;
          if (el.st === 'corte') { if (vbe > el.vbe + 1e-6) nuevo = vce < VCESAT ? 'sat' : 'act'; }
          else {
            if (ib < -1e-8) nuevo = 'corte';
            else if (el.st === 'act' && vce < VCESAT - 1e-6) nuevo = 'sat';
            else if (el.st === 'sat') { var ic = (vce - VCESAT) / RSAT; if (ic > el.beta * ib + 1e-6 || ic < -1e-6) nuevo = 'act'; }
          }
          if (nuevo !== el.st) { el.st = nuevo; cambio = true; }
        } else if (el.t === 'V' && el.ilim) {
          var iv = el.st === 'cc' ? el.ilim : (el.v - (volt(el.p) - volt(el.n))) / el.r;
          var sv = el.st;
          if (sv === 'cv' && iv > el.ilim) sv = 'cc';
          else if (sv === 'cc' && volt(el.p) - volt(el.n) > el.v) sv = 'cv';
          if (sv !== el.st) { el.st = sv; cambio = true; }
        } else if (el.t === 'M') {
          var vgs = el.tipo === 'pmos' ? volt(el.s) - volt(el.g) : volt(el.g) - volt(el.s);
          var rm;
          if (vgs < el.vth) rm = 1e9;
          else if (vgs >= el.vfull) rm = el.ron;
          else rm = el.ron + 25 * (el.vfull - vgs) / (el.vfull - el.vth);
          el.parcial = vgs >= el.vth && vgs < el.vfull;
          if (Math.abs(Math.log(rm) - Math.log(el.rm)) > 1e-3) { el.rm = rm; cambio = true; }
        } else if (el.t === 'REG') {
          var sg = el.v < 0 ? -1 : 1, vin = sg * (volt(el.ent) - volt(el.ref)), vs = Math.abs(el.v), vset;
          if (el.elevador) vset = vin > 1.8 ? Math.max(vs, vin - 0.4) : 0;
          else vset = Math.max(0, Math.min(vs, vin - el.caida));
          el.sinMargen = !el.elevador && vin - el.caida < vs - 0.01;
          vset *= sg;
          var iout = Math.max(0, sg * (vset - (volt(el.sal) - volt(el.ref))) / RREG);
          var iin = el.eficiencia && vin > 0.5 ? (Math.abs(vset) * iout) / (el.eficiencia * vin) : iout;
          iin = sg * (iin + (vin > 0.5 ? el.iq : 0));
          if (el.vset === undefined || Math.abs(vset - el.vset) > 1e-4 || Math.abs((el.iin || 0) - iin) > 1e-5) { cambio = true; }
          el.vset = vset; el.iin = iin; el.iout = iout;
        }
      }
      if (!cambio) break;
    }

    // --- resultados por elemento
    var estados = {};
    els.forEach(function (e) {
      switch (e.t) {
        case 'R': e.i = (volt(e.a) - volt(e.b)) / e.r; break;
        case 'I': break;
        case 'V': e.i = e.st === 'cc' ? e.ilim : (e.v - (volt(e.p) - volt(e.n))) / e.r; e.limitando = e.st === 'cc'; estados[e.clave] = e.st; break;
        case 'D': {
          var vd2 = volt(e.a) - volt(e.k);
          e.i = e.st === 'on' ? (vd2 - e.vf) / e.ron : e.st === 'z' ? (vd2 + e.vz) / e.ron : vd2 * GMIN;
          estados[e.clave] = e.st; break;
        }
        case 'Q': {
          var npn2 = e.tipo !== 'pnp';
          var vbe2 = npn2 ? volt(e.b) - volt(e.e) : volt(e.e) - volt(e.b), vce2 = npn2 ? volt(e.c) - volt(e.e) : volt(e.e) - volt(e.c);
          e.ib = e.st === 'corte' ? 0 : Math.max(0, (vbe2 - e.vbe) / RBE);
          e.ic = e.st === 'corte' ? 0 : e.st === 'sat' ? (vce2 - VCESAT) / RSAT : e.beta * e.ib;
          e.estado = { corte: 'Apagado (corte)', act: 'Amplificando (activo)', sat: 'Encendido a fondo (saturación)' }[e.st];
          estados[e.clave] = e.st; break;
        }
        case 'M':
          e.id = (volt(e.d) - volt(e.s)) / e.rm;
          e.estado = e.rm >= 1e8 ? 'Apagado' : e.parcial ? 'Parcialmente encendido' : 'Encendido';
          estados[e.clave + 'r'] = e.rm; break;
        case 'REG': estados[e.clave + 'i'] = e.iout; break;
      }
    });
    return { V: V, isla: isla, islas: islas, estados: estados };
  }

  LAB.solver = { resolver: resolver, terminales: terminales };
})(window);
