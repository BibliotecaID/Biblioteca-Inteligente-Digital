/* =====================================================================================================
   INTEGRACIÓN · el laboratorio como módulo de materia de la Biblioteca
   Último script del laboratorio. La Biblioteca (js/ui/subject-module.js) carga todos los scripts de
   data/modulos.js la primera vez que se abre la materia "Electrónica" del Hangar, y este archivo da de
   alta el módulo:
   - iniciar: una sola vez, ya con el bloque visible (el lienzo necesita su tamaño real).
   - abrir:   cada vez que se vuelve a entrar (el circuito sigue como se dejó).
   - cerrar:  al volver a las materias. Detiene la simulación para que no siga corriendo (ni sonando)
              detrás del recorrido. El circuito ya se guarda solo en el navegador.
   ===================================================================================================== */
(function (w) {
  'use strict';
  var BID = w.BID, LAB = BID && BID.lab;
  if (!LAB || !BID.modulos) return;

  BID.modulos.registrar('laboratorio-electronica', {
    iniciar: function (contenedor, ctx) {
      LAB.config.rutaBase = ctx.carpeta;   // las fichas "¿cómo funciona?" se cargan bajo demanda desde aquí
      LAB.iniciar(contenedor.querySelector('.lab'));
    },
    abrir: function () {
      LAB.lienzo.render();
    },
    cerrar: function () {
      if (LAB.sim.activo) LAB.sim.detener();
    }
  });
})(window);
