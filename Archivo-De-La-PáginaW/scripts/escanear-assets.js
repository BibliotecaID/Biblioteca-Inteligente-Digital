#!/usr/bin/env node
/* Regenera data/assets.js con los nombres y extensiones reales de las carpetas de assets.
   Uso (desde Archivo-De-La-PáginaW):  node scripts/escanear-assets.js
   Sin dependencias. SOLO escribe data/assets.js; nunca toca otro archivo ni las carpetas de assets. */
'use strict';

var fs = require('fs');
var path = require('path');

/* Desde el 27-nov-2026 las carpetas de assets están dentro de Archivo-De-La-PáginaW (no en la raíz del proyecto). */
var RAIZ = path.resolve(__dirname, '..');
var SALIDA = path.resolve(__dirname, '..', 'data', 'assets.js');

var GRUPOS = [
  { clave: 'imagenes', carpeta: 'img', ext: ['.jpg', '.jpeg', '.png', '.webp', '.avif'] },
  { clave: 'logos', carpeta: 'logos', ext: ['.png', '.svg', '.webp', '.jpg', '.jpeg'] },
  { clave: 'videos', carpeta: 'videos', ext: ['.mp4', '.webm', '.m4v', '.mov'] }
];

/* El recorrido principal ya no usa video: es la secuencia de frames de frames/
   (declarada en data/transiciones.js → secuencias; no pasa por este escaneo). */
var VIDEOS_OBLIGATORIOS = [];

function nfc(texto) {
  return String(texto).normalize('NFC');
}

/* Las carpetas llevan acentos: se comparan normalizadas para no depender de NFC/NFD en disco. */
function buscarCarpeta(nombre) {
  var entradas = fs.readdirSync(RAIZ, { withFileTypes: true });
  for (var i = 0; i < entradas.length; i++) {
    if (entradas[i].isDirectory() && nfc(entradas[i].name) === nfc(nombre)) return entradas[i].name;
  }
  return null;
}

function listar(grupo, carpetaReal) {
  var mapa = {};
  var rango = {};
  fs.readdirSync(path.join(RAIZ, carpetaReal), { withFileTypes: true }).forEach(function (entrada) {
    if (!entrada.isFile()) return;
    var extension = path.extname(entrada.name);
    var orden = grupo.ext.indexOf(extension.toLowerCase());
    if (orden === -1) return;
    var base = nfc(path.basename(entrada.name, extension));
    /* Si hay dos archivos con el mismo nombre base gana la extensión preferida (orden de la lista). */
    if (Object.prototype.hasOwnProperty.call(mapa, base) && rango[base] <= orden) return;
    mapa[base] = entrada.name;
    rango[base] = orden;
  });
  var ordenado = {};
  Object.keys(mapa).sort().forEach(function (clave) { ordenado[clave] = mapa[clave]; });
  return ordenado;
}

var resultado = { generado: new Date().toISOString().slice(0, 10), carpetas: {} };

GRUPOS.forEach(function (grupo) {
  var real = buscarCarpeta(grupo.carpeta);
  if (!real) {
    console.warn('AVISO: no existe la carpeta "' + grupo.carpeta + '" en ' + RAIZ);
    resultado.carpetas[grupo.clave] = grupo.carpeta;
    resultado[grupo.clave] = {};
    return;
  }
  resultado.carpetas[grupo.clave] = real;
  resultado[grupo.clave] = listar(grupo, real);
});

var cabecera = [
  '/* GENERADO por scripts/escanear-assets.js: lista los archivos reales de las 3 carpetas de assets.',
  '   No editar a mano, salvo que no haya Node instalado (ver README, "Agregar un video o asset").',
  '   Formato: clave = nombre base sin extensión, valor = nombre real del archivo. */',
  'window.BID_DATA = window.BID_DATA || {};',
  'window.BID_DATA.assets = '
].join('\n');

fs.writeFileSync(SALIDA, cabecera + JSON.stringify(resultado, null, 2) + ';\n', 'utf8');

GRUPOS.forEach(function (grupo) {
  console.log(grupo.clave + ': ' + Object.keys(resultado[grupo.clave]).length + ' archivo(s)');
});
VIDEOS_OBLIGATORIOS.forEach(function (base) {
  if (!Object.prototype.hasOwnProperty.call(resultado.videos, base)) {
    console.warn('AVISO: falta el video obligatorio "' + base + '" (esa transición usará un fundido entre imágenes).');
  }
});
console.log('Listo: ' + SALIDA);
