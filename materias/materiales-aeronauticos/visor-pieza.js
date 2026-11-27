/* Visor 3D de piezas (Materiales Aeronáuticos). WebGL 1 escrito a mano: sin librerías, sin módulos, sin fetch.
   Las piezas son archivos .js de piezas/ (scripts/convertir-pieza.ps1) que dejan sus triángulos en
   window.BID_DATA.piezas[id] con el eje largo en X.

   VisorPieza.crear(contenedor, pieza, opciones) → { resaltar(tipo), estirar(si), destruir() }
     resaltar('longitud')  pinta en guinda la zona calibrada (la parte angosta y uniforme, donde se mide L₀)
     resaltar('area')      pinta una rebanada en el centro: la sección transversal A₀
     resaltar(null)        sin resalte
     estirar(true|false)   alarga la zona calibrada de forma EXAGERADA (el ΔL real no se vería)
   Rendimiento (equipo del autor: HD 4000): dibuja solo cuando algo cambia o gira; deja de girar fuera de pantalla;
   resolución limitada a 1.5×. Con "reducir movimiento" no gira solo y los cambios son instantáneos. */
(function () {
  'use strict';

  var GUINDA = [0x6f / 255, 0x1d / 255, 0x46 / 255];
  var reducido = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Matemáticas mínimas (matrices 4×4 en columnas, como WebGL) ---------- */
  function perspectiva(fov, asp, cerca, lejos) {
    var f = 1 / Math.tan(fov / 2), nf = 1 / (cerca - lejos);
    return [f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (lejos + cerca) * nf, -1, 0, 0, 2 * lejos * cerca * nf, 0];
  }
  function mult(a, b) {
    var r = new Array(16);
    for (var c = 0; c < 4; c++) for (var f = 0; f < 4; f++) {
      r[c * 4 + f] = a[f] * b[c * 4] + a[4 + f] * b[c * 4 + 1] + a[8 + f] * b[c * 4 + 2] + a[12 + f] * b[c * 4 + 3];
    }
    return r;
  }
  function rotX(t) { var c = Math.cos(t), s = Math.sin(t); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; }
  function rotY(t) { var c = Math.cos(t), s = Math.sin(t); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; }
  function trasl(x, y, z) { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]; }
  function hexRgb(h) { var n = parseInt(String(h || '#9a9da2').slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }

  /* ---------- Geometría ---------- */
  function decodificar(b64) {
    var bin = atob(b64), n = bin.length, u8 = new Uint8Array(n);
    for (var i = 0; i < n; i++) u8[i] = bin.charCodeAt(i);
    return new Float32Array(u8.buffer);
  }

  /* Normales suaves con pliegue: cada esquina promedia las caras que comparten su posición y forman menos de 35°
     con su propia cara. Así las curvas (filetes) se ven lisas y las aristas vivas siguen marcadas. */
  function normales(p) {
    var nt = p.length / 9, fn = new Float32Array(nt * 3), i, k;
    for (i = 0; i < nt; i++) {
      var o = i * 9;
      var ux = p[o + 3] - p[o], uy = p[o + 4] - p[o + 1], uz = p[o + 5] - p[o + 2];
      var vx = p[o + 6] - p[o], vy = p[o + 7] - p[o + 1], vz = p[o + 8] - p[o + 2];
      fn[i * 3] = uy * vz - uz * vy; fn[i * 3 + 1] = uz * vx - ux * vz; fn[i * 3 + 2] = ux * vy - uy * vx; // con área
    }
    var mapa = {}, clave, esc = 1e3;
    for (i = 0; i < nt * 3; i++) {
      clave = Math.round(p[i * 3] * esc) + ',' + Math.round(p[i * 3 + 1] * esc) + ',' + Math.round(p[i * 3 + 2] * esc);
      (mapa[clave] || (mapa[clave] = [])).push(i);
    }
    var out = new Float32Array(p.length), umbral = Math.cos(35 * Math.PI / 180);
    function unit(t) {
      var x = fn[t * 3], y = fn[t * 3 + 1], z = fn[t * 3 + 2], l = Math.sqrt(x * x + y * y + z * z) || 1;
      return [x / l, y / l, z / l];
    }
    Object.keys(mapa).forEach(function (c) {
      var esquinas = mapa[c];
      for (var a = 0; a < esquinas.length; a++) {
        var ta = (esquinas[a] / 3) | 0, na = unit(ta), sx = 0, sy = 0, sz = 0;
        for (var b = 0; b < esquinas.length; b++) {
          var tb = (esquinas[b] / 3) | 0, nb = unit(tb);
          if (na[0] * nb[0] + na[1] * nb[1] + na[2] * nb[2] >= umbral) { sx += fn[tb * 3]; sy += fn[tb * 3 + 1]; sz += fn[tb * 3 + 2]; }
        }
        var l = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1;
        k = esquinas[a] * 3; out[k] = sx / l; out[k + 1] = sy / l; out[k + 2] = sz / l;
      }
    });
    return out;
  }

  /* Zona calibrada: a lo largo de X, el tramo central donde la sección es la mínima (±3 %).
     Si la pieza no tiene un tramo angosto claro, se usa la mitad central. */
  function zonaCalibrada(p, minX, maxX) {
    var N = 80, lo = [], hi = [], i, b;
    for (b = 0; b < N; b++) { lo[b] = [Infinity, Infinity]; hi[b] = [-Infinity, -Infinity]; }
    for (i = 0; i < p.length; i += 3) {
      b = Math.min(N - 1, Math.max(0, Math.floor((p[i] - minX) / (maxX - minX) * N)));
      if (p[i + 1] < lo[b][0]) lo[b][0] = p[i + 1]; if (p[i + 1] > hi[b][0]) hi[b][0] = p[i + 1];
      if (p[i + 2] < lo[b][1]) lo[b][1] = p[i + 2]; if (p[i + 2] > hi[b][1]) hi[b][1] = p[i + 2];
    }
    var tam = [], minimo = Infinity;
    for (b = 0; b < N; b++) {
      tam[b] = hi[b][0] >= lo[b][0] ? (hi[b][0] - lo[b][0]) + (hi[b][1] - lo[b][1]) : NaN;
      if (b > N * 0.2 && b < N * 0.8 && tam[b] < minimo) minimo = tam[b];
    }
    var c = N >> 1, a = c, z = c;
    if (!(tam[c] <= minimo * 1.03)) return [minX + (maxX - minX) * 0.25, minX + (maxX - minX) * 0.75];
    while (a > 0 && !(tam[a - 1] > minimo * 1.03)) a--;
    while (z < N - 1 && !(tam[z + 1] > minimo * 1.03)) z++;
    var paso = (maxX - minX) / N, g0 = minX + a * paso, g1 = minX + (z + 1) * paso;
    if (g1 - g0 > (maxX - minX) * 0.95) return [minX + (maxX - minX) * 0.25, minX + (maxX - minX) * 0.75];
    return [g0, g1];
  }

  /* ---------- Sombreadores ---------- */
  var VS = [
    'attribute vec3 aPos; attribute vec3 aNor;',
    'uniform mat4 uMvp; uniform mat4 uMv; uniform vec2 uCal; uniform float uEstira;',
    'varying vec3 vN; varying vec3 vV; varying float vX;',
    'void main(){',
    '  vec3 p = aPos; float L = uCal.y - uCal.x; float c = (uCal.x + uCal.y) * 0.5;',
    '  if (p.x < uCal.x) p.x -= uEstira * L * 0.5;',
    '  else if (p.x > uCal.y) p.x += uEstira * L * 0.5;',
    '  else p.x = c + (p.x - c) * (1.0 + uEstira);',
    '  vX = aPos.x;',
    '  vec4 v = uMv * vec4(p, 1.0); vV = -v.xyz; vN = mat3(uMv) * aNor;',
    '  gl_Position = uMvp * vec4(p, 1.0);',
    '}'
  ].join('\n');
  var FS = [
    'precision mediump float;',
    'uniform vec3 uColor; uniform vec3 uAcento; uniform vec2 uBanda; uniform float uBandaOn;',
    'varying vec3 vN; varying vec3 vV; varying float vX;',
    'void main(){',
    '  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;',
    '  vec3 v = normalize(vV);',
    '  float ancho = max(uBanda.y - uBanda.x, 0.0001) * 0.04;',
    '  float dentro = smoothstep(uBanda.x - ancho, uBanda.x + ancho, vX) * (1.0 - smoothstep(uBanda.y - ancho, uBanda.y + ancho, vX));',
    '  vec3 base = mix(uColor, uAcento, dentro * uBandaOn * 0.85);',
    '  vec3 l1 = normalize(vec3(-0.45, 0.75, 0.6)); vec3 l2 = normalize(vec3(0.7, -0.2, 0.5));',
    '  float d = max(dot(n, l1), 0.0) * 0.85 + max(dot(n, l2), 0.0) * 0.3;',
    '  float cielo = 0.5 + 0.5 * n.y;',
    '  vec3 amb = mix(vec3(0.20, 0.19, 0.20), vec3(0.42, 0.43, 0.46), cielo);',
    '  vec3 h = normalize(l1 + v); float s = pow(max(dot(n, h), 0.0), 48.0);',
    '  float borde = pow(1.0 - max(dot(n, v), 0.0), 3.0);',
    '  vec3 col = base * (amb + d) + mix(vec3(1.0), base, 0.35) * s * 0.55 + borde * 0.18;',
    '  gl_FragColor = vec4(pow(col, vec3(1.0 / 1.1)), 1.0);',
    '}'
  ].join('\n');

  function compilar(gl, tipo, src) {
    var s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }

  /* ---------- Visor ---------- */
  function crear(cont, pieza, opciones) {
    opciones = opciones || {};
    var canvas = document.createElement('canvas');
    canvas.className = 'visor__lienzo';
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Pieza en 3D: ' + [pieza.nombre, pieza.material].filter(Boolean).join(', ') +
      '. Arrastra o usa las flechas para girarla; Inicio la regresa a la vista inicial.');
    cont.appendChild(canvas);

    var gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true }) ||
             canvas.getContext('experimental-webgl');
    if (!gl) { canvas.remove(); return null; }

    var pos = decodificar(pieza.posiciones), nor = normales(pos), nVert = pos.length / 3;
    var minX = Infinity, maxX = -Infinity, radio = 0, i, mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (i = 0; i < pos.length; i += 3) {
      if (pos[i] < minX) minX = pos[i]; if (pos[i] > maxX) maxX = pos[i];
      for (var e = 0; e < 3; e++) { if (pos[i + e] < mn[e]) mn[e] = pos[i + e]; if (pos[i + e] > mx[e]) mx[e] = pos[i + e]; }
      var r = Math.sqrt(pos[i] * pos[i] + pos[i + 1] * pos[i + 1] + pos[i + 2] * pos[i + 2]); if (r > radio) radio = r;
    }
    var cal = zonaCalibrada(pos, minX, maxX);
    var cx = (cal[0] + cal[1]) / 2, rebanada = Math.max((maxX - minX) * 0.012, 0.5);
    var bandas = { longitud: cal, area: [cx - rebanada, cx + rebanada] };

    var prog, buf = {}, loc = {};
    function iniciarGL() {
      prog = gl.createProgram();
      gl.attachShader(prog, compilar(gl, gl.VERTEX_SHADER, VS));
      gl.attachShader(prog, compilar(gl, gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog); gl.useProgram(prog);
      ['uMvp', 'uMv', 'uCal', 'uEstira', 'uColor', 'uAcento', 'uBanda', 'uBandaOn'].forEach(function (n) { loc[n] = gl.getUniformLocation(prog, n); });
      [['aPos', pos], ['aNor', nor]].forEach(function (par) {
        var b = gl.createBuffer(), a = gl.getAttribLocation(prog, par[0]);
        gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, par[1], gl.STATIC_DRAW);
        gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 0, 0);
        buf[par[0]] = b;
      });
      gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);
    }
    iniciarGL();

    /* Estado de la vista */
    var INI = { yaw: -0.5, pitch: 0.38 };
    var yaw = INI.yaw, pitch = INI.pitch, girando = !reducido && opciones.girar !== false;
    var banda = bandas.longitud, bandaOn = 0, bandaMeta = 0, estira = 0, estiraMeta = 0;
    var ESTIRA_MAX = 0.12; // 12 % de la zona calibrada: exagerado a propósito para que se vea
    var visible = true, raf = 0, ultimo = 0, arrastre = null, perdido = false, dist = 0, distMeta = 0;
    var FOV = 0.5;

    /* Encuadre: la distancia a la que las 8 esquinas de la caja (con el estiramiento máximo) caben en el lienzo con
       la orientación actual. Al girar, la cámara se acerca o se aleja suavemente para que la pieza llene la vista. */
    function encuadre(asp, rot) {
      var tv = Math.tan(FOV / 2), th = tv * asp, d = 0, extra = (cal[1] - cal[0]) * ESTIRA_MAX * 0.5;
      for (var c = 0; c < 8; c++) {
        var x = (c & 1 ? mx[0] + extra : mn[0] - extra), y = (c & 2 ? mx[1] : mn[1]), z = (c & 4 ? mx[2] : mn[2]);
        var vx = rot[0] * x + rot[4] * y + rot[8] * z, vy = rot[1] * x + rot[5] * y + rot[9] * z, vz = rot[2] * x + rot[6] * y + rot[10] * z;
        d = Math.max(d, vz + Math.abs(vx) / th, vz + Math.abs(vy) / tv);
      }
      /* Mínimo 2.2 radios: de punta, acercarse más deforma la pieza con la perspectiva. */
      return Math.max(d * 1.1, radio * 2.2);
    }

    function tam() {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      var w = Math.max(1, Math.round(canvas.clientWidth * dpr)), h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    }
    function dibujar() {
      if (perdido) return;
      tam();
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      var asp = canvas.width / canvas.height, rr = radio * (1 + ESTIRA_MAX * 0.5);
      var rot = mult(rotX(pitch), rotY(yaw));
      distMeta = encuadre(asp, rot);
      if (!dist) dist = distMeta;
      var mv = mult(trasl(0, 0, -dist), rot);
      var mvp = mult(perspectiva(FOV, asp, Math.max(0.1, dist - rr * 1.5), dist + rr * 1.5), mv);
      gl.uniformMatrix4fv(loc.uMvp, false, new Float32Array(mvp));
      gl.uniformMatrix4fv(loc.uMv, false, new Float32Array(mv));
      gl.uniform2f(loc.uCal, cal[0], cal[1]);
      gl.uniform1f(loc.uEstira, estira * ESTIRA_MAX);
      gl.uniform3fv(loc.uColor, hexRgb(pieza.color));
      gl.uniform3fv(loc.uAcento, GUINDA);
      gl.uniform2f(loc.uBanda, banda[0], banda[1]);
      gl.uniform1f(loc.uBandaOn, bandaOn);
      gl.drawArrays(gl.TRIANGLES, 0, nVert);
    }
    function acercar(v, meta, dt, vel) { if (reducido) return meta; var d = meta - v, p = Math.min(1, dt * vel); return Math.abs(d) < 0.002 ? meta : v + d * p; }
    function ocupado() { return (girando && visible) || bandaOn !== bandaMeta || estira !== estiraMeta || Math.abs(dist - distMeta) > distMeta * 0.002; }
    function cuadro(t) {
      raf = 0;
      var dt = ultimo ? Math.min(0.05, (t - ultimo) / 1000) : 0.016; ultimo = t;
      if (girando && !arrastre) yaw += dt * 0.32;
      dist = reducido ? distMeta : dist + (distMeta - dist) * Math.min(1, dt * 3);
      bandaOn = acercar(bandaOn, bandaMeta, dt, 8);
      estira = acercar(estira, estiraMeta, dt, 2.2);
      dibujar();
      if (ocupado()) raf = requestAnimationFrame(cuadro); else ultimo = 0;
    }
    function pedir() { if (!raf) raf = requestAnimationFrame(cuadro); }

    /* Arrastrar para girar; flechas; Inicio o doble clic = vista inicial */
    canvas.addEventListener('pointerdown', function (e) {
      arrastre = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); canvas.classList.add('is-arrastrando');
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!arrastre) return;
      yaw += (e.clientX - arrastre.x) * 0.01;
      pitch = Math.max(-1.45, Math.min(1.45, pitch + (e.clientY - arrastre.y) * 0.01));
      arrastre = { x: e.clientX, y: e.clientY }; pedir();
    });
    function soltar() { arrastre = null; canvas.classList.remove('is-arrastrando'); }
    canvas.addEventListener('pointerup', soltar);
    canvas.addEventListener('pointercancel', soltar);
    function inicial() { yaw = INI.yaw; pitch = INI.pitch; pedir(); }
    canvas.addEventListener('dblclick', inicial);
    canvas.addEventListener('keydown', function (e) {
      var k = e.key, paso = 0.26;
      if (k === 'ArrowLeft') yaw -= paso; else if (k === 'ArrowRight') yaw += paso;
      else if (k === 'ArrowUp') pitch = Math.max(-1.45, pitch - paso); else if (k === 'ArrowDown') pitch = Math.min(1.45, pitch + paso);
      else if (k === 'Home') { inicial(); } else return;
      e.preventDefault(); pedir();
    });

    /* Fuera de pantalla no gira (ahorra GPU con varias piezas en la página) */
    var obs = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting; if (visible) pedir();
    }) : null;
    if (obs) obs.observe(canvas);
    var ro = 'ResizeObserver' in window ? new ResizeObserver(function () { pedir(); }) : null;
    if (ro) ro.observe(canvas);

    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); perdido = true; if (raf) cancelAnimationFrame(raf); raf = 0; });
    canvas.addEventListener('webglcontextrestored', function () { perdido = false; iniciarGL(); pedir(); });

    pedir();

    return {
      lienzo: canvas,
      resaltar: function (tipo) {
        if (tipo && bandas[tipo]) { banda = bandas[tipo]; bandaMeta = 1; if (reducido || bandaOn === 0) bandaOn = reducido ? 1 : bandaOn; }
        else bandaMeta = 0;
        pedir();
      },
      estirar: function (si) { estiraMeta = si ? 1 : 0; pedir(); },
      girar: function (si) { girando = !!si; pedir(); return girando; },
      girando: function () { return girando; },
      inicial: inicial,
      destruir: function () {
        if (raf) cancelAnimationFrame(raf); if (obs) obs.disconnect(); if (ro) ro.disconnect();
        var ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); canvas.remove();
      }
    };
  }

  window.VisorPieza = { crear: crear };
})();
