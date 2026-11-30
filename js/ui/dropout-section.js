/* Sección "Deserción" de la hoja: por qué existe la biblioteca. Datos: desercion en data/contenido.js.
   1. Cifras: tres gráficas calculadas de total y desertan (pictograma de puntos, dona y barra).
   2. Empresas: el patrón "necesidad → experiencia que la resuelve" con sus ejemplos.
   3. Biblioteca: cada necesidad de la Justificación con las experiencias de la página que la atienden.
   Todo se dibuja sin innerHTML. Las gráficas se animan al entrar en pantalla con la misma aparición del resto
   de la hoja (js/ui/reveal.js pone .reveal/.is-in a todo [data-reveal]; este archivo va antes que reveal.js).
   Sin datos válidos, la sección queda oculta. */
(function () {
  'use strict';

  var BID = window.BID = window.BID || {};
  var DATA = window.BID_DATA || {};

  function conTexto(valor) {
    return typeof valor === 'string' && valor.trim().length > 0;
  }

  /* 9.0 → "9"; 8.5 → "8.5" (formato es-MX con punto decimal) */
  function numero(valor) {
    return String(Math.round(valor * 10) / 10);
  }

  function leyenda(el, entradas) {
    return el('ul', { 'class': 'graf__leyenda' }, entradas.map(function (entrada) {
      return el('li', null, [
        el('span', { 'class': 'graf__clave graf__clave--' + entrada.tipo, 'aria-hidden': 'true' }),
        el('span', { 'text': entrada.texto })
      ]);
    }));
  }

  function tarjeta(el, titulo, hijos) {
    return el('figure', { 'class': 'graf', 'data-reveal': true }, [
      el('figcaption', { 'class': 'graf__titulo', 'text': titulo })
    ].concat(hijos));
  }

  function graficas(el, total, desertan) {
    var continuan = total - desertan;
    var pct = desertan / total * 100;
    var textoPct = numero(pct) + ' %';
    var textoResto = numero(100 - pct) + ' %';
    var puntos = [];
    var i;

    /* 1. Pictograma: un punto por estudiante (máximo 100 por legibilidad); los últimos, en guinda. */
    var escala = total > 100 ? 100 / total : 1;
    var nPuntos = Math.round(total * escala);
    var nDesertan = Math.round(desertan * escala);
    for (i = 0; i < nPuntos; i++) {
      var punto = el('span', { 'class': 'pict__p' + (i >= nPuntos - nDesertan ? ' pict__p--d' : '') });
      if (i >= nPuntos - nDesertan) punto.style.setProperty('--k', String(i - (nPuntos - nDesertan)));
      puntos.push(punto);
    }
    var pict = tarjeta(el, 'De cada ' + total + ' estudiantes', [
      el('div', { 'class': 'pict', 'role': 'img', 'aria-label': desertan + ' de cada ' + total + ' estudiantes desertan' }, puntos),
      leyenda(el, [
        { tipo: 'base', texto: 'Continúan (' + continuan + ')' },
        { tipo: 'dato', texto: 'Desertan (' + desertan + ')' }
      ])
    ]);

    /* 2. Dona: --valor es el dato; css/desercion.css lo copia a --pct para animarlo. */
    var dona = el('div', { 'class': 'dona', 'role': 'img', 'aria-label': 'Tasa de deserción: ' + textoPct }, [
      el('span', { 'class': 'dona__valor', 'aria-hidden': 'true', 'text': textoPct })
    ]);
    dona.style.setProperty('--valor', String(pct));
    var tasa = tarjeta(el, 'Tasa de deserción', [
      dona,
      el('p', { 'class': 'graf__nota', 'text': 'Casi 1 de cada 10 estudiantes' })
    ]);

    /* 3. Barra 100 %: los dos grupos lado a lado, con su porcentaje encima. */
    var barra = el('div', { 'class': 'barra', 'role': 'img', 'aria-label': textoResto + ' continúan y ' + textoPct + ' desertan' }, [
      el('div', { 'class': 'barra__cifras', 'aria-hidden': 'true' }, [
        el('span', { 'class': 'barra__cifra', 'text': textoResto }),
        el('span', { 'class': 'barra__cifra barra__cifra--d', 'text': textoPct })
      ]),
      el('div', { 'class': 'barra__pista', 'aria-hidden': 'true' }, [
        el('span', { 'class': 'barra__seg' }),
        el('span', { 'class': 'barra__seg barra__seg--d' })
      ])
    ]);
    barra.style.setProperty('--valor', String(pct));
    var comparativa = tarjeta(el, 'Comparativa', [
      barra,
      leyenda(el, [
        { tipo: 'base', texto: 'Continúan' },
        { tipo: 'dato', texto: 'Desertan' }
      ])
    ]);

    return el('div', { 'class': 'desercion__graficas' }, [pict, tasa, comparativa]);
  }

  function empresas(el, datos) {
    var items = (datos.items || []).filter(function (item) { return item && conTexto(item.nombre); });
    if (!items.length) return null;
    return el('div', { 'class': 'desercion__empresas' }, [
      el('header', { 'class': 'desercion__subhead', 'data-reveal': true }, [
        el('h3', { 'class': 'desercion__subtitle', 'text': datos.titulo || '' }),
        conTexto(datos.entrada) ? el('p', { 'class': 'patron' }, [
          el('span', { 'class': 'patron__paso', 'text': 'Necesidad' }),
          el('span', { 'class': 'patron__flecha', 'aria-hidden': 'true' }),
          el('span', { 'class': 'patron__paso patron__paso--fin', 'text': 'Experiencia que la resuelve' }),
          el('span', { 'class': 'sr-only', 'text': datos.entrada })
        ]) : null
      ]),
      el('ul', { 'class': 'marcas' }, items.map(function (item, i) {
        return el('li', { 'class': 'marca', 'data-reveal': true }, [
          el('span', { 'class': 'marca__num', 'aria-hidden': 'true', 'text': (i < 9 ? '0' : '') + (i + 1) }),
          el('h4', { 'class': 'marca__nombre', 'text': item.nombre, 'translate': 'no' }),
          conTexto(item.texto) ? el('p', { 'class': 'marca__texto', 'text': item.texto }) : null
        ]);
      }))
    ]);
  }

  function biblioteca(el, datos) {
    var items = (datos.items || []).filter(function (item) { return item && conTexto(item.necesidad); });
    if (!items.length) return null;
    return el('div', { 'class': 'desercion__biblioteca' }, [
      el('h3', { 'class': 'desercion__subtitle', 'data-reveal': true, 'text': datos.titulo || '' }),
      el('ol', { 'class': 'respuestas' }, items.map(function (item) {
        return el('li', { 'class': 'respuesta', 'data-reveal': true }, [
          el('p', { 'class': 'respuesta__necesidad' }, [
            el('span', { 'class': 'respuesta__rotulo', 'text': 'Necesidad' }),
            el('span', { 'text': item.necesidad })
          ]),
          el('span', { 'class': 'respuesta__flecha', 'aria-hidden': 'true' }),
          el('div', { 'class': 'respuesta__exp' }, [
            el('span', { 'class': 'respuesta__rotulo', 'text': 'Experiencias' }),
            el('ul', { 'class': 'respuesta__chips' }, (item.experiencias || []).map(function (nombre) {
              return el('li', { 'class': 'respuesta__chip', 'text': nombre });
            }))
          ])
        ]);
      }))
    ]);
  }

  function iniciar() {
    var util = BID.util;
    var el = util.el;
    var datos = (DATA.contenido && DATA.contenido.desercion) || null;
    var seccion = document.getElementById('desercion');
    var total;
    var desertan;
    var banda;

    if (!seccion || !datos) return;
    total = Number(datos.total);
    desertan = Number(datos.desertan);
    if (!(total > 0) || !(desertan >= 0) || desertan > total) {
      util.warn('desercion: total/desertan no válidos en data/contenido.js');
      return;
    }

    seccion.appendChild(el('header', { 'class': 'desercion__head', 'data-reveal': true }, [
      el('h2', { 'class': 'desercion__title', 'id': 'desercion-title', 'text': datos.titulo || '' }),
      conTexto(datos.entrada) ? el('p', { 'class': 'desercion__lead', 'text': datos.entrada }) : null
    ]));
    seccion.appendChild(graficas(el, total, desertan));
    if (conTexto(datos.fuente)) {
      seccion.appendChild(el('p', { 'class': 'desercion__fuente', 'text': 'Fuente: ' + datos.fuente }));
    }

    /* Banda oscura: el patrón de las empresas y cómo lo aplica la biblioteca. */
    banda = el('div', { 'class': 'desercion__banda' }, [
      empresas(el, datos.empresas || {}),
      biblioteca(el, datos.biblioteca || {})
    ]);
    if (banda.children.length) seccion.appendChild(banda);

    seccion.hidden = false;
  }

  iniciar();
})();
