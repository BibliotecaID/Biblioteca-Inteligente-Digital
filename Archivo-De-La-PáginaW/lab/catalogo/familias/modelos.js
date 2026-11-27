/* =====================================================================================================
   MODELOS ELÉCTRICOS REUTILIZABLES (LAB.modelos)
   Cualquier familia puede usarlos poniendo en la entrada del catálogo  modelo: { tipo: '<id>', ... }.
   Cada modelo recibe (pz, d, ctx, m) y devuelve una lista de elementos para el solver.
   - puente-h   : L298N, L293D, L9110S, TB6612FNG, DRV8833… (salidas según entradas lógicas)
   - rele       : módulos de 1 a 16 canales (activo en bajo o en alto)
   - regulador  : módulos LDO, buck y boost (AMS1117, LM2596, MP1584, MT3608, XL6009…)
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab;

  function alto(ctx, pin, gnd, umbral) { return ctx.conectado(pin) && ctx.dvPrev(pin, gnd) > (umbral || 2.0); }
  function ciclo(ctx, pin, gnd, vlog) { return Math.max(0, Math.min(1, ctx.dvPrev(pin, gnd) / (vlog || 5))); }

  /* Puente H: m = { vm, gnd, caida, enFijo, canales: [{ en, in1, in2, o1, o2 }] } */
  LAB.modelo('puente-h', function (pz, d, ctx, m) {
    var els = [], G = ctx.n(m.gnd), Vm = ctx.dvPrev(m.vm, m.gnd), caida = m.caida == null ? 2 : m.caida;
    if (m.logica) els.push({ t: 'R', a: ctx.n(m.logica), b: G, r: 5 / 0.03, etiqueta: 'LOG' });
    if (!(Vm > caida)) return els;
    m.canales.forEach(function (c, i) {
      var en = c.en ? (pz.props.puente !== false && m.enFijo && !ctx.conectado(c.en) ? 1 : ciclo(ctx, c.en, m.gnd)) : 1;
      var a = alto(ctx, c.in1, m.gnd), b = alto(ctx, c.in2, m.gnd);
      if (c.en && en < 0.05) return;           // canal deshabilitado: salidas al aire
      if (!c.en && !a && !b) return;           // sin enable (L9110S/DRV8833): 0-0 = libre
      var dA = c.en ? en : ciclo(ctx, c.in1, m.gnd), dB = c.en ? en : ciclo(ctx, c.in2, m.gnd);
      els.push({ t: 'V', p: ctx.n(c.o1), n: G, v: a ? (Vm - caida) * dA : 0, r: 1, etiqueta: 'O' + i + 'a' });
      els.push({ t: 'V', p: ctx.n(c.o2), n: G, v: b ? (Vm - caida) * dB : 0, r: 1, etiqueta: 'O' + i + 'b' });
      // la corriente de las salidas sale de VM
      els.push({ t: 'R', a: ctx.n(m.vm), b: G, r: 1e6, etiqueta: 'VM' });
    });
    return els;
  });

  /* Relevador: m = { vcc, gnd, activoBajo, canales: [{ in, com, no, nc }], icoil } */
  LAB.modelo('rele', function (pz, d, ctx, m) {
    var els = [], V = ctx.dvPrev(m.vcc, m.gnd), rt = ctx.rt;
    rt.activos = rt.activos || [];
    m.canales.forEach(function (c, i) {
      var vin = ctx.dvPrev(c['in'], m.gnd);
      var act = V > 3.5 && ctx.conectado(c['in']) && (m.activoBajo ? vin < 1.5 : vin > 2.5);
      if (m.activoBajo && !ctx.conectado(c['in'])) act = false;
      rt.activos[i] = act;
      // entrada (LED del optoacoplador)
      if (m.activoBajo) els.push({ t: 'R', a: ctx.n(m.vcc), b: ctx.n(c['in']), r: 1500, etiqueta: 'IN' + i });
      else els.push({ t: 'R', a: ctx.n(c['in']), b: ctx.n(m.gnd), r: 1500, etiqueta: 'IN' + i });
      if (act) els.push({ t: 'R', a: ctx.n(m.vcc), b: ctx.n(m.gnd), r: 5 / (m.icoil || 0.07), etiqueta: 'K' + i });
      if (c.no) els.push({ t: 'R', a: ctx.n(c.com), b: ctx.n(c.no), r: act ? 0.05 : 1e9, etiqueta: 'NO' + i });
      if (c.nc) els.push({ t: 'R', a: ctx.n(c.com), b: ctx.n(c.nc), r: act ? 1e9 : 0.05, etiqueta: 'NC' + i });
    });
    return els;
  });

  /* Convertidor de nivel lógico bidireccional (BSS138): m = { hv, lv, gnd, canales: [[hv1, lv1], …] }
     Por canal: MOSFET N (compuerta a LV, fuente al lado bajo), su diodo interno y dos pull-up de 10 kΩ. */
  LAB.modelo('nivel-logico', function (pz, d, ctx, m) {
    var els = [];
    m.canales.forEach(function (c, i) {
      els.push({ t: 'R', a: ctx.n(c[0]), b: ctx.n(m.hv), r: 10000, etiqueta: 'PH' + i });
      els.push({ t: 'R', a: ctx.n(c[1]), b: ctx.n(m.lv), r: 10000, etiqueta: 'PL' + i });
      els.push({ t: 'M', tipo: 'nmos', d: ctx.n(c[0]), g: ctx.n(m.lv), s: ctx.n(c[1]), vth: 1.3, vfull: 2.5, ron: 3.5, etiqueta: 'Q' + i });
      els.push({ t: 'D', a: ctx.n(c[1]), k: ctx.n(c[0]), vf: 0.6, ron: 5, etiqueta: 'DB' + i });
    });
    return els;
  });

  /* Regulador o convertidor: m = { ent, ref, sal, v, caida, eficiencia, iq } (v editable con pz.props.vout) */
  LAB.modelo('regulador', function (pz, d, ctx, m) {
    return [{ t: 'REG', ent: ctx.n(m.ent), ref: ctx.n(m.ref), sal: ctx.n(m.sal), v: pz.props.vout != null ? +pz.props.vout : m.v,
      caida: m.caida == null ? 1.2 : m.caida, eficiencia: m.eficiencia || null, elevador: !!m.elevador, iq: m.iq || 0.005, etiqueta: 'REG' }];
  });
})(window);
