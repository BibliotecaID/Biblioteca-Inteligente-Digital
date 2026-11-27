/* =====================================================================================================
   INTERFAZ · MONITOR SERIE
   Muestra lo que los programas envían. Los programas de ejemplo mandan líneas completas (io.serial);
   el código propio manda el texto tal cual (Serial.print sin salto, println con \r\n). Se abre solo la
   primera vez que llega un mensaje en cada simulación (si el usuario no lo cerró a propósito).
   El cuadro de abajo envía texto a las placas con código propio (Serial.read, parseInt…), con el fin
   de línea elegido, como el monitor del IDE de Arduino.
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab;
  var caja, salida, boton, baudios, forma, lineas = [''], cerradoAMano = false, pendiente = false;
  var MAX = 300;
  var FINES = { '': '', nl: '\n', cr: '\r', ambos: '\r\n' };

  function abrir(v) {
    caja.hidden = !v;
    boton.setAttribute('aria-pressed', String(v));
    if (v) salida.scrollTop = salida.scrollHeight;
  }
  var pintar = LAB.util.porCuadro(function () {
    pendiente = false;
    var fin = lineas.length && lineas[lineas.length - 1] === '' ? lineas.length - 1 : lineas.length;
    salida.textContent = lineas.slice(0, fin).join('\n');
    salida.scrollTop = salida.scrollHeight;
  });

  function agregar(texto, crudo) {
    if (!crudo) {
      if (lineas[lineas.length - 1] !== '') lineas.push('');
      lineas[lineas.length - 1] = texto;
      lineas.push('');
    } else {
      for (var i = 0; i < texto.length; i++) {
        var c = texto[i];
        if (c === '\n') lineas.push('');
        else if (c !== '\r') lineas[lineas.length - 1] += c;
      }
    }
    if (lineas.length > MAX) lineas.splice(0, lineas.length - MAX);
  }

  LAB.ui = LAB.ui || {};
  LAB.ui.serial = {
    iniciar: function (raiz) {
      caja = raiz.querySelector('.lab-serial');
      salida = raiz.querySelector('.lab-serial-salida');
      boton = raiz.querySelector('.lab-acciones-escena [data-accion="serial"]');
      baudios = raiz.querySelector('[data-baudios]');
      forma = raiz.querySelector('.lab-serial-entrada');
      LAB.on('serial', function (m) {
        agregar(String(m.texto), !!m.crudo);
        if (caja.hidden && !cerradoAMano) abrir(true);
        if (!pendiente) { pendiente = true; pintar(); }
      });
      LAB.on('serialBaudios', function (e) { if (baudios) baudios.textContent = LAB.t('ser.baudios', { b: e.baudios }); });
      LAB.on('simInicio', function () {
        lineas = ['']; salida.textContent = ''; cerradoAMano = false;
        if (baudios) baudios.textContent = LAB.t('ser.baudios', { b: 9600 });
      });
      if (forma) forma.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var campo = forma.elements.mensaje, fin = FINES[forma.elements.fin.value] || '';
        if (!LAB.sim.activo) { LAB.ui.toast(LAB.t('ser.sinSim')); return; }
        var activas = LAB.arduino && LAB.arduino.activas ? LAB.arduino.activas() : {};
        if (!Object.keys(activas).length) { LAB.ui.toast(LAB.t('ser.nadie')); return; }
        LAB.emit('serialEntrada', campo.value + fin);
        campo.value = '';
        campo.focus();
      });
    },
    alternar: function () { var v = caja.hidden; abrir(v); if (!v) cerradoAMano = true; },
    limpiar: function () { lineas = ['']; salida.textContent = ''; }
  };
})(window);
