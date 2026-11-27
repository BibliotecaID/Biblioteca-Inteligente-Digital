/* =====================================================================================================
   ARDUINO · LÉXICO Y PREPROCESADOR
   -----------------------------------------------------------------------------------------------------
   1) tokenizar(texto): convierte el sketch en "tokens" (palabras, números, caracteres, textos y
      símbolos), cada uno con su número de línea. Las líneas que empiezan con # son directivas.
   2) preprocesar(tokens, opciones): resuelve #include, #define (con y sin parámetros, # y ##), #undef,
      #if / #ifdef / #ifndef / #elif / #else / #endif, #error, #warning y #pragma, y expande las macros.
   Los errores se lanzan como A.ErrorCodigo { linea, msg } con un mensaje en español para el estudiante.
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab;
  var A = LAB.arduino = LAB.arduino || {};

  /* Error de compilación con número de línea (lo muestra el editor). */
  function ErrorCodigo(linea, msg) { this.linea = linea; this.msg = msg; }
  A.ErrorCodigo = ErrorCodigo;
  function fallar(linea, msg) { throw new ErrorCodigo(linea, msg); }
  A.fallar = fallar;

  var OPS = ['<<=', '>>=', '...', '->', '++', '--', '<<', '>>', '<=', '>=', '==', '!=', '&&', '||', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '::', '##',
    '+', '-', '*', '/', '%', '<', '>', '=', '!', '~', '&', '|', '^', '?', ':', ';', ',', '.', '(', ')', '[', ']', '{', '}', '#'];
  var ESC = { n: 10, t: 9, r: 13, a: 7, b: 8, f: 12, v: 11, e: 27, '\\': 92, "'": 39, '"': 34, '?': 63 };

  function esLetra(c) { return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c === '_'; }
  function esDigito(c) { return c >= '0' && c <= '9'; }

  /** Secuencia de escape a partir de s[i] (justo después de la barra). Devuelve [código, índice siguiente]. */
  function escape(s, i, linea) {
    var c = s[i], m;
    if (c === undefined || c === '\n') fallar(linea, 'Hay una barra \\ al final del texto: el texto quedó sin cerrar.');
    if (c === 'x') {
      m = /^[0-9a-fA-F]{1,2}/.exec(s.slice(i + 1, i + 3));
      if (!m) fallar(linea, 'Después de \\x van dígitos hexadecimales, por ejemplo \\x41.');
      return [parseInt(m[0], 16), i + 1 + m[0].length];
    }
    if (c >= '0' && c <= '7') { m = /^[0-7]{1,3}/.exec(s.slice(i, i + 3)); return [parseInt(m[0], 8) & 255, i + m[0].length]; }
    if (Object.prototype.hasOwnProperty.call(ESC, c)) return [ESC[c], i + 1];
    return [c.charCodeAt(0), i + 1];
  }

  /**
   * Convierte texto en tokens: { t: 'id'|'num'|'chr'|'str'|'op'|'dir'|'fin', v, l (línea), raw }.
   * num: { v (valor), flot (con punto o exponente), suf ('', 'u', 'l', 'ul', 'll', 'ull', 'f'), base }.
   * sinDirectivas: para el cuerpo de una macro (# es un operador, no una directiva).
   */
  function tokenizar(s, lineaInicial, sinDirectivas) {
    var t = [], i = 0, n = s.length, linea = lineaInicial || 1, inicioLinea = true, j, k, m;
    while (i < n) {
      var c = s[i];
      if (c === '\n') { linea++; i++; inicioLinea = true; continue; }
      if (c === ' ' || c === '\t' || c === '\r' || c === '\f' || c === '\v' || c === ' ' || c === '﻿') { i++; continue; }
      if (c === '\\' && (s[i + 1] === '\n' || (s[i + 1] === '\r' && s[i + 2] === '\n'))) { i += s[i + 1] === '\r' ? 3 : 2; linea++; continue; }
      if (c === '/' && s[i + 1] === '/') { while (i < n && s[i] !== '\n') i++; continue; }
      if (c === '/' && s[i + 1] === '*') {
        var fin = s.indexOf('*/', i + 2);
        if (fin < 0) fallar(linea, 'Este comentario /* no se cierra: falta */.');
        for (k = i; k < fin; k++) if (s[k] === '\n') linea++;
        i = fin + 2; continue;
      }
      if (c === '#' && inicioLinea && !sinDirectivas) {
        // directiva: el resto de la línea (con \ para continuar), sin comentarios
        var txt = '', l0 = linea;
        j = i + 1;
        while (j < n && s[j] !== '\n') {
          if (s[j] === '\\' && (s[j + 1] === '\n' || (s[j + 1] === '\r' && s[j + 2] === '\n'))) { j += s[j + 1] === '\r' ? 3 : 2; linea++; txt += ' '; continue; }
          if (s[j] === '/' && s[j + 1] === '/') { while (j < n && s[j] !== '\n') j++; break; }
          if (s[j] === '/' && s[j + 1] === '*') {
            var f2 = s.indexOf('*/', j + 2);
            if (f2 < 0) fallar(linea, 'Este comentario /* no se cierra: falta */.');
            for (k = j; k < f2; k++) if (s[k] === '\n') linea++;
            txt += ' '; j = f2 + 2; continue;
          }
          txt += s[j]; j++;
        }
        t.push({ t: 'dir', v: txt.replace(/\r/g, '').trim(), l: l0 });
        i = j; continue;
      }
      inicioLinea = false;

      // identificadores y palabras clave
      if (esLetra(c)) {
        j = i + 1;
        while (j < n && (esLetra(s[j]) || esDigito(s[j]))) j++;
        var id = s.slice(i, j);
        // prefijos de texto (u8"…", L"…") y texto crudo R"(…)": no se usan en Arduino
        if (s[j] === '"' && /^(u8|u|U|L)$/.test(id)) { i = j; continue; }
        if (s[j] === '"' && id === 'R') fallar(linea, 'El texto crudo R"(...)" no está disponible: usa un texto normal entre comillas.');
        t.push({ t: 'id', v: id, l: linea, raw: id });
        i = j; continue;
      }

      // números
      if (esDigito(c) || (c === '.' && esDigito(s[i + 1]))) {
        var resto = s.slice(i, i + 80), num;
        if ((m = /^0[xX]([0-9a-fA-F']+)([uUlL]*)/.exec(resto))) num = { v: parseInt(m[1].replace(/'/g, ''), 16), flot: false, suf: m[2].toLowerCase(), base: 16 };
        else if ((m = /^0[bB]([01']+)([uUlL]*)/.exec(resto))) num = { v: parseInt(m[1].replace(/'/g, ''), 2), flot: false, suf: m[2].toLowerCase(), base: 2 };
        else if ((m = /^((?:\d[\d']*)?\.?[\d']*(?:[eE][+-]?\d+)?)([fFlLuU]*)/.exec(resto)) && m[1]) {
          var cuerpo = m[1].replace(/'/g, ''), suf = m[2].toLowerCase(), flot = /[.eE]/.test(cuerpo);
          if (!flot && suf.indexOf('f') >= 0) fallar(linea, 'Al número ' + cuerpo + ' le sobra la "f": la f solo va en números con punto, como ' + cuerpo + '.0f.');
          if (!flot && /^0\d+$/.test(cuerpo)) {
            if (/[89]/.test(cuerpo)) fallar(linea, 'El número ' + cuerpo + ' empieza con 0, y en C++ eso significa octal (base 8), donde no existen el 8 ni el 9. Quita el 0 inicial.');
            num = { v: parseInt(cuerpo, 8), flot: false, suf: suf, base: 8 };
          } else num = { v: flot ? parseFloat(cuerpo) : parseInt(cuerpo, 10), flot: flot, suf: suf, base: 10 };
          if (/^[eE]/.test(cuerpo)) m = null;
        }
        if (!num || !m) fallar(linea, 'Número mal escrito cerca de «' + resto.slice(0, 12) + '».');
        j = i + m[0].length;
        if (j < n && (esLetra(s[j]) || esDigito(s[j]))) fallar(linea, 'Número mal escrito: «' + s.slice(i, j + 1) + '». Un nombre de variable no puede empezar con un dígito.');
        num.t = 'num'; num.l = linea; num.raw = s.slice(i, j);
        t.push(num);
        i = j; continue;
      }

      // carácter 'a'
      if (c === "'") {
        var codigos = [];
        j = i + 1;
        while (j < n && s[j] !== "'") {
          if (s[j] === '\n') fallar(linea, "Falta cerrar el carácter con comilla simple ('A').");
          if (s[j] === '\\') { var e = escape(s, j + 1, linea); codigos.push(e[0]); j = e[1]; }
          else { codigos.push(s.charCodeAt(j)); j++; }
        }
        if (j >= n) fallar(linea, "Falta cerrar el carácter con comilla simple ('A').");
        if (!codigos.length) fallar(linea, "'' está vacío: un char lleva un carácter, por ejemplo 'A'.");
        if (codigos.length > 1) fallar(linea, "Entre comillas simples va un solo carácter, como 'A'. Para un texto usa comillas dobles: \"Hola\".");
        t.push({ t: 'chr', v: codigos[0] > 255 ? 63 : codigos[0], l: linea, raw: s.slice(i, j + 1) });
        i = j + 1; continue;
      }

      // texto "abc"
      if (c === '"') {
        var txt2 = '';
        j = i + 1;
        while (j < n && s[j] !== '"') {
          if (s[j] === '\n') fallar(linea, 'Falta cerrar el texto con comillas dobles (").');
          if (s[j] === '\\') {
            if (s[j + 1] === '\n') { j += 2; linea++; continue; }
            var e2 = escape(s, j + 1, linea); txt2 += String.fromCharCode(e2[0]); j = e2[1];
          } else { txt2 += s[j]; j++; }
        }
        if (j >= n) fallar(linea, 'Falta cerrar el texto con comillas dobles (").');
        t.push({ t: 'str', v: txt2, l: linea, raw: s.slice(i, j + 1) });
        i = j + 1; continue;
      }

      // comillas tipográficas pegadas desde una página web o un documento
      if (/[“”„«»]/.test(c)) fallar(linea, 'Las comillas tipográficas “ ” no sirven en C++ (suelen venir de copiar de una página o de Word). Cámbialas por comillas rectas ".');
      if (/[‘’]/.test(c)) fallar(linea, "Las comillas tipográficas ‘ ’ no sirven en C++. Cámbialas por comillas rectas '.");

      // operadores
      var op = null;
      for (k = 0; k < OPS.length; k++) if (s.substr(i, OPS[k].length) === OPS[k]) { op = OPS[k]; break; }
      if (!op) fallar(linea, 'El carácter «' + c + '» no se puede usar aquí.');
      t.push({ t: 'op', v: op, l: linea, raw: op });
      i += op.length;
    }
    t.push({ t: 'fin', l: linea, raw: '' });
    return t;
  }
  A.tokenizar = tokenizar;

  /* ============================================ PREPROCESADOR ===================================== */
  function textoDe(tk) {
    if (tk.raw != null && tk.raw !== '') return tk.raw;
    if (tk.t === 'str') return JSON.stringify(tk.v);
    if (tk.t === 'chr') return "'" + String.fromCharCode(tk.v) + "'";
    return String(tk.v);
  }

  /**
   * opciones: { macros: { NOMBRE: 'texto' }, prelude: '#define …' (macros del núcleo de Arduino),
   *             fecha: Date }
   * Devuelve { tokens, includes: [{ nombre, l, comillas }], avisos: [{ l, msg }] }.
   */
  A.preprocesar = function (tokens, opciones) {
    opciones = opciones || {};
    var macros = {}, includes = [], avisos = [], pila = [], salida = [], pendiente = [];
    var fecha = opciones.fecha || new Date();
    var MESES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    function dos(x) { return (x < 10 ? '0' : '') + x; }

    function activo() { return !pila.length || pila[pila.length - 1].activo; }

    function definirTexto(linea, l) {
      var m = /^([A-Za-z_]\w*)(\(([^)]*)\))?\s*([\s\S]*)$/.exec(linea);
      if (!m) fallar(l, 'Después de #define va un nombre, por ejemplo: #define LED 13');
      var params = null;
      if (m[2] != null) {
        params = m[3].trim() ? m[3].split(',').map(function (p) { return p.trim(); }) : [];
        params.forEach(function (p) { if (!/^([A-Za-z_]\w*|\.\.\.)$/.test(p)) fallar(l, 'El parámetro «' + p + '» de la macro ' + m[1] + ' no es un nombre válido.'); });
      }
      var cuerpo = tokenizar(m[4] || '', l, true);
      cuerpo.pop();
      cuerpo.forEach(function (tk) { tk.l = l; });
      macros[m[1]] = { params: params, cuerpo: cuerpo, l: l };
    }

    function nombreDe(resto, l) {
      var m = /^([A-Za-z_]\w*)/.exec(resto.trim());
      if (!m) fallar(l, 'Falta el nombre de la macro.');
      return m[1];
    }

    /* ---------------------------------------- expansión de macros ----------------------------------- */
    function copiar(lista, l, ocultar, base) {
      return lista.map(function (tk) {
        var o = {};
        for (var k in tk) if (Object.prototype.hasOwnProperty.call(tk, k)) o[k] = tk[k];
        o.l = l;
        var oc = {}, x;
        if (base) for (x in base) oc[x] = true;
        if (tk.oc) for (x in tk.oc) oc[x] = true;
        if (ocultar) oc[ocultar] = true;
        o.oc = oc;
        return o;
      });
    }

    function expandir(lista) {
      var out = [];
      for (var i = 0; i < lista.length; i++) {
        var tk = lista[i];
        if (tk.t !== 'id') { out.push(tk); continue; }
        if (tk.v === '__LINE__') { out.push({ t: 'num', v: tk.l, flot: false, suf: '', base: 10, l: tk.l, raw: String(tk.l) }); continue; }
        if (!Object.prototype.hasOwnProperty.call(macros, tk.v) || (tk.oc && tk.oc[tk.v])) { out.push(tk); continue; }
        var mac = macros[tk.v];
        if (!mac.params) {
          var cuerpo = copiar(mac.cuerpo, tk.l, tk.v, tk.oc);
          Array.prototype.push.apply(out, expandir(pegar(cuerpo)));
          continue;
        }
        var abre = lista[i + 1];
        if (!abre || abre.t !== 'op' || abre.v !== '(') { out.push(tk); continue; }
        // juntar argumentos (comas de primer nivel)
        var args = [[]], prof = 0, j = i + 2, cerrado = false;
        for (; j < lista.length; j++) {
          var a = lista[j];
          if (a.t === 'fin') break;
          if (a.t === 'op' && a.v === '(') prof++;
          else if (a.t === 'op' && a.v === ')') { if (prof === 0) { cerrado = true; break; } prof--; }
          else if (a.t === 'op' && a.v === ',' && prof === 0) { args.push([]); continue; }
          args[args.length - 1].push(a);
        }
        if (!cerrado) fallar(tk.l, 'Falta el ) al usar ' + tk.v + '(…).');
        if (args.length === 1 && !args[0].length && mac.params.length === 0) args = [];
        var variadica = mac.params.length && mac.params[mac.params.length - 1] === '...';
        var fijos = variadica ? mac.params.length - 1 : mac.params.length;
        if (variadica ? args.length < fijos : args.length !== fijos) {
          if (!(fijos === 1 && args.length === 0)) fallar(tk.l, tk.v + '(…) necesita ' + fijos + (fijos === 1 ? ' valor' : ' valores') + ' entre paréntesis y recibió ' + args.length + '.');
          args = [[]];
        }
        var porNombre = {}, crudos = {};
        mac.params.forEach(function (p, k) {
          if (p === '...') {
            var resto = [];
            args.slice(k).forEach(function (ar, q) { if (q) resto.push({ t: 'op', v: ',', l: tk.l, raw: ',' }); Array.prototype.push.apply(resto, ar); });
            crudos.__VA_ARGS__ = resto; porNombre.__VA_ARGS__ = null;
          } else { crudos[p] = args[k] || []; porNombre[p] = null; }
        });
        var res = [], cu = mac.cuerpo;
        for (var q = 0; q < cu.length; q++) {
          var b = cu[q];
          if (b.t === 'op' && b.v === '#' && cu[q + 1] && cu[q + 1].t === 'id' && Object.prototype.hasOwnProperty.call(crudos, cu[q + 1].v)) {
            var texto = crudos[cu[q + 1].v].map(textoDe).join(' ');
            res.push({ t: 'str', v: texto, l: tk.l, raw: JSON.stringify(texto) });
            q++; continue;
          }
          if (b.t === 'id' && Object.prototype.hasOwnProperty.call(crudos, b.v)) {
            var junto = (cu[q - 1] && cu[q - 1].v === '##') || (cu[q + 1] && cu[q + 1].v === '##');
            if (junto) Array.prototype.push.apply(res, copiar(crudos[b.v], tk.l));
            else {
              if (porNombre[b.v] === null) porNombre[b.v] = expandir(crudos[b.v]);
              Array.prototype.push.apply(res, copiar(porNombre[b.v], tk.l));
            }
            continue;
          }
          res.push(b);
        }
        res = copiar(pegar(res), tk.l, tk.v, tk.oc);
        Array.prototype.push.apply(out, expandir(res));
        i = j;
      }
      return out;
    }

    /* a ## b: une el texto de los dos tokens y lo vuelve a leer */
    function pegar(lista) {
      var out = [];
      for (var i = 0; i < lista.length; i++) {
        var tk = lista[i];
        if (tk.t === 'op' && tk.v === '##' && out.length && lista[i + 1]) {
          var izq = out.pop(), der = lista[++i];
          var nuevos = tokenizar(textoDe(izq) + textoDe(der), izq.l, true);
          nuevos.pop();
          nuevos.forEach(function (x) { x.l = izq.l; });
          Array.prototype.push.apply(out, nuevos);
          continue;
        }
        out.push(tk);
      }
      return out;
    }

    /* ------------------------------------------- #if expresión -------------------------------------- */
    function evaluar(texto, l) {
      var lista = tokenizar(texto, l, true);
      lista.pop();
      var sinDefined = [];
      for (var i = 0; i < lista.length; i++) {
        var tk = lista[i];
        if (tk.t === 'id' && tk.v === 'defined') {
          var nom, par = lista[i + 1] && lista[i + 1].v === '(';
          nom = lista[par ? i + 2 : i + 1];
          if (!nom || nom.t !== 'id') fallar(l, 'Después de defined va el nombre de una macro.');
          sinDefined.push({ t: 'num', v: Object.prototype.hasOwnProperty.call(macros, nom.v) ? 1 : 0, flot: false, l: l });
          i += par ? 3 : 1;
          continue;
        }
        sinDefined.push(tk);
      }
      var ex = expandir(sinDefined), p = 0;
      function ver() { return ex[p]; }
      function es(v) { return ex[p] && ex[p].t === 'op' && ex[p].v === v; }
      function prim() {
        var tk = ex[p++];
        if (!tk) fallar(l, 'La condición del #if está incompleta.');
        if (tk.t === 'num') return tk.v;
        if (tk.t === 'chr') return tk.v;
        if (tk.t === 'id') return tk.v === 'true' ? 1 : 0;
        if (tk.t === 'op' && tk.v === '(') { var v = tern(); if (!es(')')) fallar(l, 'Falta ) en la condición del #if.'); p++; return v; }
        if (tk.t === 'op' && tk.v === '!') return prim() ? 0 : 1;
        if (tk.t === 'op' && tk.v === '-') return -prim();
        if (tk.t === 'op' && tk.v === '+') return +prim();
        if (tk.t === 'op' && tk.v === '~') return ~prim();
        fallar(l, 'No entiendo la condición del #if cerca de «' + textoDe(tk) + '».');
      }
      var PREC = { '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '<': 7, '>': 7, '<=': 7, '>=': 7, '<<': 8, '>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10 };
      function bin(min) {
        var a = prim();
        for (;;) {
          var tk = ver();
          if (!tk || tk.t !== 'op' || !PREC[tk.v] || PREC[tk.v] < min) return a;
          p++;
          var b = bin(PREC[tk.v] + 1);
          switch (tk.v) {
            case '||': a = a || b ? 1 : 0; break; case '&&': a = a && b ? 1 : 0; break;
            case '|': a = a | b; break; case '^': a = a ^ b; break; case '&': a = a & b; break;
            case '==': a = a === b ? 1 : 0; break; case '!=': a = a !== b ? 1 : 0; break;
            case '<': a = a < b ? 1 : 0; break; case '>': a = a > b ? 1 : 0; break; case '<=': a = a <= b ? 1 : 0; break; case '>=': a = a >= b ? 1 : 0; break;
            case '<<': a = a << b; break; case '>>': a = a >> b; break;
            case '+': a = a + b; break; case '-': a = a - b; break; case '*': a = a * b; break;
            case '/': if (!b) fallar(l, 'División entre cero en el #if.'); a = Math.trunc(a / b); break;
            case '%': if (!b) fallar(l, 'División entre cero en el #if.'); a = a % b; break;
          }
        }
      }
      function tern() { var c = bin(1); if (es('?')) { p++; var a = tern(); if (!es(':')) fallar(l, 'Falta : en el #if.'); p++; var b = tern(); return c ? a : b; } return c; }
      var v = tern();
      if (p < ex.length) fallar(l, 'Sobra algo en la condición del #if: «' + textoDe(ex[p]) + '».');
      return !!v;
    }

    /* -------------------------------------------- directivas ---------------------------------------- */
    function vaciar() {
      if (!pendiente.length) return;
      Array.prototype.push.apply(salida, expandir(pegar(pendiente)));
      pendiente = [];
    }

    function directiva(tk) {
      if (!tk.v) return;
      var m = /^([A-Za-z_]\w*)\s*([\s\S]*)$/.exec(tk.v);
      if (!m) fallar(tk.l, 'Directiva no válida: #' + tk.v);
      var nom = m[1], resto = m[2], top = pila[pila.length - 1];
      switch (nom) {
        case 'if': case 'ifdef': case 'ifndef': {
          var padre = activo(), v = false;
          if (padre) v = nom === 'if' ? evaluar(resto, tk.l) : ((nom === 'ifdef') === Object.prototype.hasOwnProperty.call(macros, nombreDe(resto, tk.l)));
          pila.push({ activo: padre && v, tomado: v, padre: padre, l: tk.l });
          return;
        }
        case 'elif':
          if (!top) fallar(tk.l, '#elif sin un #if antes.');
          if (top.tomado || !top.padre) top.activo = false;
          else { var v2 = evaluar(resto, tk.l); top.activo = v2; top.tomado = v2; }
          return;
        case 'else':
          if (!top) fallar(tk.l, '#else sin un #if antes.');
          top.activo = top.padre && !top.tomado; top.tomado = true;
          return;
        case 'endif':
          if (!top) fallar(tk.l, '#endif sin un #if antes.');
          pila.pop();
          return;
      }
      if (!activo()) return;
      vaciar();
      switch (nom) {
        case 'define': definirTexto(resto, tk.l); return;
        case 'undef': delete macros[nombreDe(resto, tk.l)]; return;
        case 'include': {
          var mi = /^\s*[<"]\s*([^>"]+?)\s*[>"]/.exec(resto);
          if (!mi) fallar(tk.l, 'Escribe el #include así: #include <Servo.h>');
          includes.push({ nombre: mi[1], l: tk.l, comillas: resto.trim()[0] === '"' });
          // constantes de la librería (DHT22, NEO_GRB, SSD1306_WHITE…)
          var extra = opciones.alIncluir ? opciones.alIncluir(mi[1]) : '';
          if (extra) extra.split('\n').forEach(function (lin) { var md = /^\s*#define\s+(.*)$/.exec(lin); if (md) definirTexto(md[1], tk.l); });
          return;
        }
        case 'error': fallar(tk.l, '#error ' + resto);
        case 'warning': avisos.push({ l: tk.l, msg: '#warning ' + resto }); return;
        case 'pragma': case 'line': case 'ident': return;
        default: fallar(tk.l, 'La directiva #' + nom + ' no existe en C++.');
      }
    }

    // macros predefinidas: núcleo de Arduino (min, max, HIGH…) y las de la placa
    if (opciones.prelude) tokenizar(opciones.prelude, 0).forEach(function (tk) { if (tk.t === 'dir') directiva(tk); });
    Object.keys(opciones.macros || {}).forEach(function (k) { definirTexto(k + ' ' + opciones.macros[k], 0); });
    var mes = MESES[fecha.getMonth()], dia = fecha.getDate();
    definirTexto('__DATE__ "' + mes + ' ' + (dia < 10 ? ' ' : '') + dia + ' ' + fecha.getFullYear() + '"', 0);
    definirTexto('__TIME__ "' + dos(fecha.getHours()) + ':' + dos(fecha.getMinutes()) + ':' + dos(fecha.getSeconds()) + '"', 0);
    definirTexto('__FILE__ "sketch.ino"', 0);

    for (var i = 0; i < tokens.length; i++) {
      var tk = tokens[i];
      if (tk.t === 'dir') { directiva(tk); continue; }
      if (tk.t === 'fin') {
        if (pila.length) fallar(pila[pila.length - 1].l, 'Falta el #endif de este #if.');
        vaciar();
        salida.push(tk);
        break;
      }
      if (activo()) pendiente.push(tk);
    }

    // textos seguidos "a" "b" se unen en uno solo (como en C)
    var final = [];
    salida.forEach(function (tk) {
      var prev = final[final.length - 1];
      if (tk.t === 'str' && prev && prev.t === 'str') { final[final.length - 1] = { t: 'str', v: prev.v + tk.v, l: prev.l, raw: JSON.stringify(prev.v + tk.v) }; return; }
      final.push(tk);
    });
    return { tokens: final, includes: includes, avisos: avisos, macros: macros };
  };
})(window);
