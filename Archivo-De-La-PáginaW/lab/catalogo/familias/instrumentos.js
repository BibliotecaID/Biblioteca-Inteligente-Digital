/* =====================================================================================================
   FAMILIAS · INSTRUMENTOS VIRTUALES
   multimetro: voltaje (V), corriente (A), resistencia (Ω) y continuidad.
   - V: se conecta en paralelo (10 MΩ entre V y COM).
   - A: se conecta en serie (0.1 Ω entre A y COM). Si se pone en paralelo con la fuente, es un corto.
   - Ω y continuidad: inyecta 1 mA entre V y COM; solo es válido con el circuito sin alimentación.
   Pendiente (TODO.md): osciloscopio, analizador lógico, generador de funciones, trazador serial.
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, S = LAB.svg, U = LAB.util;

  var MODOS = [['V', 'Voltaje (V)'], ['A', 'Corriente (A)'], ['R', 'Resistencia (Ω)'], ['C', 'Continuidad']];
  var ANG = { V: -50, A: -15, R: 20, C: 55 };

  LAB.familia('multimetro', {
    capa: 1,
    propsBase: { modo: 'V' },
    caja: function () { return { x: -30, y: -150, w: 100, h: 156 }; },
    pines: function () { return [LAB.pin('A', 0, 0, 'Entrada de corriente (A)'), LAB.pin('COM', 20, 0, 'Común (COM, punta negra)'), LAB.pin('V', 40, 0, 'Voltaje y resistencia (VΩ, punta roja)')]; },
    dibujar: function (pz) {
      var s = S.rect(-28, -148, 96, 150, '#f2c230', 10) + S.rect(-22, -142, 84, 138, '#2b2d31', 7);
      s += S.rect(-16, -136, 72, 32, '#9fb27a', 3) + '<text class="lab-v-lectura" x="52" y="-113" font-size="17" fill="#1a2210" text-anchor="end" font-family="Consolas, monospace">0.00</text>';
      s += '<text class="lab-v-unidad" x="-12" y="-109" font-size="7" fill="#1a2210" font-family="Arial">V</text>';
      s += '<circle cx="20" cy="-62" r="24" fill="#3a3c41"/><circle cx="20" cy="-62" r="18" fill="#1d1d20"/>';
      s += '<g class="lab-v-perilla" transform="rotate(' + (ANG[pz.props.modo] || 0) + ' 20 -62)"><rect x="18" y="-84" width="4" height="22" rx="2" fill="#f2f2f2"/></g>';
      s += S.texto(-10, -88, 'V', 6, '#fff') + S.texto(12, -92, 'A', 6, '#fff') + S.texto(36, -90, 'Ω', 6, '#fff') + S.texto(50, -74, '•))', 5, '#fff');
      s += '<circle cx="0" cy="-16" r="6" fill="#d6332b"/><circle cx="20" cy="-16" r="6" fill="#1d1d20" stroke="#666"/><circle cx="40" cy="-16" r="6" fill="#d6332b"/>';
      s += S.texto(0, -26, 'A', 5, '#fff') + S.texto(20, -26, 'COM', 5, '#fff') + S.texto(40, -26, 'VΩ', 5, '#fff');
      s += S.pata(0, -10, 0, 0, 2) + S.pata(20, -10, 20, 0, 2) + S.pata(40, -10, 40, 0, 2);
      return s;
    },
    modelo: function (pz, d, ctx) {
      var m = pz.props.modo;
      if (m === 'A') return [{ t: 'R', a: ctx.n('A'), b: ctx.n('COM'), r: 0.1, etiqueta: 'MED' }];
      if (m === 'R' || m === 'C') return [{ t: 'I', a: ctx.n('COM'), b: ctx.n('V'), i: 0.001, etiqueta: 'MED' }, { t: 'R', a: ctx.n('V'), b: ctx.n('COM'), r: 3e7, etiqueta: 'RMAX' }];
      return [{ t: 'R', a: ctx.n('V'), b: ctx.n('COM'), r: 1e7, etiqueta: 'MED' }];
    },
    medir: function (pz, ctx) {
      var m = pz.props.modo;
      if (m === 'A') { var I = ctx.i('MED'); return { v: I, txt: Math.abs(I) < 1 ? (I * 1000).toFixed(1) : I.toFixed(3), u: Math.abs(I) < 1 ? 'mA' : 'A' }; }
      if (m === 'R' || m === 'C') {
        if (!ctx.conectado('V') || !ctx.conectado('COM')) return { v: Infinity, txt: 'OL', u: m === 'C' ? '' : 'Ω' };
        var R = ctx.dv('V', 'COM') / 0.001;
        if (ctx.hayFuenteExterna()) return { v: NaN, txt: 'Err', u: '', aviso: true };
        if (R > 2e7) return { v: Infinity, txt: 'OL', u: m === 'C' ? '' : 'Ω' };
        if (m === 'C') return { v: R, txt: R < 30 ? 'BEEP' : 'OL', u: '' };
        var t = U.si(R, '', 3).split(' ');
        return { v: R, txt: t[0], u: (t[1] || '') + 'Ω' };
      }
      var V = ctx.dv('V', 'COM');
      return { v: V, txt: Math.abs(V) < 100 ? V.toFixed(2) : V.toFixed(1), u: 'V' };
    },
    visual: function (pz, d, ctx, g) {
      var l = S.ref(g, '.lab-v-lectura'), u = S.ref(g, '.lab-v-unidad'); if (!l) return;
      if (ctx.apagado) { l.textContent = '0.00'; u.textContent = pz.props.modo === 'A' ? 'A' : pz.props.modo === 'V' ? 'V' : 'Ω'; return; }
      var r = this.medir(pz, ctx);
      if (l.textContent !== r.txt) l.textContent = r.txt;
      if (u.textContent !== r.u) u.textContent = r.u;
      if (r.txt === 'BEEP' && LAB.sonido) LAB.sonido.poner(pz.id, 2700); else if (LAB.sonido) LAB.sonido.poner(pz.id, 0);
    },
    lecturas: function (pz, d, ctx) {
      var r = this.medir(pz, ctx);
      return [['Lectura', r.txt + ' ' + r.u], ['Cómo conectarlo', pz.props.modo === 'A' ? 'En serie: el circuito debe pasar por A y COM' : pz.props.modo === 'V' ? 'En paralelo: VΩ y COM a los dos puntos que quieres medir' : 'Con el circuito apagado, VΩ y COM a los extremos']];
    },
    revisar: function (pz, d, ctx) {
      var av = [], m = pz.props.modo;
      if (m === 'A' && Math.abs(ctx.i('MED')) > 10) av.push({ nivel: 'error', clave: 'amperimetroCorto', vars: {} });
      if ((m === 'R' || m === 'C') && ctx.hayFuenteExterna() && ctx.conectado('V')) av.push({ nivel: 'advertencia', clave: 'ohmimetroEnergizado', vars: {} });
      if (m === 'V' && ctx.conectado('A') && !ctx.conectado('V')) av.push({ nivel: 'sugerencia', clave: 'multimetroBorne', vars: {} });
      return av;
    },
    editables: function () { return [{ clave: 'modo', etiqueta: 'Qué medir', tipo: 'select', opciones: MODOS }]; }
  });
})(window);
