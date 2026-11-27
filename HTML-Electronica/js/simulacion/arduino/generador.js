/* =====================================================================================================
   ARDUINO · GENERADOR (revisa tipos y traduce el árbol a JavaScript ejecutable)
   -----------------------------------------------------------------------------------------------------
   A.compilar(texto, perfil) → { ok, fabrica, avisos, ram } o { ok: false, error: { linea, msg }, avisos }.
   - Respeta la aritmética de C: promociones, enteros que se desbordan (16/32 bits según la placa),
     división entera, unsigned, float de 32 bits, conversiones al asignar y al pasar parámetros.
   - Cada función del sketch se vuelve un generador de JavaScript: así delay() o Serial.parseInt()
     "esperan" sin congelar la página, y los ciclos ceden el paso cada cierto número de vueltas.
   - $L guarda la línea actual para que los errores en ejecución digan dónde ocurrieron.
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, A = LAB.arduino, H = A.h, fallar = A.fallar;

  /* --------- Fase 4 · punteros y referencias: un objeto que lee (g) y escribe (s) la variable original ---------
     Sobre un arreglo (a, i) se puede mover (p + 1, p[i], p++); sobre una variable (getter/setter) o un campo de
     struct (o, c) solo apunta a ese valor. Las referencias (int &x) son el mismo objeto, con el * implícito. */
  function Ptr(a, i, g, s, o, c, k) { this.a = a; this.i = i; this.$g = g; this.$s = s; this.o = o; this.c = c; this.k = k; }
  Object.defineProperty(Ptr.prototype, '$lib', { value: true });   // al copiar un struct, el puntero se copia tal cual
  function fueraP() { throw new A.Detener('El puntero apunta fuera del arreglo (en la placa real leería o dañaría otras variables).'); }
  Ptr.prototype.g = function () { if (this.a) { if (this.i < 0 || this.i >= this.a.length) fueraP(); return this.a[this.i]; } return this.o ? this.o[this.c] : this.$g(); };
  Ptr.prototype.s = function (v) { if (this.a) { if (this.i < 0 || this.i >= this.a.length) fueraP(); return (this.a[this.i] = v); } if (this.o) return (this.o[this.c] = v); return this.$s(v); };
  Ptr.prototype.at = function (k) {
    if (this.a) return new Ptr(this.a, this.i + k);
    if (k === 0) return this;
    throw new A.Detener('Este puntero apunta a una sola variable: solo se puede usar p[0] (o *p).');
  };
  H.ptrA = function (a, i) { return new Ptr(a, i); };
  H.ptrV = function (g, s, k) { return new Ptr(null, 0, g, s, null, null, k); };
  H.ptrC = function (o, c) { return new Ptr(null, 0, null, null, o, c); };
  H.dr = function (p) {
    if (!p) throw new A.Detener('Usaste un puntero nulo (nullptr o sin dirección): en la placa real el programa lee basura o se reinicia. Dale una dirección con & antes de usarlo.');
    return p;
  };
  H.pSum = function (p, k) {
    H.dr(p);
    if (!p.a) { if (k === 0) return p; throw new A.Detener('Solo se puede sumar o restar a un puntero que apunta a un arreglo.'); }
    return new Ptr(p.a, p.i + k);
  };
  H.pDif = function (p, q) { H.dr(p); H.dr(q); if (!p.a || p.a !== q.a) throw new A.Detener('Solo se pueden restar punteros que apuntan al mismo arreglo.'); return p.i - q.i; };
  H.pEq = function (p, q) {
    if (!p || !q) return !p && !q;
    if (p === q) return true;
    if (p.a) return p.a === q.a && p.i === q.i;
    if (p.o) return p.o === q.o && p.c === q.c;
    return p.k != null && p.k === q.k;
  };

  A.compilar = function (fuente, perfil) {
    var avisos = [];
    try {
      var r = compilar(String(fuente == null ? '' : fuente), perfil, avisos);
      return { ok: true, fabrica: r.fabrica, avisos: avisos, ram: r.ram, js: r.js };
    } catch (e) {
      if (e instanceof A.ErrorCodigo) return { ok: false, error: { linea: e.linea, msg: e.msg }, avisos: avisos };
      if (w.console) console.error('[lab] error interno del compilador', e);
      return { ok: false, error: { linea: 0, msg: 'Error interno del simulador al leer tu código (' + (e && e.message) + '). Tu código puede estar bien: avísale al autor del laboratorio con este código.' }, avisos: avisos };
    }
  };

  function compilar(fuente, P, avisos) {
    var tokens = A.tokenizar(fuente);
    // #include: cada librería puede traer constantes (#define) y otras librerías que incluye ella misma
    var incluidas = {};
    function alIncluir(nombre) {
      var lib = A.librerias[nombre], txt = '';
      if (!lib || incluidas[nombre]) return '';
      incluidas[nombre] = true;
      (lib.incluye || []).forEach(function (n) { txt += alIncluir(n) + '\n'; });
      return txt + (typeof lib.macros === 'function' ? lib.macros(P) : (lib.macros || ''));
    }
    var pre = A.preprocesar(tokens, { prelude: A.prelude(P), macros: A.macrosPlaca(P), alIncluir: alIncluir });
    pre.avisos.forEach(function (a) { avisos.push({ linea: a.l, msg: a.msg, nivel: 'advertencia' }); });
    var libs = { clases: {}, objetos: {}, h: {} }, previo = [];
    function registrar(nombre, inc) {
      var lib = A.librerias[nombre];
      if (libs.h[nombre]) return;
      libs.h[nombre] = true;
      (lib.incluye || []).forEach(function (n) { registrar(n, inc); });
      (lib.clases || []).forEach(function (c) { libs.clases[c] = nombre; });
      (lib.objetos || []).forEach(function (o) { libs.objetos[o] = nombre; });
      // tipos propios de la librería (struct como sensors_event_t), escritos en C
      if (lib.codigo) { var tk = A.tokenizar(lib.codigo, 0, true); tk.pop(); tk.forEach(function (t) { t.l = inc.l; t.lib = nombre; }); previo = previo.concat(tk); }
      if (lib.aviso) avisos.push({ linea: inc.l, msg: lib.aviso, nivel: 'sugerencia' });
    }
    pre.includes.forEach(function (inc) {
      var lib = A.librerias[inc.nombre];
      if (!lib) {
        if (inc.comillas && !/^[A-Za-z_]\w*\.h$/.test(inc.nombre)) fallar(inc.l, 'El simulador usa un solo archivo: no se pueden incluir archivos propios como "' + inc.nombre + '". Copia su contenido dentro de este código.');
        fallar(inc.l, A.motivoLibreria(inc.nombre, P));
      }
      if (lib.placa && !lib.placa(P)) fallar(inc.l, lib.sinPlaca || ('La librería <' + inc.nombre + '> no funciona en ' + P.nombre + '.'));
      registrar(inc.nombre, inc);
    });
    var conocidas = {};
    Object.keys(A.api.clases).forEach(function (c) { conocidas[c] = true; });
    var ast = A.analizar(previo.length ? previo.concat(pre.tokens) : pre.tokens, conocidas);
    return generar(P, ast, libs, avisos);
  }

  /* ====================================================================================================
     GENERADOR
     ==================================================================================================== */
  function generar(P, ast, libs, avisos) {
    var INT = P.intBits;
    function E(b, u, ch) { return { k: 'int', b: b, u: !!u, ch: !!ch }; }
    var tBool = { k: 'bool' }, tChar = E(8, false, true), tS8 = E(8, false), tU8 = E(8, true), tS16 = E(16, false), tU16 = E(16, true),
      tS32 = E(32, false), tU32 = E(32, true), tS64 = E(64, false), tU64 = E(64, true),
      tInt = INT === 16 ? tS16 : tS32, tUint = INT === 16 ? tU16 : tU32,
      tFloat = { k: 'flot', b: 32 }, tDouble = { k: 'flot', b: P.dbl }, tString = { k: 'String' }, tCstr = { k: 'cstr' }, tVoid = { k: 'void' };
    var SPEC = { 'int': tInt, 'uint': tUint, 'long': tS32, 'ulong': tU32, 'u8': tU8, 's8': tS8, 'u16': tU16, 's16': tS16, 'float': tFloat, 'double': tDouble,
      'bool': tBool, 'char': tChar, 'String': tString, 'cstr': tCstr, 'void': tVoid, 'i64': tS64 };
    function tArr(de, n) { return { k: 'arr', de: de, n: n }; }
    function tObj(c) { return { k: 'obj', clase: c }; }
    function tPtr(de) { return { k: 'ptr', de: de }; }
    var DMAX = P.avr ? (P.ram <= 2560 ? 120 : 400) : 1500;

    /* ------------------------------------------------ estado -------------------------------------- */
    var globales = {}, funcs = {}, enums = {}, cteEnum = {}, typedefs = {}, estructuras = {};
    var lineasGlobales = [], estaticas = [], objetosUsados = {}, literales = {}, fabricas = [];
    var ram = P.avr ? 9 : 0, mayorGlobal = { l: 0, b: 0 };
    var ctx = null, scopes = [], contador = 0, avisados = {};
    function nuevoNombre(pref, n) { contador++; return pref + n + '_' + contador; }
    function avisar(l, msg, nivel) { var k = l + msg; if (avisados[k]) return; avisados[k] = true; avisos.push({ linea: l, msg: msg, nivel: nivel || 'advertencia' }); }
    function temp() { ctx.temps++; var n = '$t' + ctx.temps; ctx.vars.push(n); return n; }

    /* ------------------------------------------------ tipos --------------------------------------- */
    function esNum(t) { return t.k === 'int' || t.k === 'bool' || t.k === 'flot'; }
    function esEnt(t) { return t.k === 'int' || t.k === 'bool'; }
    function esTexto(t) { return t.k === 'String' || t.k === 'cstr'; }
    function esCharArr(t) { return t.k === 'arr' && t.de.k === 'int' && t.de.b === 8; }
    function textual(t) { return esTexto(t) || esCharArr(t); }
    function promover(t) {
      if (t.k === 'bool') return tInt;
      if (t.k === 'int' && (t.b < INT || t.ch || t.en)) return t.b <= INT ? tInt : (t.u ? E(t.b, true) : E(t.b, false));
      return t;
    }
    function comun(a, b) {
      if (a.k === 'flot' || b.k === 'flot') return (a.k === 'flot' && a.b === 64) || (b.k === 'flot' && b.b === 64) ? { k: 'flot', b: 64 } : tFloat;
      a = promover(a); b = promover(b);
      if (a.b === b.b && a.u === b.u) return E(a.b, a.u);
      if (a.u === b.u) return a.b > b.b ? E(a.b, a.u) : E(b.b, b.u);
      var uns = a.u ? a : b, sig = a.u ? b : a;
      if (uns.b >= sig.b) return E(uns.b, true);
      return E(sig.b, false);
    }
    function cabe(a, b) {
      if (b.k === 'bool') return a.k === 'bool';
      if (a.k === 'bool') return true;
      if (a.u === b.u) return a.b <= b.b;
      if (a.u && !b.u) return a.b < b.b;
      return false;
    }
    function envoltura(t) {
      if (t.k === 'bool') return '$b';
      if (t.b === 8) return t.u ? '$u8' : '$s8';
      if (t.b === 16) return t.u ? '$u16' : '$s16';
      if (t.b === 32) return t.u ? '$u32' : '$s32';
      return t.u ? '$u64' : '$i64';
    }
    function aplicarCte(v, t) {
      if (t.k === 'bool') return v ? 1 : 0;
      if (t.k === 'flot') return t.b === 32 ? Math.fround(v) : v;
      return H[envoltura(t).slice(1)](v);
    }
    function maxDe(t) { return t.u ? Math.pow(2, t.b) - 1 : Math.pow(2, t.b - 1) - 1; }
    function tam(t) {
      switch (t.k) {
        case 'bool': return 1;
        case 'int': return t.b / 8;
        case 'flot': return t.b / 8;
        case 'String': return P.avr ? 6 : 12;
        case 'cstr': return INT / 8;
        case 'arr': return t.n == null ? INT / 8 : t.n * tam(t.de);
        case 'obj': return (A.api.clases[t.clase] && A.api.clases[t.clase].tam) || 4;
        case 'struct': return estructuras[t.nombre].campos.reduce(function (s, c) { return s + tam(c.t); }, 0);
        case 'ptr': return INT / 8;
        default: return 1;
      }
    }
    function nombreTipo(t) {
      switch (t.k) {
        case 'bool': return 'bool';
        case 'flot': return t.b === 32 ? 'float' : 'double';
        case 'String': return 'String';
        case 'cstr': return 'texto (char*)';
        case 'void': return 'void (nada)';
        case 'arr': return 'arreglo de ' + nombreTipo(t.de);
        case 'obj': return t.clase;
        case 'struct': return t.nombre[0] === '$' ? 'struct' : t.nombre;
        case 'ptr': return nombreTipo(t.de) + '*';
        case 'int':
          if (t.en) return t.en;
          if (t.ch) return 'char';
          if (t.b === 8) return t.u ? 'byte' : 'int8_t';
          if (t.b === 16) return INT === 16 ? (t.u ? 'unsigned int' : 'int') : (t.u ? 'uint16_t' : 'short');
          if (t.b === 32) return INT === 16 ? (t.u ? 'unsigned long' : 'long') : (t.u ? 'unsigned int' : 'int');
          return t.u ? 'unsigned long long' : 'long long';
      }
      return t.k;
    }
    function lit(v) {
      if (typeof v !== 'number') return JSON.stringify(v);
      if (isNaN(v)) return 'NaN';
      if (!isFinite(v)) return v > 0 ? 'Infinity' : '(-Infinity)';
      return v < 0 || Object.is(v, -0) ? '(' + v + ')' : String(v);
    }
    function tipoLiteral(n) {
      if (n.flot) return n.suf.indexOf('f') >= 0 ? tFloat : tDouble;
      var u = n.suf.indexOf('u') >= 0, L = (n.suf.match(/l/g) || []).length, dec = n.base === 10, cands;
      if (L === 0) cands = u ? [tUint, tU32, tU64] : (dec ? [tInt, tS32, tS64] : [tInt, tUint, tS32, tU32, tS64, tU64]);
      else if (L === 1) cands = u ? [tU32, tU64] : (dec ? [tS32, tS64] : [tS32, tU32, tS64, tU64]);
      else cands = u ? [tU64] : [tS64, tU64];
      for (var i = 0; i < cands.length; i++) if (n.v <= maxDe(cands[i])) return cands[i];
      return tU64;
    }

    /** Una clase de librería solo existe si se incluyó su archivo .h */
    function pedirClase(b, l) {
      if (libs.clases[b] || !A.api.clases[b].h) return;
      fallar(l, 'Para usar ' + b + ' agrega al inicio del programa: #include <' + A.api.clases[b].h + '>');
    }
    /** Tipo de una firma de la API: 'int', 'obj:DateTime'… */
    function tipoSpec(s) { return s && s.slice(0, 4) === 'obj:' ? tObj(s.slice(4)) : SPEC[s]; }

    /** Tipo declarado (base + punteros) → tipo del simulador. */
    function resolverTipo(ts, l, punteros) {
      var b = ts.base, t;
      if (Object.prototype.hasOwnProperty.call(typedefs, b)) t = typedefs[b];
      else switch (b) {
        case 'void': t = tVoid; break;
        case 'bool': case 'boolean': t = tBool; break;
        case 'char': t = ts.signo === 'unsigned' ? tU8 : (ts.signo === 'signed' ? tS8 : tChar); break;
        case 'byte': case 'uint8_t': t = tU8; break;
        case 'int8_t': t = tS8; break;
        case 'int16_t': t = tS16; break;
        case 'uint16_t': case 'word': t = tU16; break;
        case 'int32_t': t = tS32; break;
        case 'uint32_t': t = tU32; break;
        case 'int64_t': t = tS64; break;
        case 'uint64_t': t = tU64; break;
        case 'size_t': t = tUint; break;
        case 'float': t = tFloat; break;
        case 'double': t = tDouble; break;
        case 'String': t = tString; break;
        case 'auto': t = { k: 'auto' }; break;
        case 'int':
          if (ts.corto) t = ts.signo === 'unsigned' ? tU16 : tS16;
          else if (ts.largo >= 2) t = ts.signo === 'unsigned' ? tU64 : tS64;
          else if (ts.largo === 1) t = ts.signo === 'unsigned' ? tU32 : tS32;
          else t = ts.signo === 'unsigned' ? tUint : tInt;
          break;
        default:
          if (estructuras[b]) {
            if (!estructuras[b].campos.length && estructuras[b].anunciado) fallar(l, 'El struct «' + b + '» solo se anunció: escribe sus campos antes de usarlo.');
            t = estructuras[b].tipo;
          } else if (enums[b]) t = enums[b].tipo;
          else if (A.api.clases[b]) {
            pedirClase(b, l);
            t = tObj(b);
          } else fallar(l, 'El tipo «' + b + '» no existe.');
      }
      var np = (punteros || 0) + (ts.punteros || 0);
      if (np) {
        if (t.k === 'int' && t.b === 8 && np === 1) return tCstr;   // char* y byte*: texto de C (como un arreglo de char)
        if (t.k === 'cstr' && np === 1) fallar(l, 'Los arreglos de punteros (char**) no están disponibles. Para una lista de textos usa const char* nombres[] = {"a", "b"};');
        if (np > 1) fallar(l, 'Los punteros a punteros (**) no están disponibles en el simulador.');
        if (t.k === 'void') fallar(l, 'Los punteros void* no están disponibles: usa un puntero con tipo, como int*.');
        if (t.k === 'obj') fallar(l, 'Los punteros a objetos de librería no están disponibles: usa el objeto directamente o pásalo por referencia (' + t.clase + ' &nombre).');
        if (t.k === 'String') fallar(l, 'Los punteros a String no están disponibles: pasa el String por referencia (String &texto).');
        return tPtr(t);
      }
      return t;
    }

    /* ---------------------------------------------- símbolos --------------------------------------- */
    function buscar(n) {
      for (var i = scopes.length - 1; i >= 0; i--) if (Object.prototype.hasOwnProperty.call(scopes[i], n)) return scopes[i][n];
      return Object.prototype.hasOwnProperty.call(globales, n) ? globales[n] : null;
    }
    function declarar(n, sym, l) {
      var sc = scopes.length ? scopes[scopes.length - 1] : globales;
      if (Object.prototype.hasOwnProperty.call(sc, n)) fallar(l, '«' + n + '» ya está declarada' + (sc[n].l ? ' en la línea ' + sc[n].l : '') + '. Usa otro nombre o quita una de las dos declaraciones.');
      if (!scopes.length && funcs[n]) fallar(l, '«' + n + '» ya es el nombre de una función.');
      sc[n] = sym;
      return sym;
    }

    var NOMBRES_API = Object.keys(A.api.f).concat(['Serial', 'String', 'setup', 'loop', 'HIGH', 'LOW', 'INPUT', 'OUTPUT', 'INPUT_PULLUP', 'LED_BUILTIN']);
    function distancia(a, b) {
      a = a.toLowerCase(); b = b.toLowerCase();
      var d = [], i, j;
      for (i = 0; i <= a.length; i++) { d[i] = [i]; }
      for (j = 1; j <= b.length; j++) d[0][j] = j;
      for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      return d[a.length][b.length];
    }
    function sugerencia(n, extra) {
      var cand = NOMBRES_API.concat(Object.keys(globales), Object.keys(funcs), Object.keys(cteEnum), extra || []);
      scopes.forEach(function (s) { cand = cand.concat(Object.keys(s)); });
      var mejor = null, dm = 99;
      cand.forEach(function (c) {
        if (c === n || c[0] === '$') return;
        var dd = c.toLowerCase() === n.toLowerCase() ? 0 : distancia(c, n);
        if (dd < dm) { dm = dd; mejor = c; }
      });
      if (mejor && (dm === 0 || (dm <= 2 && n.length > 3) || (dm === 1 && n.length > 1))) return ' ¿Quisiste decir «' + mejor + '»?' + (dm === 0 ? ' (C++ distingue mayúsculas y minúsculas).' : '');
      return '';
    }

    /* ------------------------------------------ valores y conversiones ----------------------------- */
    function val(r) {
      if (r.t.k === 'void') fallar(r.l || 0, 'Esto no devuelve ningún valor (es void) y no se puede usar como número o texto.');
      return r.cond ? '(' + r.c + '?1:0)' : r.c;
    }
    function cond(r, l) {
      if (r.cond) return r.c;
      if (r.t.k === 'void') fallar(l, 'Esto no devuelve ningún valor (es void): no se puede usar como condición.');
      if (r.t.k === 'obj' || r.t.k === 'String' || r.t.k === 'arr') return 'true';
      if (r.t.k === 'ptr') return '(!!' + r.c + ')';
      if (r.t.k === 'cstr') return '((' + r.c + ')!==0)';
      return '((' + r.c + ')!==0)';
    }
    function etiqueta(t, l) {
      if (t.k === 'bool') return '"b"';
      if (t.k === 'int') return t.ch ? '"c"' : (t.u ? '"u"' : '"i"');
      if (t.k === 'flot') return '"f"';
      if (t.k === 'String' || t.k === 'cstr') return '"s"';
      if (esCharArr(t)) return '"a"';
      if (t.k === 'arr') fallar(l, 'No se puede imprimir un arreglo completo. Imprime sus elementos uno por uno con un for.');
      if (t.k === 'struct') fallar(l, 'No se puede imprimir un struct completo. Imprime sus campos uno por uno (por ejemplo p.x y p.y).');
      if (t.k === 'void') fallar(l, 'Esto no devuelve ningún valor (es void): no hay nada que imprimir.');
      fallar(l, 'Un ' + nombreTipo(t) + ' no se puede imprimir.');
    }
    function aTexto(r, l) {
      if (r.t.k === 'String') return r.c;
      if (textual(r.t)) return '$txt(' + r.c + ')';
      if (esNum(r.t)) return '$aT(' + val(r) + ',' + etiqueta(r.t, l) + ')';
      fallar(l, 'Un ' + nombreTipo(r.t) + ' no se puede convertir en texto.');
    }
    function noConvertir(de, a, l, que) {
      var q = que ? ' (' + que + ')' : '';
      if (esNum(a) && esTexto(de)) fallar(l, 'No se puede usar un texto donde se espera un número' + q + '. Para convertirlo usa atoi(texto), atof(texto) o, con un String, texto.toInt() / texto.toFloat().');
      if (esTexto(a) && de.k === 'arr' && !esCharArr(de)) fallar(l, 'Un arreglo de números no es un texto' + q + '.');
      fallar(l, 'Aquí se espera un ' + nombreTipo(a) + ' y le diste un ' + nombreTipo(de) + q + '.');
    }
    function conv(r, a, l, que) {
      var de = r.t;
      if (a.k === 'auto' || a.k === 'void') return val(r);
      if (a.k === 'int' || a.k === 'bool') {
        if (!esNum(de)) noConvertir(de, a, l, que);
        if (typeof r.cte === 'number') return lit(aplicarCte(r.cte, a));
        if (a.k === 'bool') return de.k === 'bool' && !r.cond ? r.c : (r.cond ? '(' + r.c + '?1:0)' : '$b(' + r.c + ')');
        if (de.k === 'bool' || (de.k === 'int' && cabe(de, a))) return val(r);
        return envoltura(a) + '(' + val(r) + ')';
      }
      if (a.k === 'flot') {
        if (!esNum(de)) noConvertir(de, a, l, que);
        if (r.divEntera && l) avisar(l, 'Aquí hay una división entera: ' + r.divEntera + ' da un resultado sin decimales aunque lo guardes en un ' + nombreTipo(a) + '. Escribe uno de los números con punto (por ejemplo 5.0) o usa (float).', 'sugerencia');
        if (typeof r.cte === 'number') return lit(a.b === 32 ? Math.fround(r.cte) : r.cte);
        if (a.b === 32 && !(de.k === 'flot' && de.b === 32) && !(de.k !== 'flot' && de.b <= 16)) return '$f32(' + val(r) + ')';
        return val(r);
      }
      if (a.k === 'String') {
        if (de.k === 'String') return r.c;
        if (textual(de)) return '$txt(' + r.c + ')';
        if (esNum(de)) return aTexto(r, l);
        noConvertir(de, a, l, que);
      }
      if (a.k === 'cstr') {
        if (de.k === 'cstr' || esCharArr(de)) return r.c;
        if (r.nulo) return '0';
        if (de.k === 'String') fallar(l, 'Aquí se espera un texto de C (char*). Para pasar un String escribe nombre.c_str().');
        noConvertir(de, a, l, que);
      }
      if (a.k === 'arr') {
        if (de.k === 'arr' && mismoArr(de, a)) return r.c;
        noConvertir(de, a, l, que);
      }
      if (a.k === 'obj') {
        if (de.k === 'obj' && de.clase === a.clase) return r.c;
        noConvertir(de, a, l, que);
      }
      if (a.k === 'struct') {
        if (de.k === 'struct' && de.nombre === a.nombre) return '$h.copiar(' + r.c + ')';   // los struct se copian (por valor)
        noConvertir(de, a, l, que);
      }
      if (a.k === 'ptr') {
        if (de.k === 'ptr' && mismoTipo(de.de, a.de)) return r.c;
        if (r.nulo || r.cte === 0) return '0';
        if (de.k === 'arr' && mismoTipo(de.de, a.de)) return '$h.ptrA(' + r.c + ',0)';   // el nombre de un arreglo es la dirección de su primer elemento
        if (esNum(de)) fallar(l, 'A un puntero no se le asigna un número: dale una dirección con & (por ejemplo p = &x;) o nullptr' + (que ? ' (' + que + ')' : '') + '.');
        noConvertir(de, a, l, que);
      }
      return val(r);
    }
    function mismoTipo(a, b) {
      if (a.k !== b.k) return false;
      if (a.k === 'int') return a.b === b.b && a.u === b.u;
      if (a.k === 'flot') return a.b === b.b;
      if (a.k === 'arr') return mismoArr(a, b);
      if (a.k === 'obj') return a.clase === b.clase;
      if (a.k === 'struct') return a.nombre === b.nombre;
      if (a.k === 'ptr') return mismoTipo(a.de, b.de);
      return true;
    }
    function mismoArr(a, b) { return (a.n == null || b.n == null || a.n === b.n) && mismoTipo(a.de, b.de); }
    function constDe(e, msg) {
      var r = ex(e);
      if (typeof r.cte !== 'number') fallar(e.l, msg || 'Aquí se necesita un valor fijo (un número, un carácter o una constante).');
      return r.cte;
    }
    function lectura(r) { return { c: r.c, t: r.t, cte: r.cte, cond: r.cond }; }

    /* ----------------------------------------------- lvalues --------------------------------------- */
    function preparar(lv) {
      if (lv.k === 'var') return { pre: [], leer: lv.js, escribir: function (v) { return lv.js + '=' + v; } };
      if (lv.k === 'idx') {
        var tb = temp(), ti = temp();
        return { pre: [tb + '=' + lv.base, ti + '=' + lv.idx], leer: '$get(' + tb + ',' + ti + ')', escribir: function (v) { return '$set(' + tb + ',' + ti + ',' + v + ')'; } };
      }
      if (lv.k === 'mem') {   // campo de un struct
        var tm = temp();
        return { pre: [tm + '=' + lv.base], leer: tm + '.' + lv.campo, escribir: function (v) { return tm + '.' + lv.campo + '=' + v; } };
      }
      if (lv.k === 'ref') {   // referencia o *puntero: el objeto Ptr lee y escribe el original
        var tr = temp();
        return { pre: [tr + '=' + lv.js], leer: tr + '.g()', escribir: function (v) { return tr + '.s(' + v + ')'; } };
      }
      if (lv.k === 'ee') {    // EEPROM[i]
        var te = temp();
        return { pre: [te + '=' + lv.idx], leer: lv.base + '.read(' + te + ')', escribir: function (v) { return lv.base + '.write(' + te + ',' + v + ')'; } };
      }
      var p = preparar(lv.base), tj = temp();
      return { pre: p.pre.concat([tj + '=' + lv.idx]), leer: '$S.charAt(' + p.leer + ',' + tj + ')', escribir: function (v) { return p.escribir('$S.setCharAt(' + p.leer + ',' + tj + ',' + v + ')'); } };
    }
    function escribible(r, l, que) {
      if (!r.lv) fallar(l, que + ' necesita una variable (algo donde guardar el valor).');
      if (r.ro) fallar(l, '«' + r.ro + '» es una constante (const): no se puede cambiar.');
    }

    /* ============================================== EXPRESIONES ===================================== */
    function ex(e) {
      var r = ex2(e);
      r.l = e.l;
      return r;
    }
    function ex2(e) {
      switch (e.k) {
        case 'num': {
          var t = tipoLiteral(e), v = t.k === 'flot' && t.b === 32 ? Math.fround(e.v) : e.v;
          return { c: lit(v), t: t, cte: v, nulo: e.nulo };
        }
        case 'chr': { var cv = H.s8(e.v); return { c: lit(cv), t: tChar, cte: cv }; }
        case 'bool': return { c: String(e.v), t: tBool, cte: e.v };
        case 'str':
          if (P.avr && !ctx.flash && !literales[e.v]) { literales[e.v] = true; ram += e.v.length + 1; }
          return { c: JSON.stringify(e.v), t: tCstr, texto: e.v };
        case 'id': return identificador(e);
        case 'ambito': {
          var en = enums[e.a];
          if (en && Object.prototype.hasOwnProperty.call(en.valores, e.n)) return { c: lit(en.valores[e.n]), t: en.tipo, cte: en.valores[e.n] };
          if (en) fallar(e.l, 'El enum ' + e.a + ' no tiene el valor ' + e.n + '.');
          if (estructuras[e.a] && Object.prototype.hasOwnProperty.call(cteEnum, e.n)) return { c: lit(cteEnum[e.n].v), t: cteEnum[e.n].t, cte: cteEnum[e.n].v };   // Semaforo::VERDE
          var clA = A.api.clases[e.a];   // constantes de una clase de librería: AccelStepper::DRIVER
          if (clA && clA.constantes && Object.prototype.hasOwnProperty.call(clA.constantes, e.n)) { pedirClase(e.a, e.l); return { c: lit(clA.constantes[e.n]), t: tInt, cte: clA.constantes[e.n] }; }
          if (clA) fallar(e.l, e.a + ' no tiene la constante ' + e.n + '.' + sugerencia(e.n, Object.keys(clA.constantes || {})));
          fallar(e.l, '«' + e.a + '::' + e.n + '» no existe. Las clases y namespaces (::) no están disponibles; :: solo sirve con enum class.');
        }
        case 'bin': return binaria(e.op, ex(e.a), ex(e.b), e.l);
        case 'un': return unaria(e);
        case 'pre': return incDec(e, false);
        case 'post': return incDec(e, true);
        case 'asig': return asignacion(e);
        case 'tern': return ternario(e);
        case 'llamada': return llamada(e);
        case 'indice': return indice(e);
        case 'miembro': return miembro(e);
        case 'cast': return cast(e);
        case 'sizeof': return tamano(e);
        case 'coma': { var a = ex(e.a), b = ex(e.b); return { c: '(' + (a.t.k === 'void' ? a.c : val(a)) + ',' + (b.t.k === 'void' ? b.c : val(b)) + ')', t: b.t }; }
        case 'lista': fallar(e.l, 'Una lista entre llaves { } solo puede ir al declarar un arreglo: int datos[3] = {1, 2, 3};');
        case 'dir': return direccion(e);
        case 'deref': {
          if (e.a.k === 'dir') return ex(e.a.a);
          var rd = ex(e.a);
          if (rd.t.k === 'ptr') { var pj = '$h.dr(' + rd.c + ')'; return { c: pj + '.g()', t: rd.t.de, lv: { k: 'ref', js: pj } }; }
          if (rd.t.k === 'arr') return { c: '$get(' + rd.c + ',0)', t: rd.t.de, lv: { k: 'idx', base: rd.c, idx: '0' }, ro: rd.ro };
          if (rd.t.k === 'cstr') return { c: '$S.charAt($txt(' + rd.c + '),0)', t: tChar };
          fallar(e.l, 'El * (lo que hay en la dirección) solo funciona con punteros: declara la variable como puntero (int *p = &x;).');
        }
      }
      fallar(e.l, 'No entiendo esta expresión.');
    }

    /** Dirección de una variable (&x): un objeto Ptr que la lee y la escribe. */
    function refDe(r, l) {
      var lv = r.lv;
      if (!lv) fallar(l, 'El & (dirección de) necesita una variable.');
      if (lv.k === 'ref') return lv.js;
      if (lv.k === 'var') return '$h.ptrV(function(){return ' + lv.js + ';},function($v){return ' + lv.js + '=$v;},"' + lv.js + '")';
      if (lv.k === 'idx') return '$h.ptrA(' + lv.base + ',' + lv.idx + ')';
      if (lv.k === 'mem') return '$h.ptrC(' + lv.base + ',"' + lv.campo + '")';
      fallar(l, 'De este valor no se puede tomar la dirección (&).');
    }
    function direccion(e) {
      if (e.a.k === 'id' && funcs[e.a.n] && !buscar(e.a.n)) fallar(e.l, 'Los punteros a funciones no están disponibles en el simulador.');
      var r = ex(e.a);
      if (r.t.k === 'obj') fallar(e.l, 'El & con un objeto de librería solo se usa al pasarlo a otra librería (por ejemplo &Wire o &oneWire).');
      if (r.t.k === 'arr') return { c: '$h.ptrA(' + r.c + ',0)', t: tPtr(r.t.de) };
      if (r.t.k === 'String') fallar(e.l, 'Los punteros a String no están disponibles: pasa el String por referencia (String &texto).');
      if (r.ro) fallar(e.l, '«' + r.ro + '» es constante: no se puede tomar su dirección para cambiarla.');
      return { c: refDe(r, e.l), t: tPtr(r.t) };
    }
    function buscarLocal(n) {
      for (var i = scopes.length - 1; i >= 0; i--) if (Object.prototype.hasOwnProperty.call(scopes[i], n)) return scopes[i][n];
      return null;
    }
    /** this dentro de un método: el objeto con el que se llamó. */
    function esteObjeto(l) {
      if (!ctx.clase) fallar(l, 'this solo existe dentro de los métodos de una clase.');
      return { c: '$this', t: ctx.clase.tipo };
    }

    function identificador(e) {
      var n = e.n, s = buscarLocal(n);
      if (n === 'this') fallar(e.l, ctx.clase ? 'this es la dirección del objeto: úsalo con flecha, por ejemplo this->pin.' : 'this solo existe dentro de los métodos de una clase.');
      // dentro de un método, los campos de su clase se usan sin this->
      if (!s && ctx.clase && ctx.clase.porNombre[n]) { var cm = ctx.clase.porNombre[n]; return { c: '$this.' + cm.js, t: cm.t, lv: { k: 'mem', base: '$this', campo: cm.js } }; }
      if (!s) s = buscar(n);
      if (s && s.ref) return { c: s.js + '.g()', t: s.t, lv: { k: 'ref', js: s.js }, ro: s.cte ? n : null };
      if (s) {
        var r = { c: s.js, t: s.t, lv: { k: 'var', js: s.js }, ro: s.cte ? n : null };
        if (typeof s.valor === 'number') r.cte = s.valor;
        return r;
      }
      if (Object.prototype.hasOwnProperty.call(cteEnum, n)) return { c: lit(cteEnum[n].v), t: cteEnum[n].t, cte: cteEnum[n].v };
      if (/^B[01]{1,8}$/.test(n)) { var bv = parseInt(n.slice(1), 2); return { c: lit(bv), t: tInt, cte: bv }; }
      if (A.api.objetos[n]) {
        var ob = A.api.objetos[n];
        if (ob.requiere && !libs.objetos[n]) fallar(e.l, 'Para usar ' + n + ' agrega al inicio: #include <' + ob.requiere + '>');
        if (ob.placa && !ob.placa(P)) fallar(e.l, P.nombre + ' ' + ob.sinPlaca);
        if (n === 'Serial' && !P.serie) fallar(e.l, P.nombre + ' no tiene puerto serie: Serial no existe en esta placa. Para ver valores usa un LED o una pantalla.');
        if (n === 'Serial' && P.avr && !objetosUsados.Serial) ram += A.api.clases.HardwareSerial.tam;
        objetosUsados[n] = true;
        return { c: 'o_' + n, t: tObj(ob.clase) };
      }
      if (funcs[n] || A.api.f[n]) fallar(e.l, '«' + n + '» es una función: para usarla escribe ' + n + '(…) con paréntesis.');
      if (A.REGISTROS.test(n)) fallar(e.l, 'Los registros del microcontrolador (' + n + ') no están disponibles en el simulador: usa pinMode, digitalWrite, digitalRead y analogRead.');
      if (A.noDisponible[n]) fallar(e.l, A.noDisponible[n]);
      if (/^A\d+$/.test(n)) fallar(e.l, P.nombre + ' no tiene el pin ' + n + '.');
      if (n === 'LED_BUILTIN') fallar(e.l, P.nombre + ' no tiene un LED integrado (LED_BUILTIN).');
      if (n === 'INPUT_PULLDOWN') fallar(e.l, 'Las placas AVR no tienen resistencia pull-down interna: usa INPUT con una resistencia de 10 kΩ a GND, o INPUT_PULLUP.');
      fallar(e.l, '«' + n + '» no está declarado.' + sugerencia(n));
    }

    /** Campo de un struct: p.x, puntos[i].y, a.b.c */
    /** Objeto a la izquierda de . o -> (p->x es (*p).x; this->x es el objeto del método). */
    function baseMiembro(a0, flecha, n, l) {
      if (a0.k === 'id' && a0.n === 'this') {
        if (!flecha) fallar(l, 'this es la dirección del objeto: escribe this->' + n + ' (con flecha).');
        return esteObjeto(l);
      }
      var a = ex(a0);
      if (!flecha) return a;
      if (a.t.k !== 'ptr') fallar(l, 'La flecha -> se usa con punteros. Con un objeto o un struct usa el punto: .' + n);
      return { c: '$h.dr(' + a.c + ').g()', t: a.t.de };
    }
    function revisarAcceso(st, x, n, l) {
      if (x && x.privado && ctx.clase !== st) fallar(l, '«' + n + '» es privado (private) en ' + st.nombre + ': solo los métodos de la clase lo pueden usar. Usa un método público o pásalo a public:.');
    }

    function miembro(e) {
      var a = baseMiembro(e.a, e.flecha, e.n, e.l);
      if (a.t.k === 'struct') {
        var st = estructuras[a.t.nombre], c = st.porNombre[e.n];
        if (!c) {
          if (st.metodos && st.metodos[e.n]) fallar(e.l, e.n + ' es un método: escríbelo con paréntesis, ' + e.n + '(…).');
          fallar(e.l, nombreTipo(a.t) + ' no tiene el campo «' + e.n + '».' + sugerencia(e.n, Object.keys(st.porNombre)));
        }
        revisarAcceso(st, c, e.n, e.l);
        return { c: a.c + '.' + c.js, t: c.t, lv: { k: 'mem', base: a.c, campo: c.js }, ro: a.ro };
      }
      if (e.n === 'length' && (a.t.k === 'String')) fallar(e.l, 'length es una función: escribe ' + e.n + '() con paréntesis.');
      if (a.t.k === 'obj' || a.t.k === 'String') fallar(e.l, 'Para usar ' + e.n + ' escríbelo con paréntesis: .' + e.n + '(…).');
      fallar(e.l, 'Un ' + nombreTipo(a.t) + ' no tiene campos (.' + e.n + '). Los campos son de los struct.');
    }

    /* ---------------------------------------------- operadores ------------------------------------- */
    var COMP ={ '==': '===', '!=': '!==', '<': '<', '>': '>', '<=': '<=', '>=': '>=' };
    function plegar(op, a, b, t) {
      if (t.k === 'flot') {
        var f;
        switch (op) { case '+': f = a + b; break; case '-': f = a - b; break; case '*': f = a * b; break; case '/': f = a / b; break; default: return undefined; }
        return t.b === 32 ? Math.fround(f) : f;
      }
      var v;
      switch (op) {
        case '+': v = a + b; break; case '-': v = a - b; break;
        case '*': v = t.b === 32 ? Math.imul(a, b) : a * b; break;
        case '/': if (b === 0) return undefined; v = Math.trunc(a / b); break;
        case '%': if (b === 0) return undefined; v = a % b; break;
        case '&': v = a & b; break; case '|': v = a | b; break; case '^': v = a ^ b; break;
        default: return undefined;
      }
      return aplicarCte(v, t);
    }

    function binaria(op, a, b, l) {
      var ta = a.t, tb = b.t;
      if (op === '&&' || op === '||') {
        var rl = { c: '(' + cond(a, l) + op + cond(b, l) + ')', t: tBool, cond: true };
        if (typeof a.cte === 'number' && typeof b.cte === 'number') rl.cte = op === '&&' ? (a.cte && b.cte ? 1 : 0) : (a.cte || b.cte ? 1 : 0);
        return rl;
      }
      if (ta.k === 'void' || tb.k === 'void') fallar(l, 'Una de las partes no devuelve ningún valor (es void).');
      // texto + algo
      if (op === '+' && (ta.k === 'String' || tb.k === 'String')) return { c: '(' + aTexto(a, l) + '+' + aTexto(b, l) + ')', t: tString };
      if (COMP[op] && (textual(ta) || textual(tb))) {
        var izq = textual(ta) ? aTexto(a, l) : (ta.k === 'int' && ta.ch ? 'String.fromCharCode(' + val(a) + '&255)' : null);
        var der = textual(tb) ? aTexto(b, l) : (tb.k === 'int' && tb.ch ? 'String.fromCharCode(' + val(b) + '&255)' : null);
        if (izq === null || der === null) fallar(l, 'No se puede comparar un texto con un número. Convierte el texto con .toInt() o compara con otro texto.');
        if (ta.k === 'cstr' && tb.k === 'cstr' && (op === '==' || op === '!=')) avisar(l, 'En C++, comparar dos textos char* con ' + op + ' compara direcciones de memoria, no el texto. Usa strcmp(a, b) == 0 o String.', 'advertencia');
        return { c: '(' + izq + COMP[op] + der + ')', t: tBool, cond: true };
      }
      if ((op === '+' || op === '-') && (ta.k === 'cstr' || esCharArr(ta)) && esEnt(tb)) {
        avisar(l, 'Sumar un número a un texto entre comillas no lo une: mueve el inicio del texto (como en la placa real). Para unir usa String("texto") + valor, o dos Serial.print seguidos.', 'advertencia');
        return { c: '$R.desde(' + a.c + ',' + (op === '-' ? '-' : '') + val(b) + ')', t: tCstr };
      }
      if (op === '+' && textual(ta) && textual(tb)) fallar(l, 'No se pueden unir dos textos entre comillas con +. Usa String("texto") + "otro" o dos Serial.print seguidos.');
      if (ta.k === 'ptr' || tb.k === 'ptr') {   // punteros: ==, !=, p + n, p - n y p - q
        if (op === '==' || op === '!=') {
          var pa = ta.k === 'ptr' ? a.c : (a.nulo || a.cte === 0 ? '0' : null), pb = tb.k === 'ptr' ? b.c : (b.nulo || b.cte === 0 ? '0' : null);
          if (pa === null || pb === null) fallar(l, 'Un puntero solo se compara con otro puntero o con nullptr.');
          return { c: '(' + (op === '!=' ? '!' : '') + '$h.pEq(' + pa + ',' + pb + '))', t: tBool, cond: true };
        }
        if ((op === '+' || op === '-') && ta.k === 'ptr' && esEnt(tb)) return { c: '$h.pSum(' + a.c + ',' + (op === '-' ? '-' : '') + '(' + val(b) + '))', t: ta };
        if (op === '+' && tb.k === 'ptr' && esEnt(ta)) return { c: '$h.pSum(' + b.c + ',' + val(a) + ')', t: tb };
        if (op === '-' && ta.k === 'ptr' && tb.k === 'ptr') return { c: '$h.pDif(' + a.c + ',' + b.c + ')', t: tInt };
        fallar(l, 'El operador ' + op + ' no funciona con punteros (solo +, -, == y !=). Para usar el valor escribe *p.');
      }
      if (ta.k === 'struct' || tb.k === 'struct') fallar(l, 'El operador ' + op + ' no funciona con struct completos: úsalo con sus campos (por ejemplo a.x ' + op + ' b.x).');
      if (!esNum(ta) || !esNum(tb)) fallar(l, 'El operador ' + op + ' no funciona con ' + nombreTipo(esNum(ta) ? tb : ta) + '.');

      var tc, x, y, c, cte;
      if (COMP[op]) {
        tc = comun(ta, tb);
        x = conv(a, tc, l); y = conv(b, tc, l);
        if (typeof a.cte === 'number' && typeof b.cte === 'number') {
          var va = aplicarCte(a.cte, tc), vb = aplicarCte(b.cte, tc);
          cte = { '==': va === vb, '!=': va !== vb, '<': va < vb, '>': va > vb, '<=': va <= vb, '>=': va >= vb }[op] ? 1 : 0;
        }
        return { c: '(' + x + COMP[op] + y + ')', t: tBool, cond: true, cte: cte };
      }
      if (op === '<<' || op === '>>') {
        if (!esEnt(ta) || !esEnt(tb)) fallar(l, 'Los operadores << y >> solo funcionan con números enteros.');
        tc = promover(ta);
        tc = E(tc.b, tc.u);
        x = conv(a, tc, l); y = val(b);
        if (op === '<<') c = tc.b === 64 ? '(' + x + '*Math.pow(2,' + y + '))' : envoltura(tc) + '(' + x + '<<' + y + ')';
        else c = tc.b === 64 ? 'Math.floor(' + x + '/Math.pow(2,' + y + '))' : (tc.u && tc.b === 32 ? '(' + x + '>>>' + y + ')' : '(' + x + '>>' + y + ')');
        if (typeof a.cte === 'number' && typeof b.cte === 'number' && tc.b <= 32) {
          var va2 = aplicarCte(a.cte, tc);
          cte = op === '<<' ? aplicarCte(va2 * Math.pow(2, b.cte), tc) : aplicarCte(Math.floor(va2 / Math.pow(2, b.cte)), tc);
        }
        return { c: cte !== undefined ? lit(cte) : c, t: tc, cte: cte };
      }
      tc = comun(ta, tb);
      if ((op === '%' || op === '&' || op === '|' || op === '^') && tc.k === 'flot') fallar(l, op === '%' ? 'El operador % solo funciona con enteros. Para decimales usa fmod(a, b).' : 'Los operadores de bits (& | ^) solo funcionan con enteros.');
      x = conv(a, tc, l); y = conv(b, tc, l);
      if (tc.k === 'flot') {
        c = '(' + x + op + y + ')';
        if (tc.b === 32) c = '$f32' + c;
      } else {
        if (op === '/') c = '$div(' + x + ',' + y + ')';
        else if (op === '%') c = '$mod(' + x + ',' + y + ')';
        else if (op === '*' && tc.b === 32) c = 'Math.imul(' + x + ',' + y + ')';
        else c = '(' + x + op + y + ')';
        if (!(op === '&' || op === '|' || op === '^') || (tc.u && tc.b === 32)) c = envoltura(tc) + '(' + c + ')';
      }
      if (typeof a.cte === 'number' && typeof b.cte === 'number') cte = plegar(op, aplicarCte(a.cte, tc), aplicarCte(b.cte, tc), tc);
      var res = { c: cte !== undefined ? lit(cte) : c, t: tc, cte: cte };
      if (op === '/' && tc.k === 'int') res.divEntera = (a.cte !== undefined ? a.cte : 'a') + ' / ' + (b.cte !== undefined ? b.cte : 'b');
      return res;
    }

    function unaria(e) {
      var r = ex(e.a), t;
      switch (e.op) {
        case '!': return { c: '!' + cond(r, e.l), t: tBool, cond: true, cte: typeof r.cte === 'number' ? (r.cte ? 0 : 1) : undefined };
        case '-': case '+':
          if (!esNum(r.t)) fallar(e.l, 'El signo ' + e.op + ' solo funciona con números.');
          t = r.t.k === 'flot' ? r.t : promover(r.t);
          if (t.k === 'int') t = E(t.b, t.u);
          if (e.op === '+') return { c: conv(r, t, e.l), t: t, cte: typeof r.cte === 'number' ? aplicarCte(r.cte, t) : undefined };
          if (typeof r.cte === 'number') { var nv = aplicarCte(-aplicarCte(r.cte, t), t); return { c: lit(nv), t: t, cte: nv }; }
          return { c: t.k === 'flot' ? '(-' + conv(r, t, e.l) + ')' : envoltura(t) + '(-' + conv(r, t, e.l) + ')', t: t };
        case '~':
          if (!esEnt(r.t)) fallar(e.l, 'El operador ~ solo funciona con enteros.');
          t = promover(r.t); t = E(t.b, t.u);
          if (typeof r.cte === 'number') { var bv = aplicarCte(~aplicarCte(r.cte, t), t); return { c: lit(bv), t: t, cte: bv }; }
          return { c: envoltura(t) + '(~' + conv(r, t, e.l) + ')', t: t };
      }
    }

    function incDec(e, post) {
      var r = ex(e.a);
      escribible(r, e.l, e.op);
      if (r.t.k === 'ptr') {   // p++ avanza al siguiente elemento del arreglo
        var lp = preparar(r.lv), dp = e.op === '++' ? 1 : -1;
        if (!post) return { c: '(' + lp.pre.concat([lp.escribir('$h.pSum(' + lp.leer + ',' + dp + ')')]).join(',') + ')', t: r.t };
        var tq = temp();
        return { c: '(' + lp.pre.concat([tq + '=' + lp.leer, lp.escribir('$h.pSum(' + tq + ',' + dp + ')'), tq]).join(',') + ')', t: r.t };
      }
      if (!esNum(r.t)) fallar(e.l, e.op + ' solo funciona con números.');
      var lv = preparar(r.lv), d = e.op === '++' ? '+1' : '-1';
      function nuevo(base) {
        if (r.t.k === 'flot') return r.t.b === 32 ? '$f32(' + base + d + ')' : '(' + base + d + ')';
        return envoltura(r.t) + '(' + base + d + ')';
      }
      if (!post) return { c: '(' + lv.pre.concat([lv.escribir(nuevo(lv.leer))]).join(',') + ')', t: r.t };
      var tv = temp();
      return { c: '(' + lv.pre.concat([tv + '=' + lv.leer, lv.escribir(nuevo(tv)), tv]).join(',') + ')', t: r.t };
    }

    function asignacion(e) {
      var a = ex(e.a);
      escribible(a, e.l, 'El ' + e.op);
      if (a.t.k === 'arr') fallar(e.l, 'No se puede asignar un arreglo completo. Copia los elementos uno por uno con un for' + (esCharArr(a.t) ? ', o para texto usa strcpy(destino, "texto").' : '.'));
      if (a.t.k === 'obj' && !(A.api.clases[a.t.clase].valor && e.op === '=')) fallar(e.l, 'No se puede asignar un objeto ' + a.t.clase + ' a otro.');
      if (a.t.k === 'struct' && e.op !== '=') fallar(e.l, 'El operador ' + e.op + ' no funciona con struct completos: úsalo con sus campos.');
      if (a.t.k === 'struct' && e.b.k === 'lista') {   // p = {1, 2};
        var vl = inicialStruct(e.b.items, a.t, e.l);
        var lvl = preparar(a.lv);
        return { c: '(' + lvl.pre.concat([lvl.escribir(vl)]).join(',') + ')', t: a.t };
      }
      var b = ex(e.b);
      if (e.op === '=') {
        var v = conv(b, a.t, e.l, 'al asignar');
        if (a.lv.k === 'var') return { c: '(' + a.lv.js + '=' + v + ')', t: a.t };
        if (a.lv.k === 'ref') return { c: a.lv.js + '.s(' + v + ')', t: a.t };
        if (a.lv.k === 'idx') return { c: '$set(' + a.lv.base + ',' + a.lv.idx + ',' + v + ')', t: a.t };
        if (a.lv.k === 'mem') return { c: '(' + a.lv.base + '.' + a.lv.campo + '=' + v + ')', t: a.t };
        if (a.lv.k === 'ee') return { c: a.lv.base + '.write(' + a.lv.idx + ',' + v + ')', t: a.t };
        var lv = preparar(a.lv), tv = temp();
        return { c: '(' + lv.pre.concat([tv + '=' + v, lv.escribir(tv), tv]).join(',') + ')', t: a.t };
      }
      var lv2 = preparar(a.lv);
      var res = binaria(e.op.slice(0, -1), { c: lv2.leer, t: a.t }, b, e.l);
      return { c: '(' + lv2.pre.concat([lv2.escribir(conv(res, a.t, e.l, 'al asignar'))]).join(',') + ')', t: a.t };
    }

    function ternario(e) {
      var c = ex(e.c), a = ex(e.a), b = ex(e.b), t;
      if (esNum(a.t) && esNum(b.t)) t = comun(a.t, b.t);
      else if (a.t.k === 'String' || b.t.k === 'String') t = tString;
      else if (textual(a.t) && textual(b.t)) t = tCstr;
      else if (mismoTipo(a.t, b.t)) t = a.t;
      else fallar(e.l, 'Las dos opciones del operador ? : deben ser del mismo tipo (aquí hay un ' + nombreTipo(a.t) + ' y un ' + nombreTipo(b.t) + ').');
      var r = { c: '(' + cond(c, e.l) + '?' + conv(a, t, e.l) + ':' + conv(b, t, e.l) + ')', t: t };
      if (typeof c.cte === 'number' && typeof a.cte === 'number' && typeof b.cte === 'number') r.cte = aplicarCte(c.cte ? a.cte : b.cte, t);
      return r;
    }

    function indice(e) {
      var a = ex(e.a), i = ex(e.i);
      if (!esEnt(i.t)) fallar(e.l, 'El índice (lo que va entre [ ]) debe ser un número entero.');
      var ic = val(i);
      if (a.t.k === 'arr') {
        if (typeof i.cte === 'number' && a.t.n != null && (i.cte < 0 || i.cte >= a.t.n)) avisar(e.l, 'La posición ' + i.cte + ' está fuera del arreglo: tiene ' + a.t.n + ' lugares (de 0 a ' + (a.t.n - 1) + ').', 'advertencia');
        return { c: '$get(' + a.c + ',' + ic + ')', t: a.t.de, lv: { k: 'idx', base: a.c, idx: ic }, ro: a.ro };
      }
      if (a.t.k === 'ptr') { var pi = '$h.dr(' + a.c + ').at(' + ic + ')'; return { c: pi + '.g()', t: a.t.de, lv: { k: 'ref', js: pi } }; }
      if (a.t.k === 'String') return { c: '$S.charAt(' + a.c + ',' + ic + ')', t: tChar, lv: a.lv ? { k: 'sidx', base: a.lv, idx: ic } : null, ro: a.ro };
      if (a.t.k === 'cstr') return { c: '$S.charAt($txt(' + a.c + '),' + ic + ')', t: tChar };
      if (a.t.k === 'obj' && a.t.clase === 'EEPROMClass') return { c: a.c + '.read(' + ic + ')', t: tU8, lv: { k: 'ee', base: a.c, idx: ic } };
      fallar(e.l, 'Los corchetes [ ] solo sirven con arreglos y textos.');
    }

    function cast(e) {
      var t = resolverTipo(e.tipo, e.l, e.tipo.punteros), r = ex(e.a);
      if (t.k === 'void') return { c: r.t.k === 'void' ? r.c : val(r), t: tVoid };
      if (t.k === 'String') return { c: aTexto(r, e.l), t: tString };
      if (t.k === 'cstr') {
        if (textual(r.t)) return { c: r.c, t: tCstr };
        fallar(e.l, 'No se puede convertir un ' + nombreTipo(r.t) + ' en texto (char*). Para números usa String(valor).');
      }
      if (esNum(t)) {
        if (!esNum(r.t)) {
          if (textual(r.t)) fallar(e.l, 'Una conversión (' + nombreTipo(t) + ') no convierte un texto en número. Usa atoi(texto), atof(texto) o texto.toInt().');
          fallar(e.l, 'No se puede convertir un ' + nombreTipo(r.t) + ' en ' + nombreTipo(t) + '.');
        }
        var res = { c: conv(r, t, e.l), t: t };
        if (typeof r.cte === 'number') res.cte = aplicarCte(r.cte, t);
        return res;
      }
      return { c: conv(r, t, e.l), t: t };
    }

    function tamano(e) {
      var n;
      if (e.tipo) n = tam(resolverTipo(e.tipo, e.l, e.tipo.punteros));
      else if (e.e.k === 'str') n = e.e.v.length + 1;
      else {
        var guarda = { temps: ctx.temps, vars: ctx.vars.length, ram: ram };
        var r = ex(e.e);
        ctx.temps = guarda.temps; ctx.vars.length = guarda.vars; ram = guarda.ram;
        if (r.t.k === 'arr' && r.t.n == null) avisar(e.l, 'Un arreglo que llega como parámetro es solo su dirección: sizeof da ' + (INT / 8) + ', no su tamaño. Pasa el número de elementos como otro parámetro.', 'advertencia');
        n = tam(r.t);
      }
      return { c: lit(n), t: tUint, cte: n };
    }

    /* ------------------------------------------------ llamadas ------------------------------------- */
    function llamada(e) {
      var f = e.f;
      if (f.k === 'miembro') return metodo(e);
      if (f.k === 'ambito' && A.api.clases[f.a] && (A.api.clases[f.a].estaticos || {})[f.n]) {   // Adafruit_NeoPixel::Color(…)
        pedirClase(f.a, e.l);
        return llamadaApi(f.n, A.api.clases[f.a].estaticos[f.n], e.args, e.l, '$R.est.' + f.a + '.' + f.n);
      }
      if (f.k !== 'id') fallar(e.l, 'Esto no se puede llamar como función.');
      var n = f.n;
      // dentro de un método: otro método de la misma clase, sin this->
      if (ctx.clase && ctx.clase.metodos[n] && !buscarLocal(n)) return llamadaMetodo(ctx.clase, '$this', n, e);
      // Clase(valores): crea un objeto (Led(13))
      if (estructuras[n] && estructuras[n].clase && !buscar(n)) return { c: construir(estructuras[n], e.args, e.l), t: estructuras[n].tipo };
      var s = buscar(n);
      if (s) fallar(e.l, s.t.k === 'obj' ? '«' + n + '» es un objeto: usa ' + n + '.metodo(…).' : '«' + n + '» es una variable, no una función.');
      if (n === 'String') return constructorString(e);
      if (n === 'F') {
        if (e.args.length !== 1 || e.args[0].k !== 'str') fallar(e.l, 'F() lleva un texto entre comillas: F("Hola").');
        ctx.flash = true; var r = ex(e.args[0]); ctx.flash = false;
        return r;
      }
      if (funcs[n]) return llamadaUsuario(n, e);
      if (A.api.f[n]) {
        var sf = A.api.f[n];
        if (sf.lib && !libs.h[sf.lib]) fallar(e.l, n + '() es de la librería ' + sf.lib + ': agrega al inicio #include <' + sf.lib + '>');
        return llamadaApi(n, sf, e.args, e.l, '$F.' + n);
      }
      if (A.noDisponible[n]) fallar(e.l, A.noDisponible[n]);
      if (A.api.clases[n] && A.api.clases[n].crear) {   // Tipo(valores): crea un objeto (Adafruit_NeoPixel(8, 6), DateTime(2024, 1, 1))
        pedirClase(n, e.l);
        var ac = argumentosApi(n, { p: A.api.clases[n].ctor || [] }, e.args, e.l);
        return { c: '$N.' + n + '(' + ac.codigo.join(',') + ')', t: tObj(n) };
      }
      if (A.api.clases[n]) fallar(e.l, 'Para crear un ' + n + ' declara una variable: ' + n + ' nombre;');
      fallar(e.l, 'La función «' + n + '» no existe.' + sugerencia(n));
    }

    function costo(r, t) {
      if (mismoTipo(r.t, t)) return 0;
      if (esNum(r.t) && esNum(t)) return r.t.k === t.k ? 1 : 2;
      if (t.k === 'String' && textual(r.t)) return 1;
      if (t.k === 'cstr' && (r.t.k === 'cstr' || esCharArr(r.t))) return 0;
      if (t.k === 'String' && esNum(r.t)) return 3;
      if (t.k === 'arr' && r.t.k === 'arr' && mismoArr(r.t, t)) return 0;
      if (t.k === 'ptr' && ((r.t.k === 'arr' && mismoTipo(r.t.de, t.de)) || r.nulo || r.cte === 0)) return 1;
      return Infinity;
    }

    /** Llama una función, un método o un constructor del programa (elige la versión según los valores). */
    function llamarFn(lista, n, e, primero) {
      var rs = e.args.map(ex);
      var cands = lista.filter(function (fn) { return rs.length <= fn.params.length && rs.length >= fn.minimo; });
      if (!cands.length) {
        var f0 = lista[0];
        fallar(e.l, n + '() necesita ' + (f0.minimo === f0.params.length ? f0.params.length : 'de ' + f0.minimo + ' a ' + f0.params.length) + ' valor' + (f0.params.length === 1 ? '' : 'es') + ' y le pasaste ' + rs.length + '.');
      }
      var mejor = null, mc = Infinity;
      cands.forEach(function (fn) {
        var c = 0;
        rs.forEach(function (r, i) { c += costo(r, fn.params[i].t); });
        if (c < mc) { mc = c; mejor = fn; }
      });
      if (mc === Infinity) mejor = cands[0];
      var args = rs.map(function (r, i) {
        var p = mejor.params[i];
        if (!p.ref) return conv(r, p.t, e.l, 'parámetro ' + (i + 1) + ' de ' + n + '()');
        // parámetro por referencia (int &x): se pasa la variable misma
        if (!r.lv) fallar(e.l, 'El parámetro ' + (i + 1) + ' de ' + n + '() es una referencia (&): pásale una variable, no un valor ni una operación.');
        if (r.ro) fallar(e.l, '«' + r.ro + '» es constante: no se puede pasar a una referencia que la puede cambiar.');
        if (!mismoTipo(r.t, p.t)) fallar(e.l, 'El parámetro ' + (i + 1) + ' de ' + n + '() es una referencia a ' + nombreTipo(p.t) + ' y le pasaste un ' + nombreTipo(r.t) + ': deben ser del mismo tipo.');
        return refDe(r, e.l);
      });
      for (var i = rs.length; i < mejor.params.length; i++) args.push(mejor.params[i].defCodigo);
      mejor.usada = true;
      if (primero) args.unshift(primero);
      return { c: '(yield* ' + mejor.js + '(' + args.join(',') + '))', t: mejor.ret, fn: mejor };
    }
    function llamadaUsuario(n, e) { return llamarFn(funcs[n], n, e, null); }
    function llamadaMetodo(st, obj, n, e) {
      var r = llamarFn(st.metodos[n], n, e, obj);
      revisarAcceso(st, r.fn, n + '()', e.l);
      return r;
    }
    /** Crea un objeto de una clase del programa y corre su constructor. */
    function construir(st, args, l) {
      var base = st.js + '()';
      if (!st.ctores.length) {
        if (args && args.length) fallar(l, 'La clase ' + st.nombre + ' no tiene un constructor que reciba valores.');
        return base;
      }
      if (ctx.enFabrica) fallar(l, 'Un objeto de la clase ' + st.nombre + ' (que tiene constructor) dentro de otra clase o struct todavía no está disponible: créalo como variable aparte.');
      var r = llamarFn(st.ctores, st.nombre, { args: args || [], l: l }, base);
      revisarAcceso(st, r.fn, st.nombre + '()', l);
      return r.c;
    }

    /** Argumentos según la firma de la API. Devuelve la lista de código. */
    function argumentosApi(nombre, spec, args, l) {
      var ps = spec.p || [], out = [], minimo = ps.filter(function (p) { return p.slice(-1) !== '?'; }).length;
      if (args.length < minimo || (args.length > ps.length && !spec.v)) fallar(l, nombre + '() necesita ' + (minimo === ps.length ? ps.length : 'de ' + minimo + ' a ' + ps.length) + ' valor' + (ps.length === 1 ? '' : 'es') + ' y le pasaste ' + args.length + '.');
      var rs = args.map(function (a, i) {
        var tp = (ps[i] || '').replace('?', '');
        if (tp === '$fun') return null;
        // &objeto (DallasTemperature(&oneWire), Adafruit_SSD1306(128, 64, &Wire)) y &variable (getEvent(&a))
        if ((tp[0] === '&' || tp[0] === '*') && a.k === 'dir') return ex(a.a);
        return ex(a);
      });
      ps.forEach(function (p, i) {
        if (i >= rs.length) return;
        var tipo = p.replace('?', ''), r = rs[i];
        if (tipo === '$fun') { out.push(funcionComoValor(args[i], nombre, l)); return; }
        if (tipo[0] === '&') {   // objeto de librería: &Wire, &oneWire (también sin &)
          var clases = tipo.slice(1).split('|');
          if (r.t.k !== 'obj' || clases.indexOf(r.t.clase) < 0) fallar(l, 'El valor ' + (i + 1) + ' de ' + nombre + '() debe ser un objeto ' + clases.join(' o ') + (clases[0] === 'TwoWire' ? ' (escribe &Wire)' : '') + '.');
          out.push(r.c); return;
        }
        if (tipo[0] === '*') {   // variable que la librería llena: mpu.getEvent(&a, &g, &temp)
          var st = tipo.slice(1), esperado = Object.prototype.hasOwnProperty.call(typedefs, st) ? typedefs[st] : (estructuras[st] && estructuras[st].tipo);
          if (args[i].k !== 'dir') fallar(l, 'En ' + nombre + '() el valor ' + (i + 1) + ' lleva & antes del nombre de la variable (la librería guarda ahí el resultado): &' + (args[i].n || 'variable') + '.');
          if (r.t.k !== 'struct' || !esperado || !mismoTipo(r.t, esperado)) fallar(l, 'El valor ' + (i + 1) + ' de ' + nombre + '() debe ser una variable ' + st + '.');
          escribible(r, l, nombre + '()');
          out.push(r.c); return;
        }
        if (tipo === '$arrL') { if (r.t.k !== 'arr') fallar(l, 'El valor ' + (i + 1) + ' de ' + nombre + '() debe ser un arreglo.'); out.push(r.c); return; }
        if (tipo === '$dato') {   // un byte, un texto o un arreglo de bytes (Wire.write)
          if (r.t.k === 'arr' && !esCharArr(r.t)) { out.push(r.c); out.push('"arr"'); }
          else { out.push(textual(r.t) ? r.c : val(r)); out.push(etiqueta(r.t, l)); }
          return;
        }
        if (tipo.slice(0, 4) === 'obj:') { out.push(conv(r, tipoSpec(tipo), l, 'valor ' + (i + 1) + ' de ' + nombre + '()')); return; }
        if (tipo === '$valT') { out.push(r.t.k === 'arr' || r.t.k === 'struct' ? r.c : val(r)); out.push(descriptor(r.t, l)); return; }
        if (tipo === '$any') { out.push(val(r)); out.push(etiqueta(r.t, l)); }
        else if (tipo === '$texto') { if (!textual(r.t)) fallar(l, 'El valor ' + (i + 1) + ' de ' + nombre + '() debe ser un texto (y le diste un ' + nombreTipo(r.t) + ').'); out.push(r.c); }
        else if (tipo === '$arr') {
          if (r.t.k !== 'arr') fallar(l, 'El valor ' + (i + 1) + ' de ' + nombre + '() debe ser un arreglo' + (r.t.k === 'String' ? ' de char (no un String)' : '') + '.');
          if (r.ro) fallar(l, '«' + r.ro + '» es constante: ' + nombre + '() no puede escribir en él.');
          out.push(r.c);
        }
        else if (tipo === '$num') { if (!esNum(r.t)) fallar(l, 'El valor ' + (i + 1) + ' de ' + nombre + '() debe ser un número.'); out.push(val(r)); }
        else out.push(conv(r, SPEC[tipo], l, 'valor ' + (i + 1) + ' de ' + nombre + '()'));
      });
      if (spec.v) {
        var extra = rs.slice(ps.length).map(function (r) { return '{v:' + (textual(r.t) ? r.c : val(r)) + ',t:' + etiqueta(r.t, l) + '}'; });
        while (out.length < ps.length) out.push('undefined');
        out.push('[' + extra.join(',') + ']');
      }
      if (spec.tamElem) {
        var ra = rs[0], te = ra.t;
        while (te.k === 'arr') te = te.de;
        while (out.length < ps.length) out.push('undefined');
        out.push(String(tam(te)));
      }
      return { codigo: out, rs: rs };
    }

    /** Nombre de una función del sketch pasado como valor (attachInterrupt). */
    function funcionComoValor(a, quien, l) {
      if (a.k === 'llamada' && a.f.k === 'id' && funcs[a.f.n]) fallar(l, 'En ' + quien + '() se escribe el nombre de la función sin paréntesis: ' + a.f.n + ' (no ' + a.f.n + '()).');
      if (a.k !== 'id' || !funcs[a.k === 'id' ? a.n : '']) fallar(l, quien + '() necesita el nombre de una función tuya sin paréntesis, por ejemplo: attachInterrupt(digitalPinToInterrupt(2), contar, FALLING);');
      var fn = funcs[a.n].filter(function (x) { return x.params.length === 0; })[0];
      if (!fn) fallar(l, 'La función ' + a.n + '() de una interrupción no debe tener parámetros.');
      if (fn.ret.k !== 'void') avisar(l, 'La función de una interrupción debería ser void (lo que devuelva se pierde).', 'sugerencia');
      fn.usada = true;
      return fn.js;
    }

    /** Cómo se guarda un tipo byte por byte en la EEPROM (EEPROM.put / EEPROM.get). */
    function descriptor(t, l) {
      switch (t.k) {
        case 'bool': return '"b"';
        case 'int': return '"' + (t.u ? 'u' : 'i') + t.b + '"';
        case 'flot': return '"f' + t.b + '"';
        case 'arr':
          if (t.n == null) fallar(l, 'Para guardar un arreglo en la EEPROM se necesita su tamaño.');
          return '{a:' + t.n + ',de:' + descriptor(t.de, l) + '}';
        case 'struct':
          return '{s:[' + estructuras[t.nombre].campos.map(function (c) { return '["' + c.js + '",' + descriptor(c.t, l) + ']'; }).join(',') + ']}';
        case 'String': fallar(l, 'La EEPROM no puede guardar un String (guardaría su dirección en la memoria, no el texto). Usa un arreglo de char, por ejemplo char nombre[10];');
      }
      fallar(l, 'La EEPROM no puede guardar un ' + nombreTipo(t) + '.');
    }

    function tipoRet(spec, rs) {
      if (spec.ret === '$1') return rs[0] ? promover(rs[0].t) : tInt;
      return tipoSpec(spec.ret) || tVoid;
    }

    function llamadaApi(n, spec, args, l, quien) {
      if (spec.placa && !spec.placa(P)) fallar(l, spec.sinPlaca || (n + ' no existe en ' + P.nombre + '.'));
      var a = argumentosApi(n, spec, args, l);
      var c = quien + '(' + a.codigo.join(',') + ')';
      return { c: spec.gen ? '(yield* ' + c + ')' : c, t: tipoRet(spec, a.rs) };
    }

    function metodo(e) {
      var f = e.f;
      var o = baseMiembro(f.a, f.flecha, f.n, e.l);
      if (o.t.k === 'struct') {   // método de una clase del programa
        var stm = estructuras[o.t.nombre];
        if (stm.metodos && stm.metodos[f.n]) return llamadaMetodo(stm, o.c, f.n, e);
        if (stm.porNombre[f.n]) fallar(e.l, f.n + ' es un campo, no un método: escríbelo sin paréntesis.');
        fallar(e.l, (stm.clase ? 'La clase ' : 'El struct ') + nombreTipo(o.t) + ' no tiene el método ' + f.n + '().' + sugerencia(f.n, Object.keys(stm.metodos || {})));
      }
      if (o.t.k === 'String') return metodoString(o, f.n, e);
      if (o.t.k === 'obj') {
        var cl = A.api.clases[o.t.clase], m = cl.metodos[f.n];
        if (!m) {
          if (cl.noDisponible && cl.noDisponible[f.n]) fallar(e.l, cl.noDisponible[f.n]);
          fallar(e.l, o.t.clase + ' no tiene el método ' + f.n + '().' + sugerencia(f.n, Object.keys(cl.metodos)));
        }
        if (m.leeEn) {   // EEPROM.get(direccion, variable): escribe en la variable
          if (e.args.length !== 2) fallar(e.l, f.n + '() necesita la dirección y la variable donde guardar lo leído.');
          var dir = conv(ex(e.args[0]), tInt, e.l, 'dirección');
          var rv = ex(e.args[1]);
          escribible(rv, e.l, f.n + '()');
          var lvg = preparar(rv.lv);
          return { c: '(' + lvg.pre.concat([lvg.escribir(o.c + '.' + f.n + '(' + dir + ',' + descriptor(rv.t, e.l) + ',' + lvg.leer + ')')]).join(',') + ')', t: rv.t };
        }
        return llamadaApi(f.n, m, e.args, e.l, o.c + '.' + f.n);
      }
      if (o.t.k === 'cstr' || esCharArr(o.t)) fallar(e.l, 'Los textos de C (char*) no tienen métodos como .' + f.n + '(). Guarda el texto en un String para usarlos.');
      if (o.t.k === 'struct') fallar(e.l, 'Los struct no tienen funciones (.' + f.n + '()) en el simulador: escribe una función aparte y pásale el struct.');
      fallar(e.l, 'Un ' + nombreTipo(o.t) + ' no tiene métodos (.' + f.n + ').');
    }

    function metodoString(o, n, e) {
      var spec = A.api.string[n];
      if (!spec) fallar(e.l, 'String no tiene el método ' + n + '().' + sugerencia(n, Object.keys(A.api.string)));
      var a = argumentosApi(n, spec, e.args, e.l);
      var args = [o.c].concat(a.codigo).join(',');
      var t = tipoRet(spec, a.rs);
      if (!spec.muta) return { c: '$S.' + n + '(' + args + ')', t: t };
      if (!o.lv || o.ro) {
        if (o.ro) fallar(e.l, '«' + o.ro + '» es una constante: .' + n + '() no puede cambiarlo.');
        return { c: '$S.' + n + '(' + args + ')', t: tVoid };
      }
      var lv = preparar(o.lv);
      var c2 = [lv.pre.concat([lv.escribir('$S.' + n + '(' + [lv.leer].concat(a.codigo).join(',') + ')')]).join(',')];
      return { c: '(' + c2 + (spec.devuelve != null ? ',' + spec.devuelve : '') + ')', t: spec.devuelve != null ? t : tVoid };
    }

    function constructorString(e) {
      if (!e.args.length) return { c: '""', t: tString };
      if (e.args.length > 2) fallar(e.l, 'String(…) acepta un valor y, si es número, la base o los decimales.');
      var r = ex(e.args[0]);
      if (textual(r.t)) return { c: aTexto(r, e.l), t: tString };
      if (!esNum(r.t)) fallar(e.l, 'String(…) no acepta un ' + nombreTipo(r.t) + '.');
      var extra = e.args[1] ? ',' + conv(ex(e.args[1]), tInt, e.l) : '';
      return { c: '$aT(' + val(r) + ',' + etiqueta(r.t, e.l) + extra + ')', t: tString };
    }

    /* ============================================= DECLARACIONES ==================================== */
    function tipoDe(ts, it, l, enParametro) {
      var t = resolverTipo(ts, l, it.punteros);
      // referencias (&): en parámetros (paramsDe) y en variables locales (declaracion); en campos, no
      if (it.ref && it.campo) fallar(l, 'Un campo de un struct o clase no puede ser una referencia (&): usa un puntero o guarda el valor.');
      if (it.dims && it.dims.length) {
        if (t.k === 'void') fallar(l, 'No existen arreglos de void.');
        for (var i = it.dims.length - 1; i >= 0; i--) {
          var d = it.dims[i], n = null;
          if (d) {
            var r = ex(d);
            if (!esEnt(r.t)) fallar(l, 'El tamaño de un arreglo debe ser un número entero.');
            if (typeof r.cte === 'number') { n = r.cte; if (n <= 0) fallar(l, 'El tamaño de un arreglo debe ser mayor que 0.'); }
            else if (enParametro) n = null;
            else { t = tArr(t, null); t.vla = val(r); continue; }
          } else if (i > 0) fallar(l, 'En un arreglo de 2 dimensiones solo el primer tamaño puede quedar vacío: int m[][3].');
          t = tArr(t, n);
        }
      }
      return t;
    }

    function defecto(t) {
      switch (t.k) {
        case 'String': return '""';
        case 'cstr': return '""';
        case 'obj': {
          var cl = A.api.clases[t.clase];
          if (cl.ctor && cl.ctor.length && cl.ctor.filter(function (p) { return p.slice(-1) !== '?'; }).length) fallar(ctx.linea || 0, t.clase + ' necesita valores al crearlo, por ejemplo: ' + t.clase + ' lcd(0x27, 16, 2);');
          return '$N.' + t.clase + '()';
        }
        case 'struct': {
          var sd = estructuras[t.nombre];
          if (sd.clase && sd.ctores.length) return construir(sd, [], ctx.linea || 0);   // corre su constructor sin valores
          return sd.js + '()';
        }
        case 'arr': {
          var dims = [], x = t, base;
          while (x.k === 'arr') { dims.push(x.n == null ? (x.vla || 0) : x.n); x = x.de; }
          if (x.k === 'struct' && estructuras[x.nombre].clase && estructuras[x.nombre].ctores.length) {
            // arreglo de objetos: cada uno con su constructor sin valores
            var sx = estructuras[x.nombre];
            if (ctx.enFabrica) construir(sx, [], ctx.linea || 0);
            var c0 = llamarFn(sx.ctores, sx.nombre, { args: [], l: ctx.linea || 0 }, '$o');
            return '(yield* $todos($h.arr([' + dims.join(',') + '],function(){return ' + sx.js + '();}),' + c0.fn.js + '))';
          }
          base = x.k === 'obj' || x.k === 'struct' ? 'function(){return ' + defecto(x) + ';}' : defecto(x);
          return '$h.arr([' + dims.join(',') + '],' + base + ')';
        }
        default: return '0';
      }
    }
    function defLit(t) {
      while (t.k === 'arr') t = t.de;
      if (t.k === 'struct') return estructuras[t.nombre].js + '()';   // valor de reserva (sin correr constructores)
      return t.k === 'String' || t.k === 'cstr' ? '""' : (t.k === 'obj' ? 'null' : '0');
    }

    /** Valor de un struct con lista: {1, 2}, {.x = 1, .y = 2} o con struct anidados {{1, 2}, 3}. */
    function inicialStruct(items, t, l) {
      var st = estructuras[t.nombre], vals = [];
      var designados = items.filter(function (x) { return x.k === 'designado'; });
      if (designados.length) {
        if (designados.length !== items.length) fallar(l, 'No mezcles valores con nombre (.x = 1) y sin nombre en la misma lista.');
        items.forEach(function (x) {
          var c = st.porNombre[x.campo];
          if (!c) fallar(x.l, nombreTipo(t) + ' no tiene el campo «' + x.campo + '».' + sugerencia(x.campo, Object.keys(st.porNombre)));
          vals.push(c.js + ':' + valorDeLista(c.t, x.e, x.l));
        });
      } else {
        var src = { items: items, i: 0 };
        st.campos.forEach(function (c) { if (src.i < items.length) vals.push(c.js + ':' + consumir(c.t, src, l)); });
        if (src.i < items.length) fallar(l, 'Hay más valores (' + items.length + ') que campos en el struct ' + nombreTipo(t) + ' (tiene ' + st.campos.length + ').');
      }
      return '$h.asignar(' + st.js + '(),{' + vals.join(',') + '})';
    }
    /** Un valor de una lista para el tipo t (con sus propias llaves si es arreglo o struct). */
    function valorDeLista(t, it, l) {
      if (t.k === 'struct') return it.k === 'lista' ? inicialStruct(it.items, t, it.l || l) : conv(ex(it), t, it.l || l, 'valor del campo');
      if (t.k === 'arr') return inicialArreglo(it, t, it.l || l).c;
      if (it.k === 'lista') { if (it.items.length !== 1) fallar(it.l || l, 'Sobran llaves { } en la lista de valores.'); it = it.items[0]; }
      return conv(ex(it), t, it.l || l, 'valor');
    }
    /** Toma de la lista los valores que necesita el tipo t (para arreglos, aunque no traigan llaves). */
    function consumir(t, src, l) {
      var s = src.items[src.i];
      if (t.k === 'arr' && !(s.k === 'lista' || (s.k === 'str' && esCharArr(t)))) return llenar(t, src, l);
      if (t.k === 'struct' && s.k !== 'lista') {
        var rs = ex(s);
        if (rs.t.k !== 'struct') fallar(s.l || l, 'Para el struct anidado usa sus propias llaves, por ejemplo {{1, 2}, 3}.');
        src.i++;
        return conv(rs, t, s.l || l);
      }
      src.i++;
      return valorDeLista(t, s, l);
    }

    /** Valor inicial de un arreglo con lista { … } o texto "…" (con llaves anidadas o sin ellas). */
    function inicialArreglo(init, t, l) {
      if (init.k === 'str') {
        if (!esCharArr(t)) fallar(l, 'Un texto entre comillas solo puede iniciar un arreglo de char.');
        var nt = t.n == null ? init.v.length + 1 : t.n;
        if (init.v.length + 1 > nt) fallar(l, 'El texto "' + init.v + '" no cabe: necesita ' + (init.v.length + 1) + ' lugares (incluye el \\0 final) y el arreglo tiene ' + nt + '.');
        if (P.avr && !ctx.flash) ram += 0;
        return { c: '$h.aChars(' + JSON.stringify(init.v) + ',' + nt + ')', n: nt };
      }
      if (init.k !== 'lista') fallar(l, 'Un arreglo se inicia con una lista entre llaves: {1, 2, 3}.');
      var interno = 1, x = t.de;
      while (x.k === 'arr') { interno *= (x.n || 1); x = x.de; }
      var n = t.n;
      if (n == null) {
        var grupos = init.items.every(function (it) { return it.k === 'lista' || (it.k === 'str' && esCharArr(t.de)); });
        n = t.de.k === 'arr' ? (grupos ? init.items.length : Math.ceil(init.items.length / interno)) : init.items.length;
      }
      var tt = tArr(t.de, n);
      var fuente = { items: init.items, i: 0 };
      var c = llenar(tt, fuente, l);
      if (fuente.i < init.items.length) fallar(l, 'Hay más valores (' + init.items.length + ') que lugares en el arreglo (' + n + ').');
      return { c: c, n: n };
    }
    function llenar(t, src, l) {
      if (t.k !== 'arr') {
        var it = src.items[src.i++];
        if (!it) return defecto(t);
        if (t.k === 'struct') return valorDeLista(t, it, l);
        if (it.k === 'lista') { if (it.items.length !== 1) fallar(it.l, 'Sobran llaves { } en la lista de valores.'); it = it.items[0]; }
        if (t.k === 'obj') fallar(it.l, 'Los arreglos de objetos no se pueden iniciar con una lista.');
        return conv(ex(it), t, it.l, 'valor del arreglo');
      }
      var partes = [];
      for (var i = 0; i < t.n; i++) {
        var s = src.items[src.i];
        if (s && s.k === 'lista' && t.de.k === 'arr') { src.i++; var sub = { items: s.items, i: 0 }; partes.push(llenar(t.de, sub, l)); if (sub.i < s.items.length) fallar(s.l, 'Hay más valores que lugares en una fila del arreglo.'); }
        else if (s && s.k === 'str' && esCharArr(t.de)) { src.i++; partes.push(inicialArreglo(s, t.de, l).c); }
        else if (!s) partes.push(defecto(t.de));
        else partes.push(llenar(t.de, src, l));
      }
      return '$h.marcar([' + partes.join(',') + '],' + (t.de.k === 'arr' ? '[]' : defLit(t)) + ',1)';
    }

    /** Código del valor inicial de una variable (sin la asignación). */
    function inicial(it, t, l) {
      var cl = t.k === 'struct' && estructuras[t.nombre].clase ? estructuras[t.nombre] : null;
      if (cl && it.args) return construir(cl, it.args, l);                                              // Led rojo(13);
      if (cl && cl.ctores.length && it.init && it.init.k === 'lista') return construir(cl, it.init.items, l);   // Led rojo = {13};
      if (it.args) {
        if (t.k === 'obj') {
          var cl = A.api.clases[t.clase];
          var a = argumentosApi(t.clase, { p: cl.ctor || [] }, it.args, l);
          return '$N.' + t.clase + '(' + a.codigo.join(',') + ')';
        }
        if (it.args.length !== 1) fallar(l, 'Para dar un valor inicial escribe: tipo nombre = valor;');
        return conv(ex(it.args[0]), t, l, 'valor inicial');
      }
      if (it.init) {
        if (t.k === 'arr') return inicialArreglo(it.init, t, l).c;
        if (t.k === 'struct') return it.init.k === 'lista' ? inicialStruct(it.init.items, t, l) : conv(ex(it.init), t, l, 'valor inicial');
        if (t.k === 'obj') {
          // Tipo nombre = Tipo(valores);  ·  DateTime ahora = rtc.now();
          if (it.init.k === 'lista') fallar(l, 'Los objetos se crean así: ' + t.clase + ' nombre(valores);');
          var ro = ex(it.init);
          if (ro.t.k !== 'obj' || ro.t.clase !== t.clase) fallar(l, 'Los objetos se crean así: ' + t.clase + ' nombre(valores); o ' + t.clase + ' nombre = ' + t.clase + '(valores);');
          return ro.c;
        }
        if (it.init.k === 'lista') { if (it.init.items.length !== 1) fallar(l, 'Una variable simple lleva un solo valor.'); return conv(ex(it.init.items[0]), t, l, 'valor inicial'); }
        return conv(ex(it.init), t, l, 'valor inicial');
      }
      ctx.linea = l;
      return defecto(t);
    }

    /** Procesa una declaración de variables (global, local o static). Devuelve líneas de código. */
    function declaracion(d, global) {
      var lineas = [];
      d.items.forEach(function (it) {
        var t = tipoDe(d.tipo, it, it.l, false);
        if (it.ref) {   // int &r = x;  (otro nombre para la misma variable)
          if (global) fallar(it.l, 'Las referencias (&) globales no están disponibles: usa la variable original.');
          if (!it.init || it.init.k === 'lista') fallar(it.l, 'Una referencia necesita la variable a la que se refiere: ' + nombreTipo(t) + ' &' + it.nombre + ' = variable;');
          var rr = ex(it.init);
          if (!rr.lv) fallar(it.l, 'Una referencia se une a una variable, no a un valor.');
          if (!mismoTipo(rr.t, t)) fallar(it.l, 'La referencia «' + it.nombre + '» es de tipo ' + nombreTipo(t) + ' y la variable es ' + nombreTipo(rr.t) + ': deben ser del mismo tipo.');
          var jr = nuevoNombre('l_', it.nombre);
          ctx.vars.push(jr);
          declarar(it.nombre, { js: jr, t: t, ref: true, cte: !!d.tipo.cte, l: it.l }, it.l);
          lineas.push('$L=' + it.l + ';' + jr + '=' + refDe(rr, it.l) + ';');
          return;
        }
        if (t.k === 'void') fallar(it.l, 'Una variable no puede ser void.');
        if (t.k === 'auto') {
          if (!it.init || it.init.k === 'lista') fallar(it.l, 'Una variable auto necesita un valor inicial.');
          var ra = ex(it.init);
          t = ra.t.k === 'arr' ? tCstr : (ra.t.k === 'bool' && ra.cond ? tBool : ra.t);
          if (t.k === 'int' && t.b < INT && !t.ch) t = promover(t);
        }
        if (t.k === 'arr' && t.n == null && !t.vla) {
          if (!it.init) fallar(it.l, 'Falta el tamaño del arreglo «' + it.nombre + '»: escríbelo entre [ ] o dale una lista de valores.');
          t = tArr(t.de, inicialArreglo(it.init, t, it.l).n);
        }
        if (global && t.vla) fallar(it.l, 'El tamaño de un arreglo global debe ser un número fijo (o una constante).');
        var estatico = d.tipo.estatico && !global;
        var js = nuevoNombre(global ? 'g_' : (estatico ? 's_' : 'l_'), it.nombre);
        var sym = { js: js, t: t, cte: !!d.tipo.cte, l: it.l };
        var codigo, flash = ctx.flash;
        if (d.tipo.flash) ctx.flash = true;
        if (t.k !== 'arr' || !it.init || t.n != null) codigo = inicial(it, t, it.l);
        ctx.flash = flash;
        if (d.tipo.cte && !it.init && !it.args && t.k !== 'obj') fallar(it.l, 'La constante «' + it.nombre + '» necesita un valor: const ' + nombreTipo(t) + ' ' + it.nombre + ' = …;');
        if (d.tipo.cte && it.init && t.k !== 'arr' && t.k !== 'obj') {
          var rc = ex(it.init.k === 'lista' ? it.init.items[0] : it.init);
          if (typeof rc.cte === 'number' && esNum(t)) sym.valor = aplicarCte(rc.cte, t);
        }
        declarar(it.nombre, sym, it.l);
        if (global || estatico) {
          var b = tam(t) + (t.k === 'String' && it.init && it.init.k === 'str' ? it.init.v.length + 1 : 0);
          if (!d.tipo.flash) { ram += b; if (b > mayorGlobal.b) mayorGlobal = { l: it.l, b: b, n: it.nombre }; }
        }
        if (global) { lineasGlobales.push('var ' + js + '=' + valorVacio(t) + ';'); lineas.push('$L=' + it.l + ';' + js + '=' + codigo + ';'); }
        else if (estatico) {
          estaticas.push('var ' + js + '=' + valorVacio(t) + ',' + js + '$ok=false;');
          lineas.push('$L=' + it.l + ';if(!' + js + '$ok){' + js + '$ok=true;' + js + '=' + codigo + ';}');
        } else {
          ctx.vars.push(js);
          lineas.push('$L=' + it.l + ';' + js + '=' + codigo + ';');
        }
      });
      return lineas;
    }
    function valorVacio(t) { return t.k === 'String' || t.k === 'cstr' ? '""' : (t.k === 'arr' || t.k === 'obj' || t.k === 'struct' ? 'null' : '0'); }

    function registrarStruct(n) {
      var nombre = n.nombre;
      if (!n.campos) { if (!estructuras[nombre]) estructuras[nombre] = { nombre: nombre, campos: [], porNombre: {}, anunciado: true, tipo: { k: 'struct', nombre: nombre }, js: '$mk_' + nombre.replace(/\W/g, '_') }; return; }
      if (estructuras[nombre] && !estructuras[nombre].anunciado) fallar(n.l, 'El struct ' + nombre + ' ya existe.');
      var st = estructuras[nombre] || { nombre: nombre, tipo: { k: 'struct', nombre: nombre }, js: '$mk_' + nombre.replace(/\W/g, '_') };
      st.campos = []; st.porNombre = {}; st.anunciado = true;   // mientras se leen sus campos no puede contenerse a sí mismo
      estructuras[nombre] = st;
      st.clase = !!n.clase || !!(n.metodos && n.metodos.length);
      st.metodos = {}; st.ctores = [];
      (n.enums || []).forEach(function (en) { registrarEnum(en); });   // enum dentro de la clase: sus nombres se usan sin Clase::
      n.campos.forEach(function (c) {
        c.items.forEach(function (it) {
          if (c.tipo.base === nombre && !it.punteros) fallar(it.l, 'Un struct no puede contenerse a sí mismo.');
          it.campo = true;
          var t = tipoDe(c.tipo, it, it.l, false);
          if (t.k === 'void' || t.k === 'auto') fallar(it.l, 'Escribe el tipo del campo «' + it.nombre + '» (int, float…).');
          if (t.k === 'arr' && t.n == null) fallar(it.l, 'Los arreglos dentro de un struct necesitan su tamaño fijo.');
          if (t.k === 'obj') fallar(it.l, 'Un objeto de librería (' + t.clase + ') dentro de un struct o clase todavía no está disponible: créalo como variable global.');
          if (st.porNombre[it.nombre]) fallar(it.l, 'El campo «' + it.nombre + '» está repetido.');
          var campo = { nombre: it.nombre, js: 'c_' + it.nombre, t: t, init: it.init, l: it.l, privado: c.acceso === 'private' };
          st.campos.push(campo); st.porNombre[it.nombre] = campo;
        });
      });
      st.anunciado = false;
      var guarda = ctx; ctx = { fn: null, temps: 0, vars: [], bucles: 0, switches: 0, enFabrica: true };
      var partes = st.campos.map(function (c) {
        return c.js + ':' + (c.init ? (c.t.k === 'arr' ? inicialArreglo(c.init, c.t, c.l).c : (c.t.k === 'struct' && c.init.k === 'lista' ? inicialStruct(c.init.items, c.t, c.l) : conv(ex(c.init), c.t, c.l, 'valor del campo'))) : defecto(c.t));
      });
      ctx = guarda;
      fabricas.push('function ' + st.js + '(){return{' + partes.join(',') + '};}');
      (n.metodos || []).forEach(function (f) { registrarMetodo(f); });
    }

    function registrarEnum(n) {
      var nombre = n.nombre || ('$enum' + n.l), tipo = { k: 'int', b: INT, u: false, en: n.nombre || 'enum' };
      if (enums[nombre]) fallar(n.l, 'El enum ' + nombre + ' ya existe.');
      enums[nombre] = { tipo: tipo, scoped: n.clase, valores: {} };
      var v = -1;
      n.valores.forEach(function (x) {
        v = x.e ? constDe(x.e, 'El valor de un enum debe ser un número fijo.') : v + 1;
        if (n.clase) { enums[nombre].valores[x.nombre] = v; return; }
        if (cteEnum[x.nombre] || globales[x.nombre]) fallar(x.l, '«' + x.nombre + '» ya existe.');
        cteEnum[x.nombre] = { v: v, t: tipo };
      });
      return nombre;
    }

    function paramsDe(f) {
      return f.params.map(function (p, i) {
        var t = tipoDe(p.tipo, p, p.l, true);
        if (t.k === 'void') fallar(p.l, 'Un parámetro no puede ser void.');
        if (t.k === 'auto') fallar(p.l, 'Escribe el tipo del parámetro en vez de auto.');
        // int &x: la función cambia la variable original (const T& y los objetos de librería se pasan como siempre)
        var ref = !!p.ref && !p.tipo.cte && t.k !== 'obj' && t.k !== 'arr';
        if (ref && p.def) fallar(p.l, 'Un parámetro por referencia (&) no puede tener valor por defecto.');
        return { t: t, nombre: p.nombre || ('$p' + i), cte: !!p.tipo.cte, def: p.def, l: p.l, ref: ref };
      });
    }

    /** Constructor o método de una clase (declarado dentro de ella o escrito afuera con Clase::). */
    function registrarMetodo(f) {
      var st = estructuras[f.clase];
      if (!st || !st.metodos) fallar(f.l, 'La clase ' + f.clase + ' no existe (o se declara más abajo).');
      var ret = f.ctor ? tVoid : resolverTipo(f.tipo, f.l, f.punteros);
      if (f.ref) fallar(f.l, 'Los métodos que devuelven referencias (&) no están disponibles.');
      if (ret.k === 'auto') fallar(f.l, 'Escribe el tipo que devuelve el método (int, void…) en vez de auto.');
      if (!f.ctor && st.porNombre[f.nombre]) fallar(f.l, '«' + f.nombre + '» ya es un campo de ' + st.nombre + '.');
      var params = paramsDe(f), minimo = params.length;
      for (var i = params.length - 1; i >= 0 && params[i].def; i--) minimo = i;
      var guarda = ctx; ctx = ctxInit;
      params.forEach(function (p) { if (p.def) p.defCodigo = conv(ex(p.def), p.t, p.l, 'valor por defecto'); });
      ctx = guarda;
      var lista = f.ctor ? st.ctores : (st.metodos[f.nombre] || (st.metodos[f.nombre] = []));
      var existente = lista.filter(function (o) { return o.params.length === params.length && o.params.every(function (p, k) { return mismoTipo(p.t, params[k].t); }); })[0];
      var nom = st.nombre + '::' + f.nombre + '()';
      if (existente) {
        if (f.cuerpo && existente.nodo.cuerpo) fallar(f.l, 'El ' + (f.ctor ? 'constructor ' : 'método ') + nom + ' ya está escrito en la línea ' + existente.nodo.l + '.');
        if (!f.ctor && !mismoTipo(existente.ret, ret)) fallar(f.l, 'El método ' + nom + ' se declaró en la clase con otro tipo de regreso.');
        if (f.cuerpo) {
          params.forEach(function (p, k) { var o = existente.params[k]; if (!p.def && o.def) { p.def = o.def; p.defCodigo = o.defCodigo; } });
          existente.nodo = f; existente.params = params; existente.minimo = Math.min(existente.minimo, minimo);
        }
        return existente;
      }
      if (!f.acceso) fallar(f.l, 'El ' + (f.ctor ? 'constructor ' : 'método ') + nom + ' no está declarado dentro de la clase ' + st.nombre + ': escribe su encabezado en la clase (por ejemplo void ' + f.nombre + '();).');
      var fn = { nombre: f.nombre, js: (f.ctor ? 'k_' : 'm_') + st.js.slice(4) + '_' + f.nombre.replace(/\W/g, '_') + '_' + lista.length, ret: ret, params: params, minimo: minimo, nodo: f,
        clase: st, ctor: !!f.ctor, privado: f.acceso === 'private' };
      lista.push(fn);
      return fn;
    }

    function registrarFuncion(f) {
      if (f.clase) return registrarMetodo(f);
      if (f.nombre === 'main') fallar(f.l, 'En Arduino no se escribe main(): el programa empieza en setup() y se repite en loop().');
      var ret = resolverTipo(f.tipo, f.l, f.punteros);
      if (f.ref) fallar(f.l, 'Las funciones que devuelven referencias (&) no están disponibles.');
      if (ret.k === 'auto') fallar(f.l, 'Escribe el tipo que devuelve la función (int, void…) en vez de auto.');
      var params = paramsDe(f);
      var minimo = params.length;
      for (var i = params.length - 1; i >= 0 && params[i].def; i--) minimo = i;
      params.forEach(function (p, k) { if (k >= minimo && !p.def) fallar(f.l, 'Después de un parámetro con valor por defecto, los siguientes también deben tenerlo.'); });
      var lista = funcs[f.nombre] || (funcs[f.nombre] = []);
      if (globales[f.nombre]) fallar(f.l, '«' + f.nombre + '» ya es el nombre de una variable.');
      // valores por defecto: se calculan en el ámbito global
      var guarda = ctx; ctx = ctxInit;
      params.forEach(function (p) { if (p.def) p.defCodigo = conv(ex(p.def), p.t, p.l, 'valor por defecto'); });
      ctx = guarda;
      var existente = null;
      lista.forEach(function (o) { if (o.params.length === params.length && o.params.every(function (p, k) { return mismoTipo(p.t, params[k].t); })) existente = o; });
      if (existente) {
        if (!mismoTipo(existente.ret, ret)) fallar(f.l, 'La función ' + f.nombre + '() ya se anunció con otro tipo de valor de regreso.');
        if (f.cuerpo && existente.nodo && existente.nodo.cuerpo) fallar(f.l, 'La función ' + f.nombre + '() ya está escrita en la línea ' + existente.nodo.l + '.');
        if (f.cuerpo) {
          // los valores por defecto suelen ir en el anuncio (prototipo): se conservan
          params.forEach(function (p, k) { var o = existente.params[k]; if (!p.def && o.def) { p.def = o.def; p.defCodigo = o.defCodigo; } });
          existente.nodo = f; existente.params = params;
          existente.minimo = Math.min(existente.minimo, minimo);
        }
        return existente;
      }
      var fn = { nombre: f.nombre, js: 'f_' + f.nombre.replace(/\W/g, '_') + '_' + lista.length, ret: ret, params: params, minimo: minimo, nodo: f };
      lista.push(fn);
      return fn;
    }

    /* =============================================== SENTENCIAS ===================================== */
    var CHEQUEO = 'if(++$c>$K){$c=0;yield 1;}';
    function cuerpoDe(s) {
      if (s.k === 'bloque') return sent(s);
      scopes.push({});
      var l = ['{'].concat(sent(s), ['}']);
      scopes.pop();
      return l;
    }
    function avisoCondicion(c, l, donde) {
      if (c.k === 'asig' && c.op === '=') avisar(l, 'En el ' + donde + ' hay un = (que guarda un valor). Para comparar se usa ==.', 'advertencia');
    }

    function sent(s) {
      var l, r, c, out;
      switch (s.k) {
        case 'bloque':
          scopes.push({});
          out = ['{'];
          s.cuerpo.forEach(function (x) { out = out.concat(sent(x)); });
          out.push('}');
          scopes.pop();
          return out;
        case 'vacio':
          if (s.sospechoso === 'if' || s.sospechoso === 'for') avisar(s.l, 'Hay un ; justo después del ' + s.sospechoso + ' (…): lo que sigue se ejecuta siempre. Quita ese punto y coma.', 'advertencia');
          return [];
        case 'expr': {
          var e = s.e;
          if (e.k === 'bin' && COMP[e.op]) avisar(s.l, 'Esta línea compara (' + e.op + ') pero no hace nada con el resultado. ¿Querías guardar un valor con =?', 'advertencia');
          r = ex(e);
          return ['$L=' + s.l + ';' + (r.t.k === 'void' || r.cond ? r.c : r.c) + ';'];
        }
        case 'var': return declaracion(s, false);
        case 'enum': registrarEnum(s); return [];
        case 'struct': registrarStruct(s); return [];
        case 'typedef': registrarTypedef(s); return [];
        case 'si':
          avisoCondicion(s.c, s.l, 'if');
          c = cond(ex(s.c), s.l);
          out = ['$L=' + s.l + ';if(' + c + ')'].concat(cuerpoDe(s.a));
          if (s.b) out = out.concat(['else'], cuerpoDe(s.b));
          return out;
        case 'mientras':
          avisoCondicion(s.c, s.l, 'while');
          ctx.bucles++;
          c = cond(ex(s.c), s.l);
          out = ['while(($L=' + s.l + ',' + c + ')){', CHEQUEO].concat(cuerpoDe(s.cuerpo), ['}']);
          ctx.bucles--;
          return out;
        case 'hacer':
          ctx.bucles++;
          out = ['do{', CHEQUEO].concat(cuerpoDe(s.cuerpo));
          avisoCondicion(s.c, s.l, 'while');
          c = cond(ex(s.c), s.l);
          out.push('}while(($L=' + s.l + ',' + c + '));');
          ctx.bucles--;
          return out;
        case 'para': {
          scopes.push({});
          var ini = '';
          if (s.ini) {
            if (Array.isArray(s.ini)) {
              var partes = [];
              s.ini.forEach(function (d) {
                if (d.k === 'enum') { registrarEnum(d); return; }
                declaracion(d, false).forEach(function (x) { partes.push(x.replace(/^\$L=\d+;/, '').replace(/;$/, '')); });
              });
              ini = partes.join(',');
            } else ini = ex(s.ini.e).c;
          }
          if (s.c) avisoCondicion(s.c, s.l, 'for');
          c = s.c ? '($L=' + s.l + ',' + cond(ex(s.c), s.l) + ')' : '';
          var paso = s.paso ? (function () { var rp = ex(s.paso); return rp.c; })() : '';
          ctx.bucles++;
          out = ['$L=' + s.l + ';for(' + ini + ';' + c + ';' + paso + '){', CHEQUEO].concat(cuerpoDe(s.cuerpo), ['}']);
          ctx.bucles--;
          scopes.pop();
          return out;
        }
        case 'segun': {
          r = ex(s.c);
          if (!esEnt(r.t)) fallar(s.l, 'switch solo funciona con números enteros, char o enum. Para comparar texto usa if (texto == "…").');
          var tp = promover(r.t);
          out = ['$L=' + s.l + ';switch(' + val(r) + '){'];
          scopes.push({});
          ctx.switches++;
          var vistos = {}, hayDef = false;
          s.cuerpo.cuerpo.forEach(function (x) {
            if (x.k === 'caso') {
              var v = aplicarCte(constDe(x.e, 'El valor de un case debe ser fijo: un número, un carácter como \'a\' o un nombre de enum.'), tp.k === 'int' ? E(tp.b, tp.u) : tp);
              if (vistos[v]) fallar(x.l, 'Ya hay otro case con el valor ' + v + ' en este switch.');
              vistos[v] = true;
              out.push('case ' + lit(v) + ':');
            } else if (x.k === 'defecto') {
              if (hayDef) fallar(x.l, 'Este switch ya tiene un default.');
              hayDef = true; out.push('default:');
            } else out = out.concat(sent(x));
          });
          ctx.switches--;
          scopes.pop();
          out.push('}');
          return out;
        }
        case 'caso': case 'defecto': fallar(s.l, (s.k === 'caso' ? 'case' : 'default') + ' solo puede ir dentro de un switch.');
        case 'romper':
          if (!ctx.bucles && !ctx.switches) fallar(s.l, 'break solo puede ir dentro de un ciclo (for, while) o de un switch.');
          return ['break;'];
        case 'continuar':
          if (!ctx.bucles) fallar(s.l, 'continue solo puede ir dentro de un ciclo (for, while, do).');
          return ['continue;'];
        case 'retornar': {
          if (ctx.fn && ctx.fn.ctor) { if (s.e) fallar(s.l, 'Un constructor no devuelve valores: usa return; solo.'); return ['$L=' + s.l + ';return $this;']; }
          var ret = ctx.fn ? ctx.fn.ret : tVoid;
          if (!s.e) {
            if (ret.k !== 'void') fallar(s.l, 'La función ' + ctx.fn.nombre + '() debe devolver un ' + nombreTipo(ret) + ': escribe return valor;');
            return ['$L=' + s.l + ';return;'];
          }
          r = ex(s.e);
          if (ret.k === 'void') { if (r.t.k !== 'void') fallar(s.l, 'La función ' + ctx.fn.nombre + '() es void: no devuelve nada, así que el return va solo (return;).'); return ['$L=' + s.l + ';' + r.c + ';return;']; }
          return ['$L=' + s.l + ';return ' + conv(r, ret, s.l, 'valor de regreso') + ';'];
        }
      }
      fallar(s.l, 'No entiendo esta instrucción.');
    }

    function registrarTypedef(d) {
      if (d.enumNodo) { typedefs[d.nombre] = enums[d.enumNodo.nombre || ('$enum' + d.enumNodo.l)].tipo; return; }
      if (d.structNodo) { typedefs[d.nombre] = estructuras[d.structNodo.nombre].tipo; return; }
      typedefs[d.nombre] = tipoDe(d.tipo, { punteros: d.tipo.punteros, dims: d.dims || [] }, d.l, false);
    }

    function ultimaEsReturn(b) {
      var u = b.cuerpo[b.cuerpo.length - 1];
      if (!u) return false;
      if (u.k === 'retornar') return true;
      if (u.k === 'si' && u.b) return ultimaEsReturn(u.a.k === 'bloque' ? u.a : { cuerpo: [u.a] }) && ultimaEsReturn(u.b.k === 'bloque' ? u.b : { cuerpo: [u.b] });
      if (u.k === 'mientras' && u.c.k === 'bool' && u.c.v) return true;
      if (u.k === 'para' && !u.c) return true;
      return false;
    }

    function emitirFuncion(fn) {
      var f = fn.nodo;
      ctx = { fn: fn, temps: 0, vars: [], bucles: 0, switches: 0, clase: fn.clase || null };
      scopes = [{}];
      var pjs = fn.params.map(function (p) {
        var js = nuevoNombre('p_', p.nombre);
        if (p.nombre[0] !== '$') declarar(p.nombre, { js: js, t: p.t, cte: p.cte && p.t.k !== 'arr', l: p.l, ref: p.ref }, p.l);
        return js;
      });
      var cuerpo = [];
      if (fn.ctor) (f.init || []).forEach(function (x) {   // lista de inicio: Led(int p) : pin(p) { … }
        var c = fn.clase.porNombre[x.campo], v;
        if (!c) fallar(x.l, fn.clase.nombre + ' no tiene el campo «' + x.campo + '».' + sugerencia(x.campo, Object.keys(fn.clase.porNombre)));
        var sc = c.t.k === 'struct' && estructuras[c.t.nombre].clase ? estructuras[c.t.nombre] : null;
        if (sc && sc.ctores.length) v = construir(sc, x.args, x.l);
        else { if (x.args.length !== 1) fallar(x.l, 'Escribe un solo valor para el campo: ' + x.campo + '(valor).'); v = conv(ex(x.args[0]), c.t, x.l, 'valor del campo ' + x.campo); }
        cuerpo.push('$L=' + x.l + ';$this.' + c.js + '=' + v + ';');
      });
      f.cuerpo.cuerpo.forEach(function (s) { cuerpo = cuerpo.concat(sent(s)); });
      if (fn.ctor) cuerpo.push('return $this;');
      else if (fn.ret.k !== 'void' && !ultimaEsReturn(f.cuerpo)) {
        avisar(f.fin || f.l, 'La función ' + fn.nombre + '() debe devolver un ' + nombreTipo(fn.ret) + ' con return al final (si no, en la placa devuelve basura).', 'advertencia');
        cuerpo.push('return ' + valorVacio(fn.ret === tString ? tString : fn.ret) + ';');
      }
      scopes = [];
      var cab = ['function* ' + fn.js + '(' + (fn.clase ? ['$this'].concat(pjs) : pjs).join(',') + '){'];
      if (ctx.vars.length) cab.push('var ' + ctx.vars.join(',') + ';');
      cab.push('if(++$d>' + DMAX + ')$R.profundo($L);', 'try{', CHEQUEO);
      return cab.concat(cuerpo, ['}finally{$d--;}', '}']);
    }

    /* ================================================ PROGRAMA ===================================== */
    var ctxInit = { fn: null, temps: 0, vars: [], bucles: 0, switches: 0 };
    ctx = ctxInit;
    var lineasInit = [];
    ast.decls.forEach(function (d) {
      switch (d.k) {
        case 'enum': registrarEnum(d); break;
        case 'struct': registrarStruct(d); break;
        case 'typedef': registrarTypedef(d); break;
        case 'func': registrarFuncion(d); break;
        case 'var':
          scopes = [];
          ctx = ctxInit;
          lineasInit = lineasInit.concat(declaracion(d, true));
          break;
      }
    });

    // setup() y loop() obligatorias
    ['setup', 'loop'].forEach(function (n) {
      var lista = funcs[n] || [], f = lista.filter(function (x) { return x.params.length === 0; })[0];
      if (!f || !f.nodo.cuerpo) {
        var parecido = Object.keys(funcs).filter(function (k) { return k.toLowerCase() === n; })[0];
        fallar(0, 'Falta la función ' + n + '(). Todo programa de Arduino necesita void setup() { … } y void loop() { … }.' + (parecido ? ' (Escribiste «' + parecido + '»: C++ distingue mayúsculas y minúsculas.)' : ''));
      }
      if (f.ret.k !== 'void') avisar(f.nodo.l, n + '() debe ser void.', 'advertencia');
    });

    var cuerposFunc = [], sinCuerpo = [];
    Object.keys(funcs).forEach(function (n) {
      funcs[n].forEach(function (fn) {
        if (!fn.nodo.cuerpo) { sinCuerpo.push(fn); cuerposFunc.push('function* ' + fn.js + '(){}'); return; }
        cuerposFunc = cuerposFunc.concat(emitirFuncion(fn));
      });
    });
    sinCuerpo.forEach(function (fn) {
      if (fn.usada) fallar(fn.nodo.l, 'La función ' + fn.nombre + '() se anunció aquí pero nunca se escribió su código { … }.');
    });
    // métodos y constructores de las clases
    Object.keys(estructuras).forEach(function (k) {
      var st = estructuras[k];
      if (!st.metodos) return;
      var todos = st.ctores.slice();
      Object.keys(st.metodos).forEach(function (m) { todos = todos.concat(st.metodos[m]); });
      todos.forEach(function (fn) {
        if (!fn.nodo.cuerpo) {
          if (fn.usada) fallar(fn.nodo.l, 'El ' + (fn.ctor ? 'constructor ' : 'método ') + st.nombre + '::' + fn.nombre + '() se anunció pero nunca se escribió su código { … }.');
          cuerposFunc.push('function* ' + fn.js + '($this){return $this;}');
          return;
        }
        cuerposFunc = cuerposFunc.concat(emitirFuncion(fn));
      });
    });
    var setupJs = funcs.setup.filter(function (x) { return x.params.length === 0; })[0].js;
    var loopJs = funcs.loop.filter(function (x) { return x.params.length === 0; })[0].js;
    var evento = funcs.serialEvent && funcs.serialEvent.filter(function (x) { return x.params.length === 0 && x.nodo.cuerpo; })[0];

    // memoria RAM (como el aviso del IDE de Arduino)
    if (P.avr) {
      var pct = Math.round(ram * 100 / P.ram);
      if (ram > P.ram) fallar(mayorGlobal.l || 0, 'El programa necesita ' + ram + ' bytes de RAM y ' + P.nombre + ' solo tiene ' + P.ram + '. Usa arreglos más pequeños, F("texto") para los textos fijos o una placa con más memoria.');
      if (pct >= 75) avisar(0, 'Las variables globales usan ' + ram + ' bytes (' + pct + ' %) de la RAM de ' + P.nombre + '. Con poca memoria la placa real puede fallar; usa F("texto") en los Serial.print.', 'advertencia');
    }

    var js = [
      '"use strict";',
      'var $L=0,$c=0,$d=0,$K=' + 1000 + ';',
      'var $h=$R.h,$F=$R.f,$N=$R.nuevo,$S=$R.S,$txt=$h.txt,$aT=$R.aT,$s8=$h.s8,$u8=$h.u8,$s16=$h.s16,$u16=$h.u16,$s32=$h.s32,$u32=$h.u32,$i64=$h.i64,$u64=$h.u64,$b=$h.b,$f32=Math.fround;',
      'function $get(a,i){if(i>=0&&i<a.length)return a[i];return $R.fuera(a,i,$L);}',
      'function $set(a,i,v){if(i>=0&&i<a.length)return(a[i]=v);$R.fuera(a,i,$L);return v;}',
      'function $div(a,b){if(b===0){$R.divCero($L);return -1;}return Math.trunc(a/b);}',
      'function $mod(a,b){if(b===0){$R.divCero($L);return a;}return a%b;}',
      'function* $todos(a,k){for(var i=0;i<a.length;i++){if(Array.isArray(a[i]))yield* $todos(a[i],k);else yield* k(a[i]);}return a;}'
    ];
    Object.keys(objetosUsados).forEach(function (n) { js.push('var o_' + n + '=$R.objeto(' + JSON.stringify(n) + ');'); });
    js = js.concat(fabricas, lineasGlobales, estaticas);
    js.push('function* $init(){');
    if (ctxInit.vars.length) js.push('var ' + ctxInit.vars.join(',') + ';');
    js = js.concat(lineasInit, ['}'], cuerposFunc);
    js.push('return{main:function*(){yield* $init();yield* ' + setupJs + '();for(;;){yield* ' + loopJs + '();' +
      (evento && objetosUsados.Serial ? 'if(o_Serial.available()>0)yield* ' + evento.js + '();' : '') + CHEQUEO + '}},' +
      'L:function(v){if(v!==undefined)$L=v;return $L;},cnt:function(v){if(v!==undefined)$c=v;return $c;}};');
    var texto = js.join('\n');
    var fabrica;
    try { fabrica = new Function('$R', texto); }
    catch (err) {
      if (w.console) console.error('[lab] código generado inválido', err, texto);
      fallar(0, 'Error interno del simulador al preparar tu código (' + err.message + '). Avísale al autor del laboratorio con este código.');
    }
    return { fabrica: fabrica, ram: ram, js: texto };
  }
})(window);
