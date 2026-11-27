/* =====================================================================================================
   CATÁLOGO · BASE DE DIBUJO
   -----------------------------------------------------------------------------------------------------
   Herramientas que usan todas las familias para dibujar en SVG (como texto, para que sea rápido):
   patas metálicas, textos, halos de luz, código de colores de resistencias, marcado de capacitores
   y la tabla de colores de LED. Los colores de este archivo son colores FÍSICOS de los componentes
   (bandas, plásticos, cobre), no colores de la interfaz: esos viven en css/lab-tokens.css.
   Unidades: 10 = 0.1 in = 2.54 mm. Los pines siempre caen en múltiplos de 10.
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, U = LAB.util;

  var S = LAB.svg = {};

  S.METAL = '#b8bcc2';
  S.METAL_OSC = '#7d828a';

  /** Pata metálica entre dos puntos. */
  S.pata = function (x1, y1, x2, y2, grosor, color) {
    return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + (color || S.METAL) +
      '" stroke-width="' + (grosor || 1.6) + '" stroke-linecap="round"/>';
  };

  /** Pata con trazo libre (para patas dobladas). d = "M x y L ..." */
  S.trazo = function (d, grosor, color) {
    return '<path d="' + d + '" fill="none" stroke="' + (color || S.METAL) + '" stroke-width="' + (grosor || 1.6) +
      '" stroke-linecap="round" stroke-linejoin="round"/>';
  };

  S.texto = function (x, y, txt, tam, color, ancla, extra) {
    return '<text x="' + x + '" y="' + y + '" font-size="' + (tam || 5) + '" fill="' + (color || '#fff') +
      '" text-anchor="' + (ancla || 'middle') + '" font-family="Arial, Helvetica, sans-serif"' + (extra || '') + '>' +
      U.esc(txt) + '</text>';
  };

  S.rect = function (x, y, ww, h, fill, rx, extra) {
    return '<rect x="' + x + '" y="' + y + '" width="' + ww + '" height="' + h + '" rx="' + (rx || 0) + '" fill="' + fill + '"' + (extra || '') + '/>';
  };

  /** Pin hembra de header (cuadro negro con orificio). */
  S.hembra = function (x, y) {
    return '<rect x="' + (x - 4.5) + '" y="' + (y - 4.5) + '" width="9" height="9" fill="#1d1d20"/>' +
      '<rect x="' + (x - 1.8) + '" y="' + (y - 1.8) + '" width="3.6" height="3.6" fill="#050506"/>';
  };
  /** Pin macho (cuadro dorado sobre base negra). */
  S.macho = function (x, y) {
    return '<rect x="' + (x - 4.5) + '" y="' + (y - 4.5) + '" width="9" height="9" fill="#1d1d20"/>' +
      '<rect x="' + (x - 1.6) + '" y="' + (y - 1.6) + '" width="3.2" height="3.2" fill="#d9b44a"/>';
  };
  /** Pad de PCB dorado con orificio. */
  S.pad = function (x, y) {
    return '<circle cx="' + x + '" cy="' + y + '" r="3.4" fill="#d8b04a"/><circle cx="' + x + '" cy="' + y + '" r="1.5" fill="#2a2a2a"/>';
  };

  /* ---------------- halos de luz (gradientes radiales compartidos, uno por color) ---------------- */
  var halos = {};
  S.halo = function (color) {
    var id = 'lab-halo-' + color.replace('#', '');
    if (halos[id]) return id;
    var defs = document.getElementById('lab-defs');
    if (!defs) return id;
    var g = document.createElementNS('http://www.w3.org/2000/svg', 'radialGradient');
    g.setAttribute('id', id);
    g.innerHTML = '<stop offset="0" stop-color="' + color + '" stop-opacity="0.95"/>' +
      '<stop offset="0.35" stop-color="' + color + '" stop-opacity="0.55"/>' +
      '<stop offset="1" stop-color="' + color + '" stop-opacity="0"/>';
    defs.appendChild(g);
    halos[id] = true;
    return id;
  };

  /** Definiciones compartidas que se insertan una sola vez en el lienzo. */
  S.defsBase =
    '<linearGradient id="lab-g-metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e4e6ea"/><stop offset="0.5" stop-color="#a7abb2"/><stop offset="1" stop-color="#6e737b"/></linearGradient>' +
    '<linearGradient id="lab-g-metal-h" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6e737b"/><stop offset="0.5" stop-color="#e4e6ea"/><stop offset="1" stop-color="#6e737b"/></linearGradient>' +
    '<linearGradient id="lab-g-cuerpo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.45"/><stop offset="0.45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.25"/></linearGradient>' +
    '<radialGradient id="lab-g-domo" cx="0.35" cy="0.3" r="0.75"><stop offset="0" stop-color="#fff" stop-opacity="0.75"/><stop offset="0.35" stop-color="#fff" stop-opacity="0.12"/><stop offset="1" stop-color="#000" stop-opacity="0.18"/></radialGradient>' +
    '<linearGradient id="lab-g-pcb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.08"/><stop offset="1" stop-color="#000" stop-opacity="0.12"/></linearGradient>';

  /* --------------------------------------- código de colores -------------------------------------- */
  var COLORES = [
    { id: 'negro', hex: '#1b1b1b', d: 0, m: 1 },
    { id: 'cafe', hex: '#7a4a24', d: 1, m: 10, tol: 1, ppm: 100 },
    { id: 'rojo', hex: '#d1281f', d: 2, m: 100, tol: 2, ppm: 50 },
    { id: 'naranja', hex: '#f07a1a', d: 3, m: 1e3, ppm: 15 },
    { id: 'amarillo', hex: '#f5d21b', d: 4, m: 1e4, ppm: 25 },
    { id: 'verde', hex: '#2f9e44', d: 5, m: 1e5, tol: 0.5 },
    { id: 'azul', hex: '#2a5fd6', d: 6, m: 1e6, tol: 0.25, ppm: 10 },
    { id: 'violeta', hex: '#8a3fc4', d: 7, m: 1e7, tol: 0.1, ppm: 5 },
    { id: 'gris', hex: '#8c8f96', d: 8, m: 1e8, tol: 0.05 },
    { id: 'blanco', hex: '#f4f4f4', d: 9, m: 1e9 },
    { id: 'oro', hex: '#c9a227', m: 0.1, tol: 5 },
    { id: 'plata', hex: '#c4c8cf', m: 0.01, tol: 10 }
  ];
  var COL = {};
  COLORES.forEach(function (c) { COL[c.id] = c; });

  LAB.colores = {
    lista: COLORES,
    porId: COL,
    nombre: {
      negro: 'Negro', cafe: 'Café', rojo: 'Rojo', naranja: 'Naranja', amarillo: 'Amarillo', verde: 'Verde',
      azul: 'Azul', violeta: 'Violeta', gris: 'Gris', blanco: 'Blanco', oro: 'Dorado', plata: 'Plateado', ninguno: 'Sin banda'
    },
    tolerancias: [0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10, 20],

    /** Valor → colores de bandas. n = 4, 5 o 6. tol en %. */
    bandas: function (ohms, n, tol, ppm) {
      n = n || 4;
      var dig = n === 4 ? 2 : 3;
      if (!(ohms > 0)) ohms = 0;
      var exp = ohms > 0 ? Math.floor(Math.log10(ohms)) - (dig - 1) : 0;
      var mant = Math.round(ohms / Math.pow(10, exp));
      if (mant >= Math.pow(10, dig)) { mant = Math.round(mant / 10); exp++; }
      exp = U.clamp(exp, -2, 9);
      var s = String(mant);
      while (s.length < dig) s = '0' + s;
      var res = [];
      for (var i = 0; i < dig; i++) res.push(COLORES[+s[i]].id);
      res.push(exp === -1 ? 'oro' : exp === -2 ? 'plata' : COLORES[exp].id);
      var t = COLORES.filter(function (c) { return c.tol === tol; })[0];
      res.push(t ? t.id : (tol === 20 ? 'ninguno' : 'oro'));
      if (n === 6) {
        var p = COLORES.filter(function (c) { return c.ppm === ppm; })[0];
        res.push(p ? p.id : 'cafe');
      }
      return res;
    },

    /** Colores de bandas → { ohms, tol, ppm }. */
    valor: function (bandas) {
      var n = bandas.length, dig = n === 4 ? 2 : 3, v = 0;
      for (var i = 0; i < dig; i++) v = v * 10 + ((COL[bandas[i]] && COL[bandas[i]].d) || 0);
      var m = COL[bandas[dig]] ? COL[bandas[dig]].m : 1;
      var tb = COL[bandas[dig + 1]];
      return {
        ohms: Math.round(v * m * 1000) / 1000,
        tol: tb && tb.tol ? tb.tol : 20,
        ppm: n === 6 && COL[bandas[5]] ? COL[bandas[5]].ppm : null
      };
    }
  };

  /** Código impreso en capacitores cerámicos: 100 nF → "104". */
  LAB.codigoCapacitor = function (faradios) {
    var pf = faradios * 1e12;
    if (pf < 10) return String(Math.round(pf * 10) / 10).replace('.', 'R');
    var exp = Math.floor(Math.log10(pf)) - 1;
    var dos = Math.round(pf / Math.pow(10, exp));
    if (dos >= 100) { dos = Math.round(dos / 10); exp++; }
    return String(dos) + String(exp);
  };

  /* ------------------------------------------ colores de LED -------------------------------------- */
  // vf: caída típica (V). cuerpo: color del plástico. luz: color del halo. Valores típicos de hoja de datos.
  LAB.coloresLed = {
    rojo: { nombre: 'Rojo', vf: 2.0, cuerpo: '#e0261d', luz: '#ff3b2f' },
    naranja: { nombre: 'Naranja', vf: 2.1, cuerpo: '#f07a1a', luz: '#ff9a2f' },
    amarillo: { nombre: 'Amarillo', vf: 2.1, cuerpo: '#f2c618', luz: '#ffe23a' },
    verde: { nombre: 'Verde', vf: 2.2, cuerpo: '#27a844', luz: '#4dff6a' },
    azul: { nombre: 'Azul', vf: 3.1, cuerpo: '#2a67e0', luz: '#4f8dff' },
    blanco: { nombre: 'Blanco', vf: 3.1, cuerpo: '#e8eef4', luz: '#ffffff' },
    rosa: { nombre: 'Rosa', vf: 3.1, cuerpo: '#ef6fb0', luz: '#ff8fd0' },
    ir: { nombre: 'Infrarrojo', vf: 1.3, cuerpo: '#3a3346', luz: '#7a3a8c' },
    uv: { nombre: 'Ultravioleta', vf: 3.4, cuerpo: '#8b5bd9', luz: '#b07bff' }
  };

  /* ----------------------------------------- utilidades de pines ---------------------------------- */
  /** Crea la descripción de un pin. f = funciones alternas (['PWM','SDA',...]). */
  LAB.pin = function (id, x, y, nombre, f, extra) {
    var p = { id: id, x: x, y: y, nombre: nombre || id, f: f || [] };
    if (extra) U.mezclar(p, extra);
    return p;
  };

  /** Deduce funciones a partir del nombre del pin (VCC, GND, SDA, MOSI, TX…). */
  LAB.funcionesPorNombre = function (nombre) {
    var n = String(nombre).toUpperCase(), f = [];
    if (/^(VCC|VDD|V\+|5V|3V3|3\.3V|\+5V|VIN|VBUS|VSYS|VS|\+VS|VM|VMOT|12V|\+|IN\+|OUT\+|BAT\+|B\+|VCC1|VCC2)$/.test(n)) f.push('VCC');
    if (/^(GND|VSS|V-|-|IN-|OUT-|BAT-|B-|AGND|DGND|GND1|GND2|COM-)$/.test(n)) f.push('GND');
    if (/SDA/.test(n)) f.push('SDA');
    if (/SCL|SCK\/SCL/.test(n)) f.push('SCL');
    if (/^(MOSI|SDI|COPI|SI)$/.test(n)) f.push('MOSI');
    if (/^(MISO|SDO|CIPO|SO)$/.test(n)) f.push('MISO');
    if (/^(SCK|CLK|SCLK)$/.test(n)) f.push('SCK');
    if (/^(CS|SS|NSS|CSN|SDA\/SS)$/.test(n)) f.push('CS');
    if (/^(TX|TXD)$/.test(n)) f.push('TX');
    if (/^(RX|RXD)$/.test(n)) f.push('RX');
    return f;
  };
})(window);
