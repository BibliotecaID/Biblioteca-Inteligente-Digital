/* =====================================================================================================
   ARDUINO · SINTAXIS (de tokens a un árbol del programa)
   -----------------------------------------------------------------------------------------------------
   Analizador descendente recursivo para el subconjunto de C/C++ que usa Arduino:
   declaraciones globales y locales (const, static, volatile, unsigned, long…), arreglos de 1 y 2
   dimensiones con inicializadores, funciones con parámetros, valores por defecto y prototipos, enum
   (también enum class y typedef enum), typedef sencillos, objetos de librería (Servo s; lcd(0x27,16,2)),
   if / else, while, do-while, for, switch / case / default, break, continue, return y todas las
   expresiones de C (precedencia completa, casts, sizeof, ternario, coma).
   Nodo: { k: tipo de nodo, l: línea, … }. Errores: A.fallar(línea, mensaje en español).
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, A = LAB.arduino, fallar = A.fallar;

  var BASE = {
    'void': 1, 'char': 1, 'short': 1, 'int': 1, 'long': 1, 'float': 1, 'double': 1, 'bool': 1, 'boolean': 1, 'signed': 1, 'unsigned': 1,
    'byte': 1, 'word': 1, 'String': 1, 'size_t': 1, 'auto': 1,
    'int8_t': 1, 'uint8_t': 1, 'int16_t': 1, 'uint16_t': 1, 'int32_t': 1, 'uint32_t': 1, 'int64_t': 1, 'uint64_t': 1
  };
  var CALIFICADORES = { 'const': 1, 'constexpr': 1, 'static': 1, 'volatile': 1, 'extern': 1, 'inline': 1, 'register': 1, 'PROGMEM': 1, 'unsigned': 1, 'signed': 1, 'long': 1, 'short': 1 };
  var ASIG = { '=': 1, '+=': 1, '-=': 1, '*=': 1, '/=': 1, '%=': 1, '&=': 1, '|=': 1, '^=': 1, '<<=': 1, '>>=': 1 };
  var PREC = { '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '<': 7, '>': 7, '<=': 7, '>=': 7, '<<': 8, '>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10 };
  var PALABRAS = { 'if': 1, 'else': 1, 'while': 1, 'do': 1, 'for': 1, 'switch': 1, 'case': 1, 'default': 1, 'break': 1, 'continue': 1, 'return': 1, 'goto': 1, 'sizeof': 1, 'typedef': 1, 'enum': 1, 'struct': 1, 'class': 1, 'union': 1, 'true': 1, 'false': 1 };
  // tablas sin prototipo: un nombre como toString o constructor no debe parecer palabra reservada
  function sinProto(o) { var x = Object.create(null); for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) x[k] = o[k]; return x; }
  BASE = sinProto(BASE); CALIFICADORES = sinProto(CALIFICADORES); ASIG = sinProto(ASIG); PREC = sinProto(PREC); PALABRAS = sinProto(PALABRAS);

  /**
   * tokens: salida del preprocesador. clases: { Nombre: true } tipos de librería conocidos.
   * Devuelve { decls: [...] }.
   */
  A.analizar = function (tokens, clases) {
    var p = 0, tipos = Object.create(null), llaves = [];   // tipos: typedef y enum del usuario · llaves: líneas de { abiertas
    var clasesUsuario = Object.create(null);               // clases (y struct con métodos) del programa
    clases = sinProto(clases || {});
    var anonimos = 0;   // struct sin nombre: cada uno con nombre interno propio (las librerías tienen varios en la misma línea)

    function ver(k) { return tokens[p + (k || 0)] || tokens[tokens.length - 1]; }
    function sig() { return tokens[p++] || tokens[tokens.length - 1]; }
    function es(v, k) { var t = ver(k); return t.t === 'op' && t.v === v; }
    function esId(v, k) { var t = ver(k); return t.t === 'id' && (v == null || t.v === v); }
    function lineaPrev() { return (tokens[p - 1] || ver()).l; }
    function mostrar(t) { return t.t === 'fin' ? 'el final del programa' : '«' + (t.raw || t.v) + '»'; }
    function espera(v, msg) {
      if (es(v)) return sig();
      if (v === ';') fallar(lineaPrev(), msg || 'Falta un punto y coma (;) al final de esta línea.');
      fallar(ver().l, msg || ('Se esperaba «' + v + '» y encontré ' + mostrar(ver()) + '.'));
    }
    function esperaId(msg) {
      var t = ver();
      if (t.t !== 'id' || PALABRAS[t.v]) fallar(t.l, msg || ('Se esperaba un nombre y encontré ' + mostrar(t) + '.'));
      return sig().v;
    }

    function esNombreTipo(v) { return !!(BASE[v] || tipos[v] || clases[v]); }
    /** ¿Empieza una declaración aquí? (tipo seguido de un nombre, *, & o calificador) */
    function esInicioDeclaracion() {
      var t = ver();
      if (t.t !== 'id') return false;
      if (CALIFICADORES[t.v] || t.v === 'enum' || t.v === 'struct' || t.v === 'class' || t.v === 'union') return true;
      if (!esNombreTipo(t.v)) return false;
      var t2 = ver(1);
      if (clasesUsuario[t.v] && t2.t === 'op' && t2.v === '::' && (es('~', 2) || (ver(2).t === 'id' && ver(2).v === t.v))) return true;   // Motor::Motor(…) { … }
      if (t2.t === 'op' && (t2.v === '(' || t2.v === '::' || t2.v === '.')) return false;   // String(x)… , Estado::A
      return true;
    }

    /* ------------------------------------------------ tipos ----------------------------------------- */
    function leerTipo(opcional) {
      var t = { base: null, signo: null, largo: 0, corto: false, cte: false, estatico: false, volatil: false, l: ver().l };
      var visto = false;
      for (;;) {
        var tk = ver();
        if (tk.t !== 'id') break;
        var v = tk.v;
        if (v === 'const' || v === 'constexpr') t.cte = true;
        else if (v === 'static') t.estatico = true;
        else if (v === 'volatile') t.volatil = true;
        else if (v === 'PROGMEM') t.flash = true;
        else if (v === 'extern' || v === 'inline' || v === 'register') { /* sin efecto en el simulador */ }
        else if (v === 'unsigned' || v === 'signed') { t.signo = v; visto = true; }
        else if (v === 'long') { t.largo++; visto = true; }
        else if (v === 'short') { t.corto = true; visto = true; }
        else if (v === 'union') fallar(tk.l, '«union» no está disponible en el simulador: usa un struct.');
        else if (v === 'struct') {
          sig();
          var ns = esperaId('Después de struct va el nombre del struct.');
          if (!tipos[ns]) fallar(tk.l, 'El struct «' + ns + '» no está declarado (o se declara más abajo).');
          t.base = ns; visto = true; continue;
        }
        else if (v === 'class') {
          sig();
          var nc = esperaId('Después de class va el nombre de la clase.');
          if (!tipos[nc]) fallar(tk.l, 'La clase «' + nc + '» no está declarada (o se declara más abajo).');
          t.base = nc; visto = true; continue;
        }
        else if (v === 'enum') {
          sig();
          var nom = esperaId('Después de enum va el nombre del enum.');
          if (!tipos[nom]) fallar(tk.l, 'El enum «' + nom + '» no está declarado.');
          t.base = nom; visto = true; continue;
        } else if (!t.base && esNombreTipo(v) && (!visto || v === 'int' || v === 'char' || v === 'double')) { t.base = v; visto = true; }
        else break;
        sig();
      }
      if (!visto) { if (opcional) return null; fallar(ver().l, 'Se esperaba un tipo (int, float, String…) y encontré ' + mostrar(ver()) + '.'); }
      if (!t.base) t.base = 'int';
      if (es('<')) fallar(ver().l, 'Las plantillas (<…>) no están disponibles en el simulador.');
      return t;
    }

    function leerDeclarador(sinNombre) {
      var d = { punteros: 0, ref: false, nombre: null, dims: [], l: ver().l };
      while (es('*') || es('&') || es('&&')) {
        var o = sig().v;
        if (o === '*') d.punteros++; else d.ref = true;
        while (esId('const')) { sig(); d.ptrCte = true; }
      }
      if (sinNombre && !esId()) return d;
      d.l = ver().l;
      d.nombre = esperaId('Falta el nombre de la variable.');
      if (es('::')) {
        // método escrito fuera de su clase: void Led::encender() { … }
        if (!clasesUsuario[d.nombre]) fallar(ver().l, '«' + d.nombre + '::» no es una clase de tu programa. Los namespaces (::) no están disponibles; :: sirve para escribir los métodos de una clase fuera de ella.');
        sig();
        d.clase = d.nombre;
        d.nombre = esperaId('Después de ' + d.clase + ':: va el nombre del método.');
      }
      while (es('[')) {
        sig();
        d.dims.push(es(']') ? null : expresion());
        espera(']', 'Falta ] para cerrar el tamaño del arreglo.');
      }
      return d;
    }

    /** Tipo sin nombre, para casts y sizeof: (unsigned long), (char*)… */
    function leerTipoAbstracto() {
      var t = leerTipo();
      var d = leerDeclarador(true);
      t.punteros = d.punteros; t.ref = d.ref;
      return t;
    }

    function esCast() {
      // ( tipo [*…] )  seguido de algo que no sea un operador binario
      if (!es('(')) return false;
      var t = ver(1);
      if (t.t !== 'id' || !(esNombreTipo(t.v) || CALIFICADORES[t.v])) return false;
      if (ver(2).t === 'op' && (ver(2).v === '(' || ver(2).v === '::' || ver(2).v === '.')) return false;
      var k = 1;
      while (ver(k).t === 'id' && (esNombreTipo(ver(k).v) || CALIFICADORES[ver(k).v])) k++;
      while (ver(k).t === 'op' && (ver(k).v === '*' || ver(k).v === '&')) k++;
      return ver(k).t === 'op' && ver(k).v === ')';
    }

    /* ---------------------------------------------- expresiones ------------------------------------- */
    function expresion() {
      var e = asignacion();
      while (es(',')) { var l = sig().l; e = { k: 'coma', a: e, b: asignacion(), l: l }; }
      return e;
    }
    function asignacion() {
      var e = ternario();
      var t = ver();
      if (t.t === 'op' && ASIG[t.v]) { sig(); return { k: 'asig', op: t.v, a: e, b: asignacion(), l: t.l }; }
      return e;
    }
    function ternario() {
      var c = binario(1);
      if (es('?')) {
        var l = sig().l, a = expresion();
        espera(':', 'Falta : en el operador ternario (condición ? a : b).');
        return { k: 'tern', c: c, a: a, b: asignacion(), l: l };
      }
      return c;
    }
    function binario(min) {
      var a = unario();
      for (;;) {
        var t = ver();
        if (t.t !== 'op' || !PREC[t.v] || PREC[t.v] < min) return a;
        sig();
        a = { k: 'bin', op: t.v, a: a, b: binario(PREC[t.v] + 1), l: t.l };
      }
    }
    function unario() {
      var t = ver();
      if (t.t === 'op') {
        if (t.v === '++' || t.v === '--') { sig(); return { k: 'pre', op: t.v, a: unario(), l: t.l }; }
        if (t.v === '-' || t.v === '+' || t.v === '!' || t.v === '~') { sig(); return { k: 'un', op: t.v, a: unario(), l: t.l }; }
        if (t.v === '&') { sig(); return { k: 'dir', a: unario(), l: t.l }; }
        if (t.v === '*') { sig(); return { k: 'deref', a: unario(), l: t.l }; }
        if (t.v === '(' && esCast()) { sig(); var tc = leerTipoAbstracto(); espera(')'); return { k: 'cast', tipo: tc, a: unario(), l: t.l }; }
      }
      if (t.t === 'id' && t.v === 'sizeof') {
        sig();
        if (es('(') && ver(1).t === 'id' && (esNombreTipo(ver(1).v) || CALIFICADORES[ver(1).v]) && !(ver(2).t === 'op' && (ver(2).v === '[' || ver(2).v === '.'))) {
          sig(); var ts = leerTipoAbstracto(); espera(')');
          return { k: 'sizeof', tipo: ts, l: t.l };
        }
        return { k: 'sizeof', e: unario(), l: t.l };
      }
      if (t.t === 'id' && (t.v === 'new' || t.v === 'delete')) fallar(t.l, '«' + t.v + '» (memoria dinámica) no está disponible en el simulador.');
      return postfijo(primario());
    }
    function postfijo(e) {
      for (;;) {
        var t = ver();
        if (t.t !== 'op') return e;
        if (t.v === '[') { sig(); var i = expresion(); espera(']', 'Falta ] para cerrar el índice.'); e = { k: 'indice', a: e, i: i, l: t.l }; continue; }
        if (t.v === '(') { sig(); e = { k: 'llamada', f: e, args: argumentos(), l: t.l }; continue; }
        if (t.v === '.' || t.v === '->') { sig(); e = { k: 'miembro', a: e, n: esperaId('Después de «' + t.v + '» va el nombre de un método o campo.'), flecha: t.v === '->', l: t.l }; continue; }
        if (t.v === '++' || t.v === '--') { sig(); e = { k: 'post', op: t.v, a: e, l: t.l }; continue; }
        return e;
      }
    }
    function argumentos() {
      var args = [];
      if (es(')')) { sig(); return args; }
      for (;;) {
        args.push(asignacion());
        if (es(',')) { sig(); continue; }
        espera(')', 'Falta ) para cerrar los paréntesis de la llamada (o falta una coma entre los valores).');
        return args;
      }
    }
    function primario() {
      var t = sig();
      switch (t.t) {
        case 'num': return { k: 'num', v: t.v, flot: t.flot, suf: t.suf || '', base: t.base, l: t.l };
        case 'chr': return { k: 'chr', v: t.v, l: t.l };
        case 'str': return { k: 'str', v: t.v, l: t.l };
        case 'id': {
          if (t.v === 'true' || t.v === 'false') return { k: 'bool', v: t.v === 'true' ? 1 : 0, l: t.l };
          if (t.v === 'nullptr' || t.v === 'NULL') return { k: 'num', v: 0, flot: false, suf: '', base: 10, l: t.l, nulo: true };
          if (t.v === 'static_cast' || t.v === 'reinterpret_cast' || t.v === 'const_cast' || t.v === 'dynamic_cast') {
            espera('<', 'Escribe ' + t.v + '<tipo>(valor).');
            var tc = leerTipoAbstracto();
            espera('>', 'Falta > en ' + t.v + '<tipo>.');
            espera('(');
            var a = expresion();
            espera(')');
            return { k: 'cast', tipo: tc, a: a, l: t.l };
          }
          if (PALABRAS[t.v] && t.v !== 'sizeof') fallar(t.l, '«' + t.v + '» no puede ir aquí.');
          if (es('::')) {
            sig();
            if (t.v === 'std') fallar(t.l, 'La biblioteca estándar de C++ (std::) no está disponible en el simulador.');
            return { k: 'ambito', a: t.v, n: esperaId('Después de :: va un nombre.'), l: t.l };
          }
          // conversión estilo función: int(x), byte(x), float(x)…
          if (BASE[t.v] && t.v !== 'String' && t.v !== 'auto' && es('(')) {
            sig(); var x = expresion(); espera(')');
            return { k: 'cast', tipo: { base: t.v, signo: null, largo: 0, corto: false, l: t.l }, a: x, l: t.l };
          }
          return { k: 'id', n: t.v, l: t.l };
        }
        case 'op':
          if (t.v === '(') { var e = expresion(); espera(')', 'Falta ) para cerrar el paréntesis.'); return e; }
          if (t.v === '{') { p--; return lista(); }
          if (t.v === '[') fallar(t.l, 'Las funciones lambda no están disponibles en el simulador.');
          break;
      }
      fallar(t.l, t.t === 'fin' ? 'El programa terminó antes de tiempo: revisa que no falte cerrar una llave } o un paréntesis ).' : 'No esperaba ' + mostrar(t) + ' aquí.');
    }
    function lista() {
      var l = espera('{').l, items = [];
      while (!es('}')) {
        if (es('.') && ver(1).t === 'id' && es('=', 2)) {   // valor con nombre: { .x = 1, .y = 2 }
          var dl = sig().l, campo = sig().v; sig();
          items.push({ k: 'designado', campo: campo, e: es('{') ? lista() : asignacion(), l: dl });
        } else items.push(es('{') ? lista() : asignacion());
        if (es(',')) { sig(); continue; }
        if (!es('}')) fallar(ver().l, 'Falta una coma o la llave } en la lista de valores.');
      }
      sig();
      return { k: 'lista', items: items, l: l };
    }

    /* ---------------------------------------------- declaraciones ----------------------------------- */
    function inicializador() {
      if (es('{')) return lista();
      return asignacion();
    }

    /** Declaradores después del tipo: a = 1, b[3] = {…}, c; */
    function restoVariable(tipo, primero, local) {
      var items = [], d = primero;
      for (;;) {
        var it = { nombre: d.nombre, dims: d.dims, punteros: d.punteros, ref: d.ref, l: d.l, init: null, args: null };
        while (esId('PROGMEM')) { sig(); tipo.flash = true; }
        if (es('=')) { sig(); it.init = inicializador(); }
        else if (es('(')) { sig(); it.args = argumentos(); }
        else if (es('{')) { it.init = lista(); }
        items.push(it);
        if (es(',')) { sig(); d = leerDeclarador(); continue; }
        espera(';');
        return { k: 'var', tipo: tipo, items: items, local: !!local, l: tipo.l };
      }
    }

    function parametros() {
      var ps = [];
      espera('(');
      if (es(')')) { sig(); return ps; }
      if (esId('void') && es(')', 1)) { sig(); sig(); return ps; }
      for (;;) {
        if (es('...')) fallar(ver().l, 'Las funciones con número variable de parámetros (...) no están disponibles.');
        var t = leerTipo();
        var d = leerDeclarador(true);
        var par = { tipo: t, nombre: d.nombre, punteros: d.punteros, ref: d.ref, dims: d.dims, l: d.l || t.l, def: null };
        if (es('=')) { sig(); par.def = asignacion(); }
        ps.push(par);
        if (es(',')) { sig(); continue; }
        espera(')', 'Falta ) para cerrar la lista de parámetros.');
        return ps;
      }
    }

    function pareceParametros() {
      // después de "Tipo nombre(" : ¿parámetros de función o argumentos de un constructor?
      var t = ver(1);
      if (t.t === 'op' && t.v === ')') return true;
      if (t.t === 'id' && ver(2).t === 'op' && ver(2).v === '::') return false;   // AccelStepper s(AccelStepper::DRIVER, 2, 3)
      return t.t === 'id' && (esNombreTipo(t.v) || CALIFICADORES[t.v] || t.v === 'void');
    }

    function enumDef() {
      var l = sig().l, clase = false;   // enum
      if (esId('class') || esId('struct')) { sig(); clase = true; }
      var nombre = esId() && !es('{') ? sig().v : null;
      if (es(':')) { sig(); leerTipo(); }
      espera('{', 'Falta { para la lista del enum.');
      var valores = [];
      while (!es('}')) {
        var vl = ver().l, n = esperaId('En un enum van nombres separados por comas.');
        var e = null;
        if (es('=')) { sig(); e = ternario(); }
        valores.push({ nombre: n, e: e, l: vl });
        if (es(',')) { sig(); continue; }
        if (!es('}')) fallar(ver().l, 'Falta una coma o la llave } en el enum.');
      }
      sig();
      if (nombre) tipos[nombre] = true;
      return { k: 'enum', nombre: nombre, valores: valores, clase: clase, l: l };
    }

    var VOID = function (l) { return { base: 'void', signo: null, largo: 0, corto: false, l: l }; };
    /** Lista de inicio de un constructor: Led(int p) : pin(p), encendido(false) { … } */
    function listaIni() {
      var l = [];
      if (!es(':')) return l;
      sig();
      for (;;) {
        var lt = ver().l, n = esperaId('En la lista de inicio del constructor van campos con su valor: pin(p), estado(0).');
        espera('(', 'Escribe el valor del campo entre paréntesis: ' + n + '(valor).');
        l.push({ campo: n, args: argumentos(), l: lt });
        if (es(',')) { sig(); continue; }
        return l;
      }
    }
    function sinPalabrasDeClase() {
      var t = ver();
      if (t.t !== 'id') return;
      if (t.v === 'virtual') fallar(t.l, 'Los métodos virtuales (virtual) no están disponibles: el simulador acepta clases sin herencia.');
      if (t.v === 'friend') fallar(t.l, '«friend» no está disponible en el simulador.');
      if (t.v === 'static') fallar(t.l, 'Los miembros static de una clase no están disponibles en el simulador: usa una variable o función global.');
      if (t.v === 'operator' || (ver(1).t === 'id' && ver(1).v === 'operator')) fallar(t.l, 'Sobrecargar operadores (operator) no está disponible: escribe un método con nombre, como sumar(…).');
      if (t.v === 'template') fallar(t.l, 'Las plantillas (template) no están disponibles en el simulador.');
    }

    /** struct o class Nombre { campos, constructores y métodos } — devuelve el nodo. */
    function structDef() {
      var tk = sig(), l = tk.l, esClase = tk.v === 'class';
      var nombre = esId() && !es('{') ? sig().v : null;
      if (nombre && es(';')) return { k: 'struct', nombre: nombre, campos: null, clase: esClase, l: l };   // solo se anuncia
      if (nombre) { tipos[nombre] = true; if (esClase) clasesUsuario[nombre] = true; }
      if (es(':')) fallar(ver().l, 'La herencia (' + tk.v + ' ' + (nombre || '') + ' : public …) no está disponible en el simulador: escribe la clase completa, sin heredar de otra.');
      espera('{', 'Falta { para el cuerpo del ' + tk.v + '.');
      var campos = [], metodos = [], enumsDentro = [], acceso = esClase ? 'private' : 'public';
      function conMetodos(lm) {
        if (!nombre) fallar(lm, 'Un ' + tk.v + ' con métodos necesita nombre: ' + tk.v + ' Nombre { … };');
        clasesUsuario[nombre] = true;
      }
      llaves.push(l);
      while (!es('}')) {
        if (ver().t === 'fin') fallar(l, 'Falta cerrar con } el ' + tk.v + ' que abre en esta línea.');
        if (es(';')) { sig(); continue; }
        if (esId('public') || esId('private') || esId('protected')) {
          acceso = sig().v === 'public' ? 'public' : 'private';
          espera(':', 'Después de ' + acceso + ' van dos puntos, por ejemplo public:');
          continue;
        }
        sinPalabrasDeClase();
        if (esId('enum') && (es('{', 1) || es('{', 2) || esId('class', 1))) {   // enum dentro de la clase
          enumsDentro.push(enumDef());
          if (es(';')) sig(); else fallar(ver().l, 'Después de la } del enum va punto y coma.');
          continue;
        }
        if (es('~')) {   // destructor: no hace falta en el simulador (no hay memoria dinámica)
          sig(); esperaId('Después de ~ va el nombre de la clase.'); parametros();
          if (es('{')) bloque(); else espera(';');
          continue;
        }
        if (nombre && esId(nombre) && es('(', 1)) {   // constructor
          var lc = sig().l;
          conMetodos(lc);
          var ps = parametros(), ini = listaIni(), cu = null;
          if (es('{')) cu = bloque(); else espera(';', 'Después del constructor va { con su código } o ; si lo escribes fuera de la clase.');
          metodos.push({ k: 'func', ctor: true, tipo: VOID(lc), nombre: nombre, clase: nombre, params: ps, init: ini, cuerpo: cu, acceso: acceso, l: lc, fin: lineaPrev() });
          continue;
        }
        var tc = leerTipo(), dc = leerDeclarador();
        if (es('(')) {   // método
          conMetodos(dc.l);
          var ps2 = parametros();
          while (esId('const') || esId('override') || esId('noexcept')) sig();
          var cu2 = null;
          if (es('=')) fallar(ver().l, 'Los métodos virtuales puros (= 0) no están disponibles en el simulador.');
          if (es('{')) cu2 = bloque(); else espera(';', 'Después del método va { con su código } o ; si lo escribes fuera de la clase.');
          metodos.push({ k: 'func', tipo: tc, punteros: dc.punteros, ref: dc.ref, nombre: dc.nombre, clase: nombre, params: ps2, cuerpo: cu2, acceso: acceso, l: dc.l, fin: lineaPrev() });
          continue;
        }
        if (dc.nombre === nombre) fallar(dc.l, 'Un campo no puede llamarse igual que su ' + tk.v + '.');
        var items = [];
        for (;;) {
          var it = { nombre: dc.nombre, dims: dc.dims, punteros: dc.punteros, ref: dc.ref, l: dc.l, init: null };
          if (es('=') || es('{')) { if (es('=')) sig(); it.init = inicializador(); }
          items.push(it);
          if (es(',')) { sig(); dc = leerDeclarador(); continue; }
          espera(';');
          break;
        }
        campos.push({ tipo: tc, items: items, acceso: acceso });
      }
      llaves.pop();
      sig();
      return { k: 'struct', nombre: nombre, campos: campos, metodos: metodos, enums: enumsDentro, clase: esClase, l: l };
    }

    function declaracion(local) {
      // constructor o destructor escrito fuera de la clase: Led::Led(int p) : pin(p) { … }
      if (ver().t === 'id' && clasesUsuario[ver().v] && es('::', 1)) {
        var cn = ver().v, lc3 = ver().l;
        if (es('~', 2)) { sig(); sig(); sig(); esperaId(); parametros(); bloque(); return []; }
        if (ver(2).t === 'id' && ver(2).v === cn && es('(', 3)) {
          if (local) fallar(lc3, 'El constructor ' + cn + '::' + cn + '() se escribe fuera de las funciones.');
          sig(); sig(); sig();
          var ps3 = parametros(), ini3 = listaIni();
          if (!es('{')) fallar(ver().l, 'Después del constructor va { con su código }.');
          var cu3 = bloque();
          return [{ k: 'func', ctor: true, tipo: VOID(lc3), nombre: cn, clase: cn, params: ps3, init: ini3, cuerpo: cu3, l: lc3, fin: lineaPrev() }];
        }
      }
      // struct o class Nombre { … } [variables];
      if ((esId('struct') || esId('class')) && (es('{', 1) || es('{', 2) || es(':', 2) || (ver(1).t === 'id' && es(';', 2)))) {
        if (local && esId('class')) fallar(ver().l, 'Las clases se declaran fuera de las funciones (arriba de setup()).');
        var sd = structDef();
        if (!sd.campos || es(';')) { if (es(';')) sig(); return sd.campos ? [sd] : []; }
        if (!sd.nombre) { sd.nombre = '$struct' + sd.l + '_' + (++anonimos); tipos[sd.nombre] = true; }
        var ts = { base: sd.nombre, signo: null, largo: 0, corto: false, l: sd.l };
        return [sd, restoVariable(ts, leerDeclarador(), local)];
      }
      // enum Nombre { … } [variables];
      if (esId('enum') && (es('{', 1) || es('{', 2) || es(':', 2) || esId('class', 1) || esId('struct', 1))) {
        var en = enumDef();
        if (es(';')) { sig(); return [en]; }
        var tipo = { base: en.nombre || 'int', signo: null, largo: 0, corto: false, l: en.l };
        return [en, restoVariable(tipo, leerDeclarador(), local)];
      }
      var t = leerTipo();
      if (es(';')) { sig(); return []; }
      var d = leerDeclarador();
      var deClase = clases[t.base] || clasesUsuario[t.base];   // Led rojo(13); crea un objeto, no anuncia una función
      if (!local && es('(') && (pareceParametros() || !deClase)) {
        var ps = parametros();
        while (esId('const') || esId('override') || esId('noexcept')) sig();
        var f = { k: 'func', tipo: t, punteros: d.punteros, ref: d.ref, nombre: d.nombre, clase: d.clase, params: ps, cuerpo: null, l: d.l };
        if (es(';')) { sig(); return [f]; }   // prototipo
        if (!es('{')) fallar(ver().l, 'Después de los paréntesis de la función ' + d.nombre + '() va { con su código, o ; si solo la anuncias.');
        f.cuerpo = bloque();
        f.fin = lineaPrev();
        return [f];
      }
      if (local && es('(') && pareceParametros() && !deClase) {
        // casi siempre es una } que falta: se señala la llave que quedó abierta
        var abierta = llaves.length ? llaves[llaves.length - 1] : d.l;
        fallar(abierta, 'Falta cerrar con } la llave { de esta línea: por eso la función ' + d.nombre + '() de la línea ' + d.l + ' quedó dentro de otra función.');
      }
      return [restoVariable(t, d, local)];
    }

    function typedefDecl() {
      var l = sig().l;   // typedef
      if (esId('enum')) {
        var en = enumDef();
        var alias = esperaId('Falta el nombre del typedef.');
        espera(';');
        tipos[alias] = true;
        return [en, { k: 'typedef', nombre: alias, tipo: { base: en.nombre || ('$enum' + l), enumAnon: !en.nombre, signo: null, largo: 0, corto: false, l: l }, enumNodo: en, l: l }];
      }
      if (esId('struct') && (es('{', 1) || es('{', 2))) {
        var sd = structDef();
        var alias2 = esperaId('Falta el nombre del typedef.');
        espera(';');
        if (!sd.nombre) sd.nombre = '$struct' + sd.l + '_' + (++anonimos);
        tipos[alias2] = true;
        return [sd, { k: 'typedef', nombre: alias2, structNodo: sd, l: l }];
      }
      if (esId('union')) fallar(l, '«union» no está disponible en el simulador: usa un struct.');
      var t = leerTipo();
      var d = leerDeclarador();
      if (es('(')) fallar(l, 'Los typedef de funciones no están disponibles en el simulador.');
      espera(';');
      t.punteros = d.punteros;
      tipos[d.nombre] = true;
      return [{ k: 'typedef', nombre: d.nombre, tipo: t, dims: d.dims, l: l }];
    }

    /* ------------------------------------------------ sentencias ------------------------------------ */
    function bloque() {
      var l = espera('{').l, cuerpo = [];
      llaves.push(l);
      while (!es('}')) {
        if (ver().t === 'fin') fallar(l, 'Falta cerrar con } la llave { que abre en esta línea.');
        Array.prototype.push.apply(cuerpo, sentencia());
      }
      llaves.pop();
      var fin = sig().l;
      return { k: 'bloque', cuerpo: cuerpo, l: l, fin: fin };
    }

    function condicion(nombre) {
      espera('(', 'Después de ' + nombre + ' va la condición entre paréntesis.');
      var c = expresion();
      espera(')', 'Falta ) para cerrar la condición del ' + nombre + '.');
      return c;
    }

    function cuerpoDe(nombre) {
      if (es(';')) return { k: 'vacio', l: ver().l, sospechoso: nombre };
      var s = sentencia();
      return s.length === 1 ? s[0] : { k: 'bloque', cuerpo: s, l: s[0] ? s[0].l : ver().l };
    }

    /** Devuelve una lista (una declaración puede producir varios nodos). */
    function sentencia() {
      var t = ver();
      if (es('{')) return [bloque()];
      if (es(';')) { sig(); return [{ k: 'vacio', l: t.l }]; }
      if (t.t === 'id') {
        switch (t.v) {
          case 'if': {
            sig();
            var c = condicion('if');
            var si = cuerpoDe('if'), no = null;
            if (si.k === 'vacio' && si.sospechoso) sig();
            if (esId('else')) { sig(); no = cuerpoDe('else'); if (no.k === 'vacio' && no.sospechoso) sig(); }
            return [{ k: 'si', c: c, a: si, b: no, l: t.l }];
          }
          case 'else': fallar(t.l, 'Hay un else sin su if (revisa las llaves y que no haya un ; después del if).');
          case 'while': {
            sig();
            var cw = condicion('while');
            var cu = cuerpoDe('while');
            if (cu.k === 'vacio' && cu.sospechoso) sig();
            return [{ k: 'mientras', c: cw, cuerpo: cu, l: t.l }];
          }
          case 'do': {
            sig();
            var cd = cuerpoDe('do');
            if (cd.k === 'vacio' && cd.sospechoso) sig();
            if (!esId('while')) fallar(ver().l, 'Después del do { … } va while (condición);');
            sig();
            var cond = condicion('while');
            espera(';');
            return [{ k: 'hacer', c: cond, cuerpo: cd, l: t.l }];
          }
          case 'for': {
            sig();
            espera('(', 'Después de for va ( inicio; condición; paso ).');
            var ini = null;
            if (es(';')) sig();
            else if (esInicioDeclaracion()) ini = declaracion(true);
            else { ini = { k: 'expr', e: expresion(), l: t.l }; espera(';', 'En el for van dos punto y coma: for (inicio; condición; paso).'); }
            var cf = es(';') ? null : expresion();
            espera(';', 'En el for van dos punto y coma: for (inicio; condición; paso).');
            var paso = es(')') ? null : expresion();
            espera(')', 'Falta ) para cerrar el for.');
            var cuf = cuerpoDe('for');
            if (cuf.k === 'vacio' && cuf.sospechoso) sig();
            return [{ k: 'para', ini: ini, c: cf, paso: paso, cuerpo: cuf, l: t.l }];
          }
          case 'switch': {
            sig();
            var cs = condicion('switch');
            if (!es('{')) fallar(ver().l, 'Después del switch (…) van llaves { } con los case.');
            return [{ k: 'segun', c: cs, cuerpo: bloque(), l: t.l }];
          }
          case 'case': {
            sig();
            var ce = ternario();
            if (es('...')) fallar(ver().l, 'Los rangos en case (case 1 ... 5) no están disponibles: escribe un case por valor.');
            espera(':', 'Después del valor del case van dos puntos (:).');
            return [{ k: 'caso', e: ce, l: t.l }];
          }
          case 'default': sig(); espera(':', 'Después de default van dos puntos (:).'); return [{ k: 'defecto', l: t.l }];
          case 'break': sig(); espera(';'); return [{ k: 'romper', l: t.l }];
          case 'continue': sig(); espera(';'); return [{ k: 'continuar', l: t.l }];
          case 'return': {
            sig();
            var re = es(';') ? null : expresion();
            espera(';');
            return [{ k: 'retornar', e: re, l: t.l }];
          }
          case 'goto': fallar(t.l, 'goto no está disponible en el simulador: usa while, for o funciones.');
          case 'typedef': return typedefDecl();
          case 'asm': case '__asm__': case '__asm': fallar(t.l, 'El código ensamblador (asm) no está disponible en el simulador.');
        }
        if (ver(1).t === 'op' && ver(1).v === ':' && !PALABRAS[t.v]) fallar(t.l, 'Las etiquetas (nombre:) no están disponibles en el simulador.');
      }
      if (esInicioDeclaracion()) return declaracion(true);
      var e = expresion();
      espera(';');
      return [{ k: 'expr', e: e, l: t.l }];
    }

    /* ------------------------------------------------- programa ------------------------------------- */
    var decls = [];
    while (ver().t !== 'fin') {
      var t = ver();
      if (es(';')) { sig(); continue; }
      if (t.t === 'id') {
        if (t.v === 'typedef') { Array.prototype.push.apply(decls, typedefDecl()); continue; }
        if (t.v === 'using' || t.v === 'namespace') fallar(t.l, '«' + t.v + '» (namespaces) no está disponible en el simulador.');
        if (t.v === 'template') fallar(t.l, 'Las plantillas (template) no están disponibles en el simulador.');
        if (t.v === 'ISR') fallar(t.l, 'ISR(…) usa los registros del microcontrolador, que no están disponibles. Para interrupciones usa attachInterrupt().');
        if (!esInicioDeclaracion()) {
          if (es('(', 1) && !esNombreTipo(t.v)) fallar(t.l, 'A la función «' + t.v + '» le falta el tipo de lo que devuelve, por ejemplo: void ' + t.v + '() { … }');
          if (t.t === 'id' && !PALABRAS[t.v]) fallar(t.l, '«' + t.v + '» no es un tipo conocido. Fuera de las funciones solo van declaraciones (int x = 5;), funciones y #include.');
          fallar(t.l, 'Esto debe ir dentro de una función (por ejemplo dentro de setup() o loop()).');
        }
      } else if (t.t !== 'fin') {
        fallar(t.l, t.t === 'op' && t.v === '}' ? 'Sobra una llave } (cierra algo que no se abrió).' : 'Esto debe ir dentro de una función (por ejemplo dentro de setup() o loop()).');
      }
      Array.prototype.push.apply(decls, declaracion(false));
    }
    return { decls: decls, tipos: tipos };
  };
})(window);
