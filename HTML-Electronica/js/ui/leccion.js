/* =====================================================================================================
   INTERFAZ · PESTAÑA "LECCIÓN" (modo Aprender)
   Sin lección abierta: lista con avance. Con lección: objetivo, explicación, componentes (se agregan
   con un clic), pasos que se marcan solos, código de Arduino para copiar y un reto final.
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, U = LAB.util;
  var seccion;
  var CHECK = '<svg class="lab-icono" aria-label="Completado" style="width:0.875rem;height:0.875rem;stroke-width:2.4"><use href="#lab-i-check"/></svg>';

  function motor() { return LAB.lecciones.motor; }

  function lista() {
    var hechas = LAB.lecciones.filter(function (l) { return motor().completada(l.id); }).length, total = LAB.lecciones.length;
    return '<h2>' + LAB.t('ui.lecciones') + '</h2><p>' + LAB.t('ui.leccionesAyuda') + '</p>' +
      '<div class="lab-progreso" role="progressbar" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + hechas + '" aria-label="' + LAB.t('ui.avance') + '"><i style="width:' + (hechas / total * 100) + '%"></i></div>' +
      '<p>' + LAB.t('ui.avanceTexto', { n: hechas, total: total }) + '</p>' +
      '<div class="lab-lecciones">' + LAB.lecciones.map(function (l) {
        var ok = motor().completada(l.id);
        return '<button type="button" class="lab-leccion-item" data-abrir="' + l.id + '" data-hecha="' + ok + '"><span class="lab-leccion-num">' + (ok ? CHECK : l.numero) + '</span>' +
          '<span><strong>' + U.esc(l.titulo) + '</strong><small>' + U.esc(l.objetivo) + '</small></span><svg class="lab-icono"><use href="#lab-i-flecha"/></svg></button>';
      }).join('') + '</div>' +
      '<p>' + LAB.t('ui.proximasLecciones') + '</p>';
  }

  function detalle(l) {
    var hechos = motor().hechos, actual = hechos.indexOf(false);
    var todos = hechos.length && hechos.every(Boolean);
    var pr = l.programa && LAB.programas[l.programa];
    return '<button type="button" class="lab-btn lab-volver" data-volver><svg class="lab-icono"><use href="#lab-i-atras"/></svg>' + LAB.t('ui.todasLecciones') + '</button>' +
      '<h2>' + l.numero + '. ' + U.esc(l.titulo) + '</h2>' +
      '<div class="lab-objetivo"><b>' + LAB.t('ui.objetivo') + '</b>' + U.esc(l.objetivo) + '</div>' +
      '<h3>' + LAB.t('ui.comoFunciona') + '</h3>' + l.explicacion.map(function (p) { return '<p>' + U.esc(p) + '</p>'; }).join('') +
      '<h3>' + LAB.t('ui.componentes') + '</h3><div class="lab-componentes">' + l.componentes.map(function (id) {
        var d = LAB.def(id); return d ? '<button type="button" class="lab-btn" data-agregar="' + id + '"><svg class="lab-icono"><use href="#lab-i-nuevo"/></svg>' + U.esc(d.nombre) + '</button>' : '';
      }).join('') + '</div>' +
      '<h3>' + LAB.t('ui.pasos') + '</h3><ol class="lab-pasos">' + l.pasos.map(function (p, i) {
        return '<li class="lab-paso" data-hecho="' + !!hechos[i] + '" data-actual="' + (i === actual) + '"><span class="lab-paso-marca">' + (hechos[i] ? CHECK : i + 1) + '</span>' +
          '<span class="lab-paso-texto">' + U.esc(p.texto) + (p.ayuda && i === actual ? '<small>' + U.esc(p.ayuda) + '</small>' : '') + '</span></li>';
      }).join('') + '</ol>' +
      (todos ? '<div class="lab-completa" role="status"><strong>' + LAB.t('ui.leccionLista') + '</strong>' + LAB.t('ui.leccionListaTexto') + '</div>' : '') +
      (pr ? '<h3>' + LAB.t('ui.codigoArduino') + '</h3><p>' + LAB.t('ui.codigoLeccion') + '</p>' + LAB.bloqueCodigo(pr.codigo) : '') +
      (l.reto ? '<h3>' + LAB.t('ui.reto') + '</h3><p>' + U.esc(l.reto) + '</p>' : '') +
      siguiente(l);
  }

  function siguiente(l) {
    var i = LAB.lecciones.indexOf(l), s = LAB.lecciones[i + 1];
    return s ? '<div class="lab-fila-botones"><button type="button" class="lab-btn" data-abrir="' + s.id + '">' + LAB.t('ui.siguienteLeccion') + ': ' + U.esc(s.titulo) + '<svg class="lab-icono"><use href="#lab-i-flecha"/></svg></button></div>' : '';
  }

  function render() {
    if (!seccion) return;
    var l = motor().actual, scroll = seccion.scrollTop;
    seccion.innerHTML = l ? detalle(l) : lista();
    seccion.scrollTop = scroll;
  }

  LAB.ui = LAB.ui || {};
  LAB.ui.leccion = {
    iniciar: function (raiz) {
      seccion = raiz.querySelector('[data-seccion="leccion"]');
      seccion.addEventListener('click', function (ev) {
        var a = ev.target.closest('[data-abrir]'); if (a) { LAB.abrirLeccion(a.getAttribute('data-abrir')); seccion.scrollTop = 0; return; }
        if (ev.target.closest('[data-volver]')) { LAB.abrirLeccion(null); return; }
        var ag = ev.target.closest('[data-agregar]');
        if (ag) {
          if (LAB.sim.activo) { LAB.ui.toast(LAB.t('ui.detenerParaEditar')); return; }
          var t = ag.getAttribute('data-agregar');
          LAB.lienzo.soltar(t, null, null, LAB.propsLeccion(t));
          if (raiz.getAttribute('data-hoja') === 'panel') LAB.ui.mostrarHoja('');
          return;
        }
        var c = ev.target.closest('[data-copiar]');
        if (c) LAB.copiarTexto(c.parentNode.querySelector('pre').textContent, function () { c.textContent = LAB.t('ui.copiado'); setTimeout(function () { c.textContent = LAB.t('ui.copiar'); }, 1400); });
      });
      LAB.on('leccion', render);
      LAB.on('pasos', render);
      LAB.on('leccionCompleta', function (l) { render(); LAB.ui.toast(LAB.t('ui.leccionCompletaToast', { n: l.numero })); });
      render();
    },
    render: render
  };
})(window);
