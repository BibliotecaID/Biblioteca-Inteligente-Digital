/* =====================================================================================================
   ARDUINO · OLED SSD1306 / SH1106 + Adafruit_GFX (Fase 3, al final)
   -----------------------------------------------------------------------------------------------------
   Memoria de imagen de 1 bit (como la de la librería): las funciones de dibujo cambian píxeles en la
   memoria de la placa y display() la manda a la pantalla (rt.oled de la pieza, que dibuja perifericos.js).
   Los algoritmos de líneas, círculos y texto siguen a Adafruit_GFX; la letra es la fuente clásica de 5×7.
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, A = LAB.arduino, H = A.h;
  function m(o) { return o; }
  var V0 = { p: [], ret: 'void' };

  // Fuente clásica de 5×7 (ASCII 32 a 126): 5 columnas por letra, bit 0 = fila de arriba
  var FUENTE = [
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x5F, 0x00, 0x00, 0x00, 0x07, 0x00, 0x07, 0x00, 0x14, 0x7F, 0x14, 0x7F, 0x14,
    0x24, 0x2A, 0x7F, 0x2A, 0x12, 0x23, 0x13, 0x08, 0x64, 0x62, 0x36, 0x49, 0x55, 0x22, 0x50, 0x00, 0x05, 0x03, 0x00, 0x00,
    0x00, 0x1C, 0x22, 0x41, 0x00, 0x00, 0x41, 0x22, 0x1C, 0x00, 0x08, 0x2A, 0x1C, 0x2A, 0x08, 0x08, 0x08, 0x3E, 0x08, 0x08,
    0x00, 0x50, 0x30, 0x00, 0x00, 0x08, 0x08, 0x08, 0x08, 0x08, 0x00, 0x60, 0x60, 0x00, 0x00, 0x20, 0x10, 0x08, 0x04, 0x02,
    0x3E, 0x51, 0x49, 0x45, 0x3E, 0x00, 0x42, 0x7F, 0x40, 0x00, 0x42, 0x61, 0x51, 0x49, 0x46, 0x21, 0x41, 0x45, 0x4B, 0x31,
    0x18, 0x14, 0x12, 0x7F, 0x10, 0x27, 0x45, 0x45, 0x45, 0x39, 0x3C, 0x4A, 0x49, 0x49, 0x30, 0x01, 0x71, 0x09, 0x05, 0x03,
    0x36, 0x49, 0x49, 0x49, 0x36, 0x06, 0x49, 0x49, 0x29, 0x1E, 0x00, 0x36, 0x36, 0x00, 0x00, 0x00, 0x56, 0x36, 0x00, 0x00,
    0x00, 0x08, 0x14, 0x22, 0x41, 0x14, 0x14, 0x14, 0x14, 0x14, 0x41, 0x22, 0x14, 0x08, 0x00, 0x02, 0x01, 0x51, 0x09, 0x06,
    0x32, 0x49, 0x79, 0x41, 0x3E, 0x7E, 0x11, 0x11, 0x11, 0x7E, 0x7F, 0x49, 0x49, 0x49, 0x36, 0x3E, 0x41, 0x41, 0x41, 0x22,
    0x7F, 0x41, 0x41, 0x22, 0x1C, 0x7F, 0x49, 0x49, 0x49, 0x41, 0x7F, 0x09, 0x09, 0x01, 0x01, 0x3E, 0x41, 0x41, 0x51, 0x32,
    0x7F, 0x08, 0x08, 0x08, 0x7F, 0x00, 0x41, 0x7F, 0x41, 0x00, 0x20, 0x40, 0x41, 0x3F, 0x01, 0x7F, 0x08, 0x14, 0x22, 0x41,
    0x7F, 0x40, 0x40, 0x40, 0x40, 0x7F, 0x02, 0x04, 0x02, 0x7F, 0x7F, 0x04, 0x08, 0x10, 0x7F, 0x3E, 0x41, 0x41, 0x41, 0x3E,
    0x7F, 0x09, 0x09, 0x09, 0x06, 0x3E, 0x41, 0x51, 0x21, 0x5E, 0x7F, 0x09, 0x19, 0x29, 0x46, 0x46, 0x49, 0x49, 0x49, 0x31,
    0x01, 0x01, 0x7F, 0x01, 0x01, 0x3F, 0x40, 0x40, 0x40, 0x3F, 0x1F, 0x20, 0x40, 0x20, 0x1F, 0x7F, 0x20, 0x18, 0x20, 0x7F,
    0x63, 0x14, 0x08, 0x14, 0x63, 0x03, 0x04, 0x78, 0x04, 0x03, 0x61, 0x51, 0x49, 0x45, 0x43, 0x00, 0x00, 0x7F, 0x41, 0x41,
    0x02, 0x04, 0x08, 0x10, 0x20, 0x41, 0x41, 0x7F, 0x00, 0x00, 0x04, 0x02, 0x01, 0x02, 0x04, 0x40, 0x40, 0x40, 0x40, 0x40,
    0x00, 0x01, 0x02, 0x04, 0x00, 0x20, 0x54, 0x54, 0x54, 0x78, 0x7F, 0x48, 0x44, 0x44, 0x38, 0x38, 0x44, 0x44, 0x44, 0x20,
    0x38, 0x44, 0x44, 0x48, 0x7F, 0x38, 0x54, 0x54, 0x54, 0x18, 0x08, 0x7E, 0x09, 0x01, 0x02, 0x08, 0x14, 0x54, 0x54, 0x3C,
    0x7F, 0x08, 0x04, 0x04, 0x78, 0x00, 0x44, 0x7D, 0x40, 0x00, 0x20, 0x40, 0x44, 0x3D, 0x00, 0x00, 0x7F, 0x10, 0x28, 0x44,
    0x00, 0x41, 0x7F, 0x40, 0x00, 0x7C, 0x04, 0x18, 0x04, 0x78, 0x7C, 0x08, 0x04, 0x04, 0x78, 0x38, 0x44, 0x44, 0x44, 0x38,
    0x7C, 0x14, 0x14, 0x14, 0x08, 0x08, 0x14, 0x14, 0x18, 0x7C, 0x7C, 0x08, 0x04, 0x04, 0x08, 0x48, 0x54, 0x54, 0x54, 0x20,
    0x04, 0x3F, 0x44, 0x40, 0x20, 0x3C, 0x40, 0x40, 0x20, 0x7C, 0x1C, 0x20, 0x40, 0x20, 0x1C, 0x3C, 0x40, 0x30, 0x40, 0x3C,
    0x44, 0x28, 0x10, 0x28, 0x44, 0x0C, 0x50, 0x50, 0x50, 0x3C, 0x44, 0x64, 0x54, 0x4C, 0x44, 0x00, 0x08, 0x36, 0x41, 0x00,
    0x00, 0x00, 0x7F, 0x00, 0x00, 0x00, 0x41, 0x36, 0x08, 0x00, 0x08, 0x08, 0x2A, 0x1C, 0x08
  ];
  function columnas(c) {
    if (c >= 32 && c <= 126) return FUENTE.slice((c - 32) * 5, (c - 32) * 5 + 5);
    if (c === 247 || c === 248 || c === 176) return [0x00, 0x06, 0x09, 0x09, 0x06];   // °
    return [0x7F, 0x41, 0x41, 0x41, 0x7F];   // símbolo que no está en la fuente
  }

  /* ============================================ Adafruit_GFX ======================================= */
  function gfx(M, W, Hh, o) {
    o.W = W; o.H = Hh; o.rot = 0;
    o.buf = new Uint8Array(W * Hh);
    o.cx = 0; o.cy = 0; o.tx = 1; o.ty = 1; o.color = 1; o.fondo = 1; o.ajuste = true;
    function ancho() { return o.rot & 1 ? Hh : W; }
    function alto() { return o.rot & 1 ? W : Hh; }
    function px(x, y, c) {
      x = Math.trunc(x); y = Math.trunc(y);
      if (x < 0 || y < 0 || x >= ancho() || y >= alto()) return;
      var t;
      switch (o.rot) { case 1: t = x; x = W - 1 - y; y = t; break; case 2: x = W - 1 - x; y = Hh - 1 - y; break; case 3: t = x; x = y; y = Hh - 1 - t; break; }
      var k = y * W + x;
      if (c === 2) o.buf[k] ^= 1; else o.buf[k] = c ? 1 : 0;
    }
    function hl(x, y, w2, c) { for (var i = 0; i < w2; i++) px(x + i, y, c); }
    function vl(x, y, h2, c) { for (var i = 0; i < h2; i++) px(x, y + i, c); }
    function linea(x0, y0, x1, y1, c) {
      var t, empinada = Math.abs(y1 - y0) > Math.abs(x1 - x0);
      if (empinada) { t = x0; x0 = y0; y0 = t; t = x1; x1 = y1; y1 = t; }
      if (x0 > x1) { t = x0; x0 = x1; x1 = t; t = y0; y0 = y1; y1 = t; }
      var dx = x1 - x0, dy = Math.abs(y1 - y0), err = Math.trunc(dx / 2), paso = y0 < y1 ? 1 : -1;
      for (; x0 <= x1; x0++) { if (empinada) px(y0, x0, c); else px(x0, y0, c); err -= dy; if (err < 0) { y0 += paso; err += dx; } }
      M.tv += 0.002 * dx;
    }
    function circuloAyuda(x0, y0, r, esquinas, c) {
      var f = 1 - r, ddx = 1, ddy = -2 * r, x = 0, y = r;
      while (x < y) {
        if (f >= 0) { y--; ddy += 2; f += ddy; }
        x++; ddx += 2; f += ddx;
        if (esquinas & 4) { px(x0 + x, y0 + y, c); px(x0 + y, y0 + x, c); }
        if (esquinas & 2) { px(x0 + x, y0 - y, c); px(x0 + y, y0 - x, c); }
        if (esquinas & 8) { px(x0 - y, y0 + x, c); px(x0 - x, y0 + y, c); }
        if (esquinas & 1) { px(x0 - y, y0 - x, c); px(x0 - x, y0 - y, c); }
      }
    }
    function rellenoAyuda(x0, y0, r, lados, delta, c) {
      var f = 1 - r, ddx = 1, ddy = -2 * r, x = 0, y = r, px0 = x, py0 = y;
      delta++;
      while (x < y) {
        if (f >= 0) { y--; ddy += 2; f += ddy; }
        x++; ddx += 2; f += ddx;
        if (x < y + 1) { if (lados & 1) vl(x0 + x, y0 - y, 2 * y + delta, c); if (lados & 2) vl(x0 - x, y0 - y, 2 * y + delta, c); }
        if (y !== py0) { if (lados & 1) vl(x0 + py0, y0 - px0, 2 * px0 + delta, c); if (lados & 2) vl(x0 - py0, y0 - px0, 2 * px0 + delta, c); py0 = y; }
        px0 = x;
      }
    }
    function letra(x, y, c, color, fondo, sx, sy) {
      var col = columnas(c & 255);
      for (var i = 0; i < 6; i++) {
        var l = i < 5 ? col[i] : 0;
        for (var j = 0; j < 8; j++, l >>= 1) {
          if (l & 1) { if (sx === 1 && sy === 1) px(x + i, y + j, color); else o.fillRect(x + i * sx, y + j * sy, sx, sy, color); }
          else if (fondo !== color) { if (sx === 1 && sy === 1) px(x + i, y + j, fondo); else o.fillRect(x + i * sx, y + j * sy, sx, sy, fondo); }
        }
      }
    }
    function escribirCar(c) {
      if (c === 10) { o.cx = 0; o.cy += o.ty * 8; return; }
      if (c === 13) return;
      if (o.ajuste && o.cx + o.tx * 6 > ancho()) { o.cx = 0; o.cy += o.ty * 8; }
      letra(o.cx, o.cy, c, o.color, o.fondo, o.tx, o.ty);
      o.cx += o.tx * 6;
    }
    function texto(s) { var n = 0; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); if (c > 255) c = 63; escribirCar(c); n++; } return n; }
    o.drawPixel = function (x, y, c) { px(x, y, c); };
    o.getPixel = function (x, y) { return x >= 0 && y >= 0 && x < W && y < Hh ? o.buf[y * W + x] : 0; };
    o.drawLine = function (x0, y0, x1, y1, c) { if (y0 === y1) o.drawFastHLine(Math.min(x0, x1), y0, Math.abs(x1 - x0) + 1, c); else if (x0 === x1) o.drawFastVLine(x0, Math.min(y0, y1), Math.abs(y1 - y0) + 1, c); else linea(x0, y0, x1, y1, c); };
    o.drawFastHLine = function (x, y, w2, c) { hl(x, y, w2, c); };
    o.drawFastVLine = function (x, y, h2, c) { vl(x, y, h2, c); };
    o.drawRect = function (x, y, w2, h2, c) { hl(x, y, w2, c); hl(x, y + h2 - 1, w2, c); vl(x, y, h2, c); vl(x + w2 - 1, y, h2, c); };
    o.fillRect = function (x, y, w2, h2, c) { for (var i = x; i < x + w2; i++) vl(i, y, h2, c); };
    o.fillScreen = function (c) { o.fillRect(0, 0, ancho(), alto(), c); };
    o.drawCircle = function (x0, y0, r, c) {
      var f = 1 - r, ddx = 1, ddy = -2 * r, x = 0, y = r;
      px(x0, y0 + r, c); px(x0, y0 - r, c); px(x0 + r, y0, c); px(x0 - r, y0, c);
      while (x < y) {
        if (f >= 0) { y--; ddy += 2; f += ddy; }
        x++; ddx += 2; f += ddx;
        px(x0 + x, y0 + y, c); px(x0 - x, y0 + y, c); px(x0 + x, y0 - y, c); px(x0 - x, y0 - y, c);
        px(x0 + y, y0 + x, c); px(x0 - y, y0 + x, c); px(x0 + y, y0 - x, c); px(x0 - y, y0 - x, c);
      }
    };
    o.fillCircle = function (x0, y0, r, c) { vl(x0, y0 - r, 2 * r + 1, c); rellenoAyuda(x0, y0, r, 3, 0, c); };
    o.drawRoundRect = function (x, y, w2, h2, r, c) {
      var mx = Math.trunc((w2 < h2 ? w2 : h2) / 2); if (r > mx) r = mx;
      hl(x + r, y, w2 - 2 * r, c); hl(x + r, y + h2 - 1, w2 - 2 * r, c); vl(x, y + r, h2 - 2 * r, c); vl(x + w2 - 1, y + r, h2 - 2 * r, c);
      circuloAyuda(x + r, y + r, r, 1, c); circuloAyuda(x + w2 - r - 1, y + r, r, 2, c); circuloAyuda(x + w2 - r - 1, y + h2 - r - 1, r, 4, c); circuloAyuda(x + r, y + h2 - r - 1, r, 8, c);
    };
    o.fillRoundRect = function (x, y, w2, h2, r, c) {
      var mx = Math.trunc((w2 < h2 ? w2 : h2) / 2); if (r > mx) r = mx;
      o.fillRect(x + r, y, w2 - 2 * r, h2, c);
      rellenoAyuda(x + w2 - r - 1, y + r, r, 1, h2 - 2 * r - 1, c); rellenoAyuda(x + r, y + r, r, 2, h2 - 2 * r - 1, c);
    };
    o.drawTriangle = function (x0, y0, x1, y1, x2, y2, c) { o.drawLine(x0, y0, x1, y1, c); o.drawLine(x1, y1, x2, y2, c); o.drawLine(x2, y2, x0, y0, c); };
    o.fillTriangle = function (x0, y0, x1, y1, x2, y2, c) {
      var p = [[x0, y0], [x1, y1], [x2, y2]].sort(function (a, b) { return a[1] - b[1]; });
      for (var y = p[0][1]; y <= p[2][1]; y++) {
        var xs = [];
        [[0, 1], [1, 2], [0, 2]].forEach(function (e) {
          var a = p[e[0]], b = p[e[1]];
          if (a[1] === b[1]) { if (y === a[1]) xs.push(a[0], b[0]); return; }
          if (y >= Math.min(a[1], b[1]) && y <= Math.max(a[1], b[1])) xs.push(Math.round(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1])));
        });
        if (xs.length) { var x1m = Math.min.apply(null, xs), x2m = Math.max.apply(null, xs); hl(x1m, y, x2m - x1m + 1, c); }
      }
    };
    o.drawBitmap = function (x, y, bmp, w2, h2, c, fondo) {
      var plano = []; (function ir(a) { for (var k = 0; k < a.length; k++) { if (Array.isArray(a[k])) ir(a[k]); else plano.push(a[k]); } })(bmp);
      var ab = Math.trunc((w2 + 7) / 8), b = 0;
      for (var j = 0; j < h2; j++) for (var i = 0; i < w2; i++) {
        b = i & 7 ? b << 1 : (plano[j * ab + Math.trunc(i / 8)] || 0);
        if (b & 0x80) px(x + i, y + j, c); else if (fondo !== undefined) px(x + i, y + j, fondo);
      }
    };
    o.drawXBitmap = function (x, y, bmp, w2, h2, c) {
      var plano = []; (function ir(a) { for (var k = 0; k < a.length; k++) { if (Array.isArray(a[k])) ir(a[k]); else plano.push(a[k]); } })(bmp);
      var ab = Math.trunc((w2 + 7) / 8), b = 0;
      for (var j = 0; j < h2; j++) for (var i = 0; i < w2; i++) { b = i & 7 ? b >> 1 : (plano[j * ab + Math.trunc(i / 8)] || 0); if (b & 1) px(x + i, y + j, c); }
    };
    o.drawChar = function (x, y, c, color, fondo, sx, sy) { letra(x, y, c, color, fondo === undefined ? color : fondo, sx || 1, sy || sx || 1); };
    o.setCursor = function (x, y) { o.cx = x; o.cy = y; };
    o.getCursorX = function () { return o.cx; };
    o.getCursorY = function () { return o.cy; };
    o.setTextSize = function (sx, sy) { o.tx = sx > 0 ? sx : 1; o.ty = sy > 0 ? sy : o.tx; };
    o.setTextColor = function (c, f) { o.color = c; o.fondo = f === undefined ? c : f; };
    o.setTextWrap = function (b) { o.ajuste = !!b; };
    o.cp437 = function () { };
    o.setRotation = function (r) { o.rot = r & 3; };
    o.getRotation = function () { return o.rot; };
    o.width = function () { return ancho(); };
    o.height = function () { return alto(); };
    o.print = function (v, tag, extra) { return texto(v === undefined ? '' : H.aTexto(v, tag, extra, M.P.avr)); };
    o.println = function (v, tag, extra) { return texto((v === undefined ? '' : H.aTexto(v, tag, extra, M.P.avr)) + '\n'); };
    o.write = function (v, tag) { return texto(tag === 's' || tag === 'a' ? H.txt(v) : String.fromCharCode(v & 255)); };
    o.getTextBounds = function () { M.avisar('sugerencia', 'getTextBounds no está disponible', 'Para centrar un texto calcula su ancho: cada letra mide 6 × tamaño píxeles.'); };
    return o;
  }
  var METODOS_GFX = {
    drawPixel: m({ p: ['int', 'int', 'u16'], ret: 'void' }), getPixel: m({ p: ['int', 'int'], ret: 'bool' }),
    drawLine: m({ p: ['int', 'int', 'int', 'int', 'u16'], ret: 'void' }), drawFastHLine: m({ p: ['int', 'int', 'int', 'u16'], ret: 'void' }), drawFastVLine: m({ p: ['int', 'int', 'int', 'u16'], ret: 'void' }),
    drawRect: m({ p: ['int', 'int', 'int', 'int', 'u16'], ret: 'void' }), fillRect: m({ p: ['int', 'int', 'int', 'int', 'u16'], ret: 'void' }), fillScreen: m({ p: ['u16'], ret: 'void' }),
    drawCircle: m({ p: ['int', 'int', 'int', 'u16'], ret: 'void' }), fillCircle: m({ p: ['int', 'int', 'int', 'u16'], ret: 'void' }),
    drawRoundRect: m({ p: ['int', 'int', 'int', 'int', 'int', 'u16'], ret: 'void' }), fillRoundRect: m({ p: ['int', 'int', 'int', 'int', 'int', 'u16'], ret: 'void' }),
    drawTriangle: m({ p: ['int', 'int', 'int', 'int', 'int', 'int', 'u16'], ret: 'void' }), fillTriangle: m({ p: ['int', 'int', 'int', 'int', 'int', 'int', 'u16'], ret: 'void' }),
    drawBitmap: m({ p: ['int', 'int', '$arrL', 'int', 'int', 'u16', 'u16?'], ret: 'void' }), drawXBitmap: m({ p: ['int', 'int', '$arrL', 'int', 'int', 'u16'], ret: 'void' }),
    drawChar: m({ p: ['int', 'int', 'u8', 'u16', 'u16', 'u8', 'u8?'], ret: 'void' }), setCursor: m({ p: ['int', 'int'], ret: 'void' }), getCursorX: m({ p: [], ret: 'int' }), getCursorY: m({ p: [], ret: 'int' }),
    setTextSize: m({ p: ['u8', 'u8?'], ret: 'void' }), setTextColor: m({ p: ['u16', 'u16?'], ret: 'void' }), setTextWrap: m({ p: ['bool'], ret: 'void' }), cp437: m({ p: ['bool?'], ret: 'void' }),
    setRotation: m({ p: ['u8'], ret: 'void' }), getRotation: m({ p: [], ret: 'u8' }), width: m({ p: [], ret: 'int' }), height: m({ p: [], ret: 'int' }),
    print: m({ p: ['$any', 'int?'], ret: 'uint' }), println: m({ p: ['$any?', 'int?'], ret: 'uint' }), write: m({ p: ['$any'], ret: 'uint' }),
    getTextBounds: m({ p: ['$texto', 'int', 'int', '$arr', '$arr', '$arr', '$arr'], ret: 'void' })
  };

  /* ===================================== pantallas (SSD1306, SH1106) =============================== */
  function oled(nombre, tipos, esSH) {
    return function (M, W, Hh) {
      var o = { inicio: false, inv: false, tenue: false, on: true, n: 0, dir: null };
      gfx(M, W || 128, Hh || 64, o);
      o.begin = function (a, b) {
        // SSD1306: begin(SSD1306_SWITCHCAPVCC, 0x3C) · SH110X: begin(0x3C, true)
        var dir = esSH ? (a === undefined ? 0x3C : a) : (b === undefined ? 0x3C : b);
        o.dir = dir; o.inicio = true;
        M.tv += 100;
        var w2 = M.objetos.Wire; if (w2 && !w2.ok) w2.begin();
        var dev = A.buscar(M, { bus: 'i2c', dir: dir, tipos: tipos, nombre: 'la pantalla OLED', sda: w2 && w2.sda, scl: w2 && w2.scl });
        o.$dev = dev; o.$t = M.ahoraV();
        if (dev && dev.d && dev.d.id === 'oled-13-i2c' && !esSH) M.avisar('sugerencia', 'Esta OLED usa el controlador SH1106', 'La OLED de 1.3" funciona con la librería Adafruit_SH110X (Adafruit_SH1106G). Con Adafruit_SSD1306 la imagen sale corrida en la pantalla real.');
        return dev && (!dev.vivo || dev.vivo()) ? 1 : 0;
      };
      o.display = function () {
        if (!o.inicio) { M.avisar('advertencia', 'Falta display.begin()', 'Llama display.begin(…) en setup() antes de dibujar: sin eso la pantalla no enciende.'); return; }
        M.tv += o.W * o.H / 8 * 0.09 / 8;   // mandar la imagen por I2C tarda (≈ 25 ms a 100 kHz para 128×64)
        var dev = A.dispositivoDe(o, M, { bus: 'i2c', dir: o.dir, tipos: tipos, nombre: 'la pantalla OLED' });
        if (!dev) return;
        o.n++;
        dev.rt.oled = { w: o.W, h: o.H, buf: o.buf.slice(), inv: o.inv, tenue: o.tenue, on: o.on, n: o.n };
      };
      o.clearDisplay = function () { o.buf.fill(0); };
      o.clear = o.clearDisplay;
      o.invertDisplay = function (b) { o.inv = !!b; enviarEstado(); };
      o.dim = function (b) { o.tenue = !!b; enviarEstado(); };
      o.oled_command = o.ssd1306_command = function (c) { if (c === 0xAE) { o.on = false; enviarEstado(); } else if (c === 0xAF) { o.on = true; enviarEstado(); } };
      o.startscrollright = o.startscrollleft = o.startscrolldiagright = o.startscrolldiagleft = o.stopscroll = function () { };
      o.setContrast = function () { };
      function enviarEstado() { var d = o.$dev; if (d && d.rt && d.rt.oled) { d.rt.oled.inv = o.inv; d.rt.oled.tenue = o.tenue; d.rt.oled.on = o.on; d.rt.oled.n = ++o.n; } }
      return o;
    };
  }
  function mezclar(a, b) { var r = {}; Object.keys(a).forEach(function (k) { r[k] = a[k]; }); Object.keys(b).forEach(function (k) { r[k] = b[k]; }); return r; }
  var COMUNES = { display: m(V0), clearDisplay: m(V0), invertDisplay: m({ p: ['bool'], ret: 'void' }), dim: m({ p: ['bool'], ret: 'void' }), setContrast: m({ p: ['u8'], ret: 'void' }),
    startscrollright: m({ p: ['u8', 'u8'], ret: 'void' }), startscrollleft: m({ p: ['u8', 'u8'], ret: 'void' }), startscrolldiagright: m({ p: ['u8', 'u8'], ret: 'void' }), startscrolldiagleft: m({ p: ['u8', 'u8'], ret: 'void' }), stopscroll: m(V0) };
  A.api.clases.Adafruit_SSD1306 = {
    tam: 40, h: 'Adafruit_SSD1306.h', ctor: ['u8', 'u8', '&TwoWire?', 's8?', 'ulong?', 'ulong?'], crear: oled('Adafruit_SSD1306', /^oled-(096|13)-i2c$/, false),
    metodos: mezclar(METODOS_GFX, mezclar(COMUNES, { begin: m({ p: ['u8?', 'u8?', 'bool?', 'bool?'], ret: 'bool' }), ssd1306_command: m({ p: ['u8'], ret: 'void' }) }))
  };
  A.api.clases.Adafruit_SH1106G = {
    tam: 40, h: 'Adafruit_SH110X.h', ctor: ['u16', 'u16', '&TwoWire?', 's8?', 'ulong?', 'ulong?'], crear: oled('Adafruit_SH1106G', /^oled-(096|13)-i2c$/, true),
    metodos: mezclar(METODOS_GFX, mezclar(COMUNES, { begin: m({ p: ['u8?', 'bool?'], ret: 'bool' }), oled_command: m({ p: ['u8'], ret: 'void' }), clear: m(V0) }))
  };
  A.librerias['Adafruit_GFX.h'] = {};
  A.librerias['Adafruit_SSD1306.h'] = {
    clases: ['Adafruit_SSD1306'], incluye: ['Wire.h', 'Adafruit_GFX.h'],
    macros: ['SSD1306_BLACK 0', 'SSD1306_WHITE 1', 'SSD1306_INVERSE 2', 'BLACK 0', 'WHITE 1', 'INVERSE 2', 'SSD1306_SWITCHCAPVCC 0x02', 'SSD1306_EXTERNALVCC 0x01',
      'SSD1306_DISPLAYOFF 0xAE', 'SSD1306_DISPLAYON 0xAF'].map(function (x) { return '#define ' + x; }).join('\n')
  };
  A.librerias['Adafruit_SH110X.h'] = { clases: ['Adafruit_SH1106G'], incluye: ['Wire.h', 'Adafruit_GFX.h'], macros: '#define SH110X_BLACK 0\n#define SH110X_WHITE 1\n#define SH110X_INVERSE 2' };
})(window);
