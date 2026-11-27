/* =====================================================================================================
   INTERFAZ · BARRA SUPERIOR, MENÚS, PESTAÑAS, HOJAS MÓVILES Y AVISOS EFÍMEROS
   Todas las acciones se declaran en el HTML con data-accion="…" y se atienden aquí con un solo
   listener (delegación). Agregar un botón = poner data-accion y un caso en ACCIONES.
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, C = LAB.circuito, U = LAB.util;
  var raiz;

  function q(sel) { return raiz.querySelector(sel); }
  function qa(sel) { return Array.prototype.slice.call(raiz.querySelectorAll(sel)); }

  /* ------------------------------------------------ toast ----------------------------------------- */
  var tToast = null;
  function toast(msg) {
    var t = q('.lab-toast'); if (!t) return;
    t.textContent = msg; t.setAttribute('data-visible', 'true');
    clearTimeout(tToast);
    tToast = setTimeout(function () { t.setAttribute('data-visible', 'false'); }, 2200);
  }

  /* ------------------------------------------------ menús ----------------------------------------- */
  function cerrarMenus(excepto) {
    qa('[data-lista]').forEach(function (l) { if (l !== excepto) l.hidden = true; });
    qa('[data-menu]').forEach(function (b) { if (!excepto || b.nextElementSibling !== excepto) b.setAttribute('aria-expanded', 'false'); });
  }
  function alternarMenu(btn) {
    var lista = btn.nextElementSibling, abrir = lista.hidden;
    cerrarMenus(lista);
    lista.hidden = !abrir;
    btn.setAttribute('aria-expanded', String(abrir));
    if (abrir) { var b = lista.querySelector('button'); if (b) b.focus(); }
  }

  function pintarColores() {
    var l = q('[data-lista="colores"]');
    l.innerHTML = LAB.config.coloresCable.map(function (c) {
      return '<button type="button" data-color="' + c.hex + '" style="background:' + c.hex + '" aria-pressed="' + (c.hex === LAB.lienzo.colorCable) + '" aria-label="' + LAB.t('color.' + c.id) + '" title="' + LAB.t('color.' + c.id) + '"></button>';
    }).join('');
    q('.lab-muestra').style.setProperty('--lab-color-cable', LAB.lienzo.colorCable);
  }

  /* --------------------------------------------- pestañas ----------------------------------------- */
  function mostrarPestana(id) {
    qa('.lab-pestanas [data-pestana]').forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-pestana') === id)); });
    qa('[data-seccion]').forEach(function (s) { s.hidden = s.getAttribute('data-seccion') !== id; });
    LAB.ui.pestana = id;
    LAB.emit('pestana', id);
  }

  function mostrarHoja(id) {
    raiz.setAttribute('data-hoja', id || '');
    qa('.lab-nav-movil [data-hoja]').forEach(function (b) { b.setAttribute('aria-pressed', String((b.getAttribute('data-hoja') || '') === (id || ''))); });
  }

  /* ---------------------------------------------- acciones ---------------------------------------- */
  function nombreArchivo(ext) {
    var f = new Date(), dd = function (n) { return (n < 10 ? '0' : '') + n; };
    return 'circuito-' + f.getFullYear() + dd(f.getMonth() + 1) + dd(f.getDate()) + '-' + dd(f.getHours()) + dd(f.getMinutes()) + '.' + ext;
  }

  var ACCIONES = {
    deshacer: function () { C.deshacer(); },
    rehacer: function () { C.rehacer(); },
    rotar: function () { LAB.lienzo.rotar(90); },
    borrar: function () { LAB.lienzo.borrar(); },
    duplicar: function () { if (C.copiar() && C.pegar().length) { C.confirmar('duplicar'); LAB.lienzo.render(); } },
    simular: function () { LAB.sim.alternar(); },
    nuevo: function () {
      if (C.piezas.length && !w.confirm(LAB.t('ui.confirmarNuevo'))) return;
      if (LAB.sim.activo) LAB.sim.detener();
      C.vaciar(); C.confirmar('nuevo');
    },
    abrir: function () { var i = q('.lab-archivo'); i.value = ''; i.click(); },
    guardar: function () {
      U.descargar(nombreArchivo('json'), JSON.stringify(C.exportar(), null, 2), 'application/json');
      toast(LAB.t('ui.guardado'));
    },
    imagen: function () { if (!LAB.lienzo.exportarPNG(nombreArchivo('png'))) toast(LAB.t('ui.nadaQueExportar')); },
    sonido: function (btn) {
      var m = LAB.sonido.alternarMudo();
      btn.querySelector('use').setAttribute('href', m ? '#lab-i-mudo' : '#lab-i-sonido');
      toast(LAB.t(m ? 'ui.sonidoOff' : 'ui.sonidoOn'));
    },
    tutorial: function () { LAB.ui.tutorial.abrir(); },
    ejemplo: function () { LAB.cargarEjemplo(); },
    serial: function () { LAB.ui.serial.alternar(); },
    limpiarSerial: function () { LAB.ui.serial.limpiar(); },
    acercar: function () { LAB.lienzo.zoom(1.25); },
    alejar: function () { LAB.lienzo.zoom(0.8); },
    ajustar: function () { LAB.lienzo.ajustar(); }
  };

  function actualizarEstado() {
    var sel = C.seleccion, hayPieza = C.seleccionadas().length > 0, sim = LAB.sim.activo;
    qa('[data-accion="deshacer"]').forEach(function (b) { b.disabled = !C.puedeDeshacer() || sim; });
    qa('[data-accion="rehacer"]').forEach(function (b) { b.disabled = !C.puedeRehacer() || sim; });
    qa('[data-requiere="pieza"]').forEach(function (b) { b.disabled = !hayPieza || sim; });
    qa('[data-requiere="seleccion"]').forEach(function (b) { b.disabled = !sel.length || sim; });
    var vacio = q('.lab-vacio'); if (vacio) vacio.hidden = C.piezas.length > 0;
  }

  function estadoSim(activo) {
    var b = q('[data-accion="simular"]');
    b.setAttribute('aria-pressed', String(activo));
    b.querySelector('use').setAttribute('href', activo ? '#lab-i-detener' : '#lab-i-simular');
    b.querySelector('span').textContent = LAB.t(activo ? 'ui.detener' : 'ui.simular');
    b.setAttribute('aria-label', LAB.t(activo ? 'ui.detener' : 'ui.simular'));
    actualizarEstado();
  }

  LAB.ui = LAB.ui || {};
  LAB.ui.toast = toast;
  LAB.ui.mostrarPestana = mostrarPestana;
  LAB.ui.mostrarHoja = mostrarHoja;

  LAB.ui.barra = {
    iniciar: function (r) {
      raiz = r;
      raiz.addEventListener('click', function (ev) {
        var t = ev.target.closest('[data-accion],[data-menu],[data-color],[data-pestana],[data-hoja],[data-hoja-cerrar],[data-modo]');
        if (!t || !raiz.contains(t)) { cerrarMenus(); return; }
        if (t.hasAttribute('data-menu')) { alternarMenu(t); return; }
        if (t.hasAttribute('data-color')) { LAB.lienzo.colorCable = t.getAttribute('data-color'); pintarColores(); cerrarMenus(); return; }
        if (t.hasAttribute('data-pestana') && t.closest('.lab-panel')) { mostrarPestana(t.getAttribute('data-pestana')); return; }
        if (t.hasAttribute('data-hoja-cerrar')) { mostrarHoja(''); return; }
        if (t.hasAttribute('data-hoja') && t.closest('.lab-nav-movil')) { mostrarHoja(t.getAttribute('data-hoja')); return; }
        if (t.hasAttribute('data-modo') && t.closest('.lab-modos')) { LAB.cambiarModo(t.getAttribute('data-modo')); return; }
        var a = t.getAttribute('data-accion');
        if (ACCIONES[a] && !t.disabled) { cerrarMenus(); ACCIONES[a](t); }
      });
      document.addEventListener('pointerdown', function (ev) { if (!ev.target.closest || !ev.target.closest('.lab-menu')) cerrarMenus(); });
      document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') cerrarMenus(); });

      q('.lab-archivo').addEventListener('change', function (ev) {
        var f = ev.target.files && ev.target.files[0]; if (!f) return;
        var lector = new FileReader();
        lector.onload = function () {
          try {
            var obj = JSON.parse(lector.result);
            if (!obj || !Array.isArray(obj.piezas)) throw new Error('formato');
            if (LAB.sim.activo) LAB.sim.detener();
            C.cargar(obj);
            C.confirmar('abrir');
            LAB.lienzo.ajustar();
            toast(LAB.t('ui.abierto', { n: C.piezas.length }));
          } catch (e) { toast(LAB.t('ui.archivoInvalido')); }
        };
        lector.readAsText(f);
      });

      if (LAB.sonido.mudo) q('[data-accion="sonido"] use').setAttribute('href', '#lab-i-mudo');
      pintarColores();
      LAB.on('doc', actualizarEstado);
      LAB.on('seleccion', actualizarEstado);
      LAB.on('estadoSim', estadoSim);
      LAB.on('aviso-ui', toast);
      LAB.on('accion', function (a) { if (ACCIONES[a]) ACCIONES[a](); });
      LAB.on('vista', function (v) { var o = q('.lab-zoom-valor'); if (o) o.textContent = Math.round(v.s * 100) + ' %'; });
      estadoSim(false);
    }
  };
})(window);
