/* =====================================================================================================
   INTERFAZ · EDITOR DE CÓDIGO PROPIO (diálogo)
   -----------------------------------------------------------------------------------------------------
   Se abre desde Propiedades de cualquier placa. El estudiante escribe o pega un sketch de Arduino,
   lo revisa (errores con número de línea) y lo carga en la placa: queda en pz.props.codigo y la placa
   pasa al programa "Mi código". Lo escrito y no cargado se guarda como borrador mientras la página
   esté abierta. Colores de sintaxis con una capa <pre> detrás de un <textarea> transparente.
   Atajos: Tab sangra · Mayús+Tab quita sangría · Enter conserva la sangría · Ctrl+Enter carga.
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, U = LAB.util, C = LAB.circuito, A = LAB.arduino;
  var dlg, ta, numeros, capa, banda, estado, selEjemplo, titulo, nota, pzId = null, borradores = {}, lineaError = 0;

  var PALABRAS = /^(void|int|long|short|unsigned|signed|char|float|double|bool|boolean|byte|word|String|const|constexpr|static|volatile|auto|enum|class|struct|typedef|return|if|else|for|while|do|switch|case|default|break|continue|true|false|sizeof|uint8_t|int8_t|uint16_t|int16_t|uint32_t|int32_t|uint64_t|int64_t|size_t|HIGH|LOW|INPUT|OUTPUT|INPUT_PULLUP|LED_BUILTIN|nullptr|NULL|PROGMEM)$/;
  var RE = /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(^[ \t]*#[^\n]*)|(\b(?:0[xX][0-9a-fA-F]+|0[bB][01]+|\d+\.?\d*(?:[eE][+-]?\d+)?)[uUlLfF]*\b)|([A-Za-z_]\w*)/gm;

  function resaltar(txt) {
    var out = '', ult = 0, m;
    RE.lastIndex = 0;
    while ((m = RE.exec(txt))) {
      if (m.index > ult) out += U.esc(txt.slice(ult, m.index));
      var s = U.esc(m[0]), cl = null;
      if (m[1]) cl = 'lab-cod-com';
      else if (m[2]) cl = 'lab-cod-txt';
      else if (m[3]) cl = 'lab-cod-pre';
      else if (m[4]) cl = 'lab-cod-num';
      else if (PALABRAS.test(m[0])) cl = 'lab-cod-pal';
      else if (A.api.f[m[0]] || m[0] === 'Serial' || m[0] === 'setup' || m[0] === 'loop') cl = 'lab-cod-fun';
      out += cl ? '<span class="' + cl + '">' + s + '</span>' : s;
      ult = m.index + m[0].length;
      if (!m[0].length) RE.lastIndex++;
    }
    return out + U.esc(txt.slice(ult)) + '\n';
  }

  var pintar = U.porCuadro(function () {
    capa.innerHTML = resaltar(ta.value);
    var n = ta.value.split('\n').length, s = '';
    for (var i = 1; i <= n; i++) s += '<span' + (i === lineaError ? ' class="lab-ed-num-error"' : '') + '>' + i + '</span>\n';
    numeros.innerHTML = s;
    sincronizar();
  });

  // medidas del área (se leen al abrir y al cambiar el tamaño, no en cada desplazamiento)
  var medidas = null;
  function medir() { var cs = getComputedStyle(ta); medidas = { lh: parseFloat(cs.lineHeight) || 20, pad: parseFloat(cs.paddingTop) || 0 }; }
  function altoLinea() { if (!medidas) medir(); return medidas.lh; }
  function sincronizar() {
    var x = ta.scrollLeft, y = ta.scrollTop, lh = altoLinea();   // primero se lee, después se escribe
    capa.style.transform = 'translate(' + (-x) + 'px,' + (-y) + 'px)';
    numeros.style.transform = 'translateY(' + (-y) + 'px)';
    if (lineaError > 0) {
      banda.hidden = false;
      banda.style.top = (medidas.pad + (lineaError - 1) * lh - y) + 'px';
      banda.style.height = lh + 'px';
    } else banda.hidden = true;
  }

  /* ------------------------------------------------ edición ---------------------------------------- */
  function insertar(txt) {
    ta.focus();
    if (!document.execCommand || !document.execCommand('insertText', false, txt)) {
      var a = ta.selectionStart, b = ta.selectionEnd;
      ta.value = ta.value.slice(0, a) + txt + ta.value.slice(b);
      ta.selectionStart = ta.selectionEnd = a + txt.length;
    }
    alEscribir();
  }

  function sangrar(quitar) {
    var v = ta.value, a = ta.selectionStart, b = ta.selectionEnd;
    var ini = v.lastIndexOf('\n', a - 1) + 1, fin = v.indexOf('\n', b - (b > a && v[b - 1] === '\n' ? 1 : 0));
    if (fin < 0) fin = v.length;
    if (!quitar && a === b) { insertar('  '); return; }
    var bloque = v.slice(ini, fin);
    var nuevo = bloque.split('\n').map(function (l) { return quitar ? l.replace(/^( {1,2}|\t)/, '') : '  ' + l; }).join('\n');
    ta.selectionStart = ini; ta.selectionEnd = fin;
    insertar(nuevo);
    ta.selectionStart = ini; ta.selectionEnd = ini + nuevo.length;
  }

  function alTeclado(ev) {
    if (ev.key === 'Tab') { ev.preventDefault(); sangrar(ev.shiftKey); return; }
    if ((ev.ctrlKey || ev.metaKey) && (ev.key === 'Enter' || ev.key === 's' || ev.key === 'S')) { ev.preventDefault(); cargar(); return; }
    if (ev.key === 'Enter' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
      var v = ta.value, a = ta.selectionStart, ini = v.lastIndexOf('\n', a - 1) + 1;
      var sang = /^[ \t]*/.exec(v.slice(ini, a))[0];
      if (/\{\s*$/.test(v.slice(ini, a))) sang += '  ';
      ev.preventDefault();
      insertar('\n' + sang);
    }
  }

  function alEscribir() {
    if (pzId) borradores[pzId] = ta.value;
    if (lineaError) { lineaError = 0; }
    pintar();
  }

  /* ----------------------------------------------- compilar ---------------------------------------- */
  function placa() { var pz = pzId && C.obj(pzId); return pz && C.def(pz) && C.def(pz).familia === 'placa' ? pz : null; }

  function mostrar(res, P) {
    var h = '';
    lineaError = 0;
    if (!res.ok) {
      lineaError = res.error.linea || 0;
      h += '<div class="lab-ed-msg" data-nivel="error"><svg class="lab-icono" aria-hidden="true"><use href="#lab-i-error"/></svg><div><strong>' +
        (lineaError ? '<button type="button" class="lab-ed-ir" data-ir="' + lineaError + '">' + LAB.t('ed.linea', { n: lineaError }) + '</button>' : LAB.t('ed.errorGeneral')) +
        '</strong><span>' + U.esc(res.error.msg) + '</span></div></div>';
    } else {
      h += '<div class="lab-ed-msg" data-nivel="ok"><svg class="lab-icono" aria-hidden="true"><use href="#lab-i-ok"/></svg><div><strong>' + LAB.t('ed.ok') + '</strong>' +
        (P.avr && res.ram ? '<span>' + LAB.t('ed.memoria', { b: res.ram, t: P.ram, p: Math.round(res.ram * 100 / P.ram) }) + '</span>' : '') + '</div></div>';
    }
    (res.avisos || []).slice(0, 8).forEach(function (a) {
      h += '<div class="lab-ed-msg" data-nivel="' + (a.nivel === 'sugerencia' ? 'sugerencia' : 'advertencia') + '"><svg class="lab-icono" aria-hidden="true"><use href="#lab-i-' + (a.nivel === 'sugerencia' ? 'sugerencia' : 'advertencia') + '"/></svg><div><strong>' +
        (a.linea ? '<button type="button" class="lab-ed-ir" data-ir="' + a.linea + '">' + LAB.t('ed.linea', { n: a.linea }) + '</button>' : LAB.t('ed.aviso')) + '</strong><span>' + U.esc(a.msg) + '</span></div></div>';
    });
    estado.innerHTML = h;
    estado.hidden = false;
    pintar();
    if (lineaError) irALinea(lineaError, true);
  }

  function compilar() {
    var pz = placa(); if (!pz) return null;
    var d = C.def(pz), P = A.perfil(d);
    var res = A.compilar(ta.value, P);
    mostrar(res, P);
    return res;
  }

  function cargar() {
    var pz = placa(); if (!pz) return;
    if (!ta.value.trim()) { estado.hidden = false; estado.innerHTML = '<div class="lab-ed-msg" data-nivel="error"><div><span>' + LAB.t('ed.vacio') + '</span></div></div>'; return; }
    var res = compilar();
    if (!res || !res.ok) return;
    var d = C.def(pz);
    C.prop(pz, 'codigo', ta.value);
    if (pz.props.programa !== 'codigo') C.prop(pz, 'programa', 'codigo');
    C.confirmar('prop');
    delete borradores[pz.id];
    dlg.close();
    LAB.ui.toast(LAB.t(LAB.sim.activo ? 'ed.cargadoSim' : 'ed.cargado', { placa: d.nombre }));
  }

  function irALinea(n, sinFoco) {
    var lineas = ta.value.split('\n'), pos = 0;
    for (var i = 0; i < n - 1 && i < lineas.length; i++) pos += lineas[i].length + 1;
    var lh = altoLinea();
    ta.scrollTop = Math.max(0, (n - 4) * lh);
    if (!sinFoco) { ta.focus(); ta.selectionStart = ta.selectionEnd = pos + (lineas[n - 1] || '').search(/\S|$/); }
    sincronizar();
  }

  /* ------------------------------------------------ ejemplos --------------------------------------- */
  function opcionesEjemplo(d) {
    var h = '<option value="">' + LAB.t('ed.ejemplo') + '</option>', progs = '', ej = '';
    Object.keys(LAB.programas).forEach(function (k) {
      var pr = LAB.programas[k];
      if (pr.propio || !pr.codigo || !LAB.sim.compatible(pr, d)) return;
      progs += '<option value="p:' + U.esc(k) + '">' + U.esc(pr.nombre) + '</option>';
    });
    (LAB.ejemplosCodigo || []).forEach(function (e, i) { ej += '<option value="e:' + i + '">' + U.esc(e.nombre) + '</option>'; });
    if (ej) h += '<optgroup label="' + LAB.t('ed.grupoEjemplos') + '">' + ej + '</optgroup>';
    if (progs) h += '<optgroup label="' + LAB.t('ed.grupoProgramas') + '">' + progs + '</optgroup>';
    return h;
  }
  function usarEjemplo(v) {
    if (!v) return;
    var cod, nombre;
    if (v.indexOf('p:') === 0) { var pr = LAB.programas[v.slice(2)]; cod = pr.codigo; nombre = pr.nombre; }
    else { var e = LAB.ejemplosCodigo[+v.slice(2)]; cod = e.codigo; nombre = e.nombre; }
    selEjemplo.value = '';
    var actual = ta.value.trim();
    if (actual && actual !== LAB.t('ed.plantilla').trim() && actual !== cod.trim() && !w.confirm(LAB.t('ed.reemplazar', { nombre: nombre }))) return;
    ta.value = cod;
    ta.scrollTop = 0;
    alEscribir();
    estado.hidden = true;
    ta.focus();
  }

  /* ------------------------------------------------- aviso ----------------------------------------- */
  function avisoHTML() {
    var S = A.soporte, h = '';
    function lista(titulo, items) { return '<h3>' + LAB.t(titulo) + '</h3><ul>' + items.map(function (x) { return '<li>' + U.esc(x) + '</li>'; }).join('') + '</ul>'; }
    h += lista('ed.lenguaje', S.lenguaje) + lista('ed.funciones', S.funciones) + lista('ed.librerias', S.librerias) +
      lista('ed.pantallas', S.pantallas) + lista('ed.componentes', S.componentes);
    h += '<h3>' + LAB.t('ed.noAceptaTitulo') + '</h3><p>' + U.esc(S.noAcepta) + '</p>';
    return h;
  }

  /* ------------------------------------------------- inicio ---------------------------------------- */
  LAB.ui = LAB.ui || {};
  LAB.ui.editor = {
    iniciar: function (raiz) {
      dlg = raiz.querySelector('.lab-editor');
      if (!dlg) return;
      var abiertoAviso = LAB.almacen.leer('editorAviso', false);
      dlg.innerHTML =
        '<div class="lab-ed-cabeza"><div><h2 id="lab-editor-titulo"></h2><p data-ed-sub></p></div>' +
        '<button type="button" class="lab-btn lab-btn-icono" data-cerrar aria-label="' + LAB.t('ui.cerrar') + '"><svg class="lab-icono" aria-hidden="true"><use href="#lab-i-cerrar"/></svg></button></div>' +
        '<div class="lab-ed-aviso"><svg class="lab-icono" aria-hidden="true"><use href="#lab-i-sugerencia"/></svg><div>' +
        '<p><strong>' + LAB.t('ed.avisoCorto') + '</strong> ' + LAB.t('ed.avisoLargo') + '</p>' +
        '<details' + (abiertoAviso ? ' open' : '') + '><summary>' + LAB.t('ed.verAcepta') + '</summary><div class="lab-ed-aviso-cuerpo">' + avisoHTML() + '</div></details></div></div>' +
        '<div class="lab-ed-barra"><select data-ejemplo aria-label="' + LAB.t('ed.ejemplo') + '"></select>' +
        '<span class="lab-ed-atajos">' + LAB.t('ed.atajos') + '</span>' +
        '<button type="button" class="lab-btn" data-copiar><svg class="lab-icono" aria-hidden="true"><use href="#lab-i-copiar"/></svg><span aria-live="polite">' + LAB.t('ui.copiar') + '</span></button></div>' +
        '<p class="lab-ed-nota" data-nota hidden>' + LAB.t('ed.borrador') + '</p>' +
        '<div class="lab-ed-area"><div class="lab-ed-numeros" aria-hidden="true"><pre></pre></div>' +
        '<div class="lab-ed-texto"><div class="lab-ed-banda" hidden></div><pre class="lab-ed-capa" aria-hidden="true"></pre>' +
        '<textarea name="codigo" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" aria-label="' + LAB.t('ed.areaEtiqueta') + '"></textarea></div></div>' +
        '<div class="lab-ed-estado" role="status" aria-live="polite" hidden></div>' +
        '<div class="lab-ed-pie"><button type="button" class="lab-btn" data-cerrar>' + LAB.t('ed.cerrar') + '</button>' +
        '<button type="button" class="lab-btn" data-revisar><svg class="lab-icono" aria-hidden="true"><use href="#lab-i-check"/></svg>' + LAB.t('ed.revisar') + '</button>' +
        '<button type="button" class="lab-btn lab-btn-primario" data-cargar><svg class="lab-icono" aria-hidden="true"><use href="#lab-i-simular"/></svg>' + LAB.t('ed.cargar') + '</button></div>';
      ta = dlg.querySelector('textarea');
      numeros = dlg.querySelector('.lab-ed-numeros pre');
      capa = dlg.querySelector('.lab-ed-capa');
      banda = dlg.querySelector('.lab-ed-banda');
      estado = dlg.querySelector('.lab-ed-estado');
      selEjemplo = dlg.querySelector('[data-ejemplo]');
      titulo = dlg.querySelector('#lab-editor-titulo');
      nota = dlg.querySelector('[data-nota]');

      ta.addEventListener('input', alEscribir);
      ta.addEventListener('scroll', sincronizar);
      ta.addEventListener('keydown', alTeclado);
      selEjemplo.addEventListener('change', function () { usarEjemplo(selEjemplo.value); });
      dlg.querySelector('details').addEventListener('toggle', function (ev) { LAB.almacen.guardar('editorAviso', ev.target.open); });
      dlg.addEventListener('click', function (ev) {
        if (ev.target === dlg) { dlg.close(); return; }
        if (ev.target.closest('[data-cerrar]')) { dlg.close(); return; }
        if (ev.target.closest('[data-revisar]')) { compilar(); return; }
        if (ev.target.closest('[data-cargar]')) { cargar(); return; }
        var ir = ev.target.closest('[data-ir]'); if (ir) { irALinea(+ir.getAttribute('data-ir')); return; }
        var cp = ev.target.closest('[data-copiar]');
        if (cp) LAB.copiarTexto(ta.value, function () { cp.lastChild.textContent = LAB.t('ui.copiado'); setTimeout(function () { cp.lastChild.textContent = LAB.t('ui.copiar'); }, 1400); });
      });
      w.addEventListener('resize', function () { if (dlg.open) { medir(); sincronizar(); } });
    },

    /** Abre el editor para la placa con ese id. */
    abrir: function (id) {
      var pz = C.obj(id), d = pz && C.def(pz);
      if (!d || d.familia !== 'placa' || !dlg) return;
      pzId = id;
      titulo.textContent = LAB.t('ed.titulo', { placa: d.nombre });
      dlg.querySelector('[data-ed-sub]').textContent = LAB.t('ed.sub');
      selEjemplo.innerHTML = opcionesEjemplo(d);
      var guardado = pz.props.codigo || '';
      var borrador = borradores[id];
      ta.value = borrador != null ? borrador : (guardado || LAB.t('ed.plantilla'));
      nota.hidden = !(borrador != null && borrador !== guardado);
      estado.hidden = true; estado.innerHTML = '';
      lineaError = 0;
      if (!dlg.open) dlg.showModal();
      medir();
      ta.scrollTop = 0; ta.scrollLeft = 0;
      pintar();
      // con mouse se escribe de inmediato; en pantallas táctiles no se abre el teclado encima del código
      if (!w.matchMedia || w.matchMedia('(pointer: fine)').matches) setTimeout(function () { ta.focus(); ta.selectionStart = ta.selectionEnd = 0; }, 0);
    }
  };
})(window);
