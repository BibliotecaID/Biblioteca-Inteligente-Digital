# Laboratorio de Electrónica Virtual · Biblioteca Inteligente Digital (CECyT 17)

Laboratorio de electrónica en el navegador. Se arman circuitos con placas Arduino, ESP32, Raspberry Pi Pico
y más de 400 componentes; el programa los revisa y los simula. Tiene dos modos:

- **Práctica**: un área libre para armar lo que quieras.
- **Aprender**: 10 lecciones guiadas cuyos pasos se marcan solos cuando el circuito está bien armado.

**Desde el 23-nov-2026 esta carpeta (`Archivo-De-La-PáginaW/lab/`) es la copia maestra y vive dentro de la
Biblioteca**: se abre con doble clic en `../index.html` → punto del Hangar → materia **Electrónica** (ver "Dentro de
la Biblioteca" al final). No tiene `index.html` propio: su marcado está en el `index.html` de la Biblioteca y la lista
de sus scripts en `../data/modulos.js`. `../../HTML-Electronica/` es la versión independiente anterior (se abre sola,
pero ya no recibe cambios).

## Cómo se usa

| Acción | Cómo |
|---|---|
| Agregar pieza | Arrastrarla desde la biblioteca, o tocarla (aparece al centro) |
| Ver ficha "¿Cómo funciona?" | Clic derecho en la biblioteca, o botón en Propiedades |
| Tender un cable | Clic en un pin u orificio, clic en otro. Clics en el vacío = dobleces. Esc cancela |
| Doblar / enderezar un cable | Doble clic sobre el cable / sobre el doblez |
| Mover, rotar, borrar | Arrastrar · R · Supr |
| Deshacer, rehacer, copiar, pegar, duplicar | Ctrl Z · Ctrl Y · Ctrl C · Ctrl V · Ctrl D |
| Zoom y desplazamiento | Rueda o pellizco · arrastrar el fondo o Espacio + arrastrar |
| Simular | Botón **Simular**. Durante la simulación: presionar botones, arrastrar sobre potenciómetros y sensores |
| Escribir tu propio código | Selecciona la placa → Propiedades → **Escribir o pegar código** → **Cargar en la placa** |
| Enviar datos a la placa | Cuadro de abajo del **Monitor serie** (con el fin de línea que elijas) |
| Guardar / abrir | Menú Archivo (JSON) · Exportar imagen (PNG) |

Todo se guarda solo en el navegador (`localStorage`, claves `bidlab.*`): un circuito para Práctica y uno por lección.

## Estructura (scripts clásicos, sin módulos ni dependencias)

```
../index.html                   marcado del laboratorio (bloque section#modulo-laboratorio-electronica)
../data/modulos.js              orden de carga de los scripts (se cargan al abrir la materia)
js/modulo.js                    alta del laboratorio en la Biblioteca (iniciar / abrir / cerrar); siempre el último
css/lab-tokens.css              ÚNICO lugar con colores, tipografía, espacios y tiempos (--lab-*)
css/lab.css                     estilos de la interfaz (todo bajo .lab)
idiomas/es.js                   textos de la interfaz y de la revisión
js/nucleo/lab.js                namespace BID.lab, configuración, utilidades, eventos, registros
js/nucleo/documento.js          circuito: piezas, cables, selección, historial, portapapeles, JSON
catalogo/familias/*.js          CÓMO se ve y se comporta cada tipo de pieza (dibujo SVG, pines, modelo eléctrico, revisión)
catalogo/familias/logica.js     chips lógicos (74HC595, 74HC165, CD4017…), señales de pulsos (HC-SR04, sensor de flujo)
catalogo/familias/perifericos.js lo que hacen las piezas manejadas por código: direcciones I2C, valores extra de sensores,
                                pantallas (LCD, TM1637, MAX7219, NeoPixel, OLED), chips MAX7219/ULN2003/A4988/encoder,
                                teclado y encoder con el cursor, motores paso a paso y brushless (va DESPUÉS de las piezas)
catalogo/piezas/*.js            QUÉ piezas existen (datos: nombre, pines, valores, hoja de datos resumida)
catalogo/fichas/*.js            textos largos "¿cómo funciona?" y código de ejemplo (carga diferida)
js/simulacion/red.js            motor de cableado: qué pines quedan unidos (protoboard, cables, imán)
js/simulacion/solver.js         cálculo eléctrico de corriente directa (análisis nodal)
js/simulacion/motor.js          ciclo de simulación, programas de placa, sonido
js/simulacion/arduino/          CÓDIGO PROPIO: intérprete de Arduino (C/C++)
  lexico.js                       tokens y preprocesador (#include, #define, #if…)
  sintaxis.js                     de tokens a árbol del programa
  perfiles.js                     lo que cambia entre placas (int de 16/32 bits, ADC, A0, RAM…)
  ejecucion.js                    placa virtual: tiempo, pines, puerto serie, ayudas
  api.js                          funciones, String, Serial, Servo, EEPROM y lo que se acepta (A.soporte)
  lib-pantallas.js                LiquidCrystal(_I2C), TM1637Display, LedControl, Adafruit_NeoPixel + búsqueda de piezas
  lib-sensores.js                 Wire, SPI, DHT, DS18B20, HX711, RTClib y sensores I2C/SPI comunes
  lib-motores.js                  Stepper, AccelStepper, Keypad
  lib-oled.js                     Adafruit_SSD1306 / SH110X con Adafruit_GFX
  generador.js                    revisa tipos y traduce a JavaScript ejecutable (también clases, referencias y punteros)
  programa.js                     el programa "Mi código" que aparece en todas las placas
js/revision/revisor.js          revisión inteligente del circuito (reglas globales)
lecciones/programas.js          programas de placa: sketch de Arduino + su comportamiento simulado
lecciones/ejemplos-codigo.js    ejemplos de código propio (se eligen en el editor)
lecciones/lecciones.js          lecciones 1 a 10
pruebas/arduino.html            pruebas del intérprete (doble clic: dice cuántas pasan)
js/lecciones/motor-lecciones.js verificación de pasos y avance
js/lienzo/lienzo.js             lienzo SVG, interacción y atajos
js/ui/*.js                      barra, biblioteca, propiedades, revisión, ficha, monitor serie, lección, tutorial
js/main.js                      arranque: BID.lab.iniciar(elemento)
```

## Cómo agregar…

- **Una pieza que ya tiene familia** (lo más común): una línea en `catalogo/piezas/*.js`.
  Un módulo de sensor/pantalla/comunicación se agrega con `M(id, nombre, categoría, subcategoría, 'PIN1,PIN2,…', { … })`
  en `catalogo/piezas/modulos.js`; un circuito integrado, con `CI(id, nombre, 'pin1,pin2,…', { … })` en `componentes.js`.
- **Una placa**: un bloque en `catalogo/piezas/placas.js` (pines con posición y funciones: PWM, ADC, SDA…).
- **Un tipo de pieza nuevo**: `LAB.familia('id', { caja, dibujar, pines, modelo, visual, lecturas, revisar, editables })`
  en `catalogo/familias/`, y su ruta en `scripts` de `../data/modulos.js` (en su lugar del orden). El contrato está
  comentado al inicio de `pasivos.js`. **Todo archivo `.js` nuevo** del laboratorio va en esa lista, antes de `js/modulo.js`.
- **Una regla de revisión**: `LAB.regla({ id, revisar(ctx) → avisos })` y sus textos `aviso.<clave>.t/.d` en `idiomas/es.js`.
- **Un programa de placa**: `LAB.programa('id', { nombre, pines, codigo, crear })` en `lecciones/programas.js`.
- **Una lección**: un bloque `LAB.leccion({ … })` al final de `lecciones/lecciones.js`.
- **Una ficha**: `LAB.fichas['id'] = { como: [...], cuidado, codigo }` en `catalogo/fichas/basicos.js`.
- **Una función de Arduino para el código propio**: un bloque en `F` de `js/simulacion/arduino/api.js`
  (`nombre: { p: [tipos], ret: tipo, f: function (M, …) { … } }`); si espera (como `delay`), `gen: true` y `f` es `function*`.
  Anótala en `A.soporte` (es lo que muestra el aviso del editor) y agrega su prueba en `pruebas/pruebas-arduino.js`.
- **Una librería para el código propio**: en el `lib-*.js` que le toque, su clase en `A.api.clases`
  (`h: 'Archivo.h'`, `ctor: [tipos]`, `crear(M, …)`, `metodos`, opcionales `constantes` y `estaticos`) y su `.h` en
  `A.librerias` (`clases`, `objetos`, `incluye`, `macros: '#define …'`, `codigo: 'typedef struct …'` para sus tipos).
  Tipos especiales de parámetro: `'&Clase'` (objeto, como `&Wire`), `'*tipo_t'` (variable que la librería llena, como
  `getEvent(&a)`), `'$arrL'` (arreglo de solo lectura), `'$dato'` (byte, texto o arreglo), `'obj:Clase'` (objeto valor).
  Para encontrar SU pieza en el circuito: `A.buscar(M, { bus: 'i2c', dir, tipos, nombre })` o `{ pin, pinDev, tipos }`;
  escribe en `dev.rt` y dibújalo en `catalogo/familias/perifericos.js`. Agrega una prueba con `dispositivos: [...]`.
- **Una pieza I2C nueva**: su dirección en `LAB.perif.I2C` y, si mide varias cosas, sus deslizadores en `LAB.perif.valores`
  (`perifericos.js`); la librería lee cada valor con `LAB.perif.valor(dev, 'clave')`.
- **Un ejemplo de código**: un bloque `LAB.ejemploCodigo({ id, nombre, codigo })` en `lecciones/ejemplos-codigo.js`.
- **Un chip lógico**: su comportamiento en `LAB.logica.chips` (`catalogo/familias/logica.js`: entradas, flancos,
  `salidas`…) y en su entrada del catálogo `modelo: { tipo: 'logica', chip: '<id>' }`.
- **Un sensor que da pulsos** (para `pulseIn` e interrupciones): `modelo: { tipo: 'pulsos', pin, vcc, gnd, hzPor }` y un
  `valor` con deslizador en su entrada `M(…)` de `modulos.js` (como el YF-S201).
- **Una placa con código propio**: funciona sola con su bloque en `placas.js`; si es de otra arquitectura, su renglón en
  `PLACAS` de `js/simulacion/arduino/perfiles.js` (RAM, pines con interrupción, número de A0).
- **Un idioma**: copiar `idiomas/es.js` como `en.js`, traducir y poner `LAB.config.idioma = 'en'`.

## Código propio (intérprete de Arduino)

Cualquier placa acepta un sketch escrito o pegado por el estudiante (opción **Mi código** en Propiedades). El código se
guarda en `pz.props.codigo`, así que viaja con el circuito (guardado automático y archivo JSON). Al simular:

1. `lexico.js` lo convierte en tokens y resuelve el preprocesador; `sintaxis.js` arma el árbol del programa.
2. `generador.js` revisa tipos con las reglas de C (int de 16 bits en AVR, desbordes, división entera, unsigned…) y lo
   traduce a funciones generadoras de JavaScript. Los errores llevan número de línea y mensaje en español.
3. `ejecucion.js` corre esas funciones en una "placa virtual": `delay` y `Serial.parseInt` esperan sin congelar la
   página, un ciclo infinito cede el paso cada 1000 vueltas y cada placa usa como máximo 6 ms por paso de simulación.
4. `programa.js` conecta la placa virtual con el simulador por los mismos campos que usan los programas de ejemplo
   (`rt.modos`, `rt.nivel`, `rt.pwm`, `rt.tono`, `rt.servo`, `rt.lcd`). Los errores en ejecución van a la pestaña Revisión.

5. Los chips lógicos (`catalogo/familias/logica.js`) reaccionan al instante a los cambios de los pines de la placa
   (`shiftOut` llena un 74HC595 aunque el circuito se calcule 20 veces por segundo) y `digitalRead` lee al instante lo que
   maneja otra salida o un chip. `pulseIn` y las interrupciones conocen el eco del HC-SR04 (tras el pulso en TRIG), el
   sensor de flujo, el PWM y `tone`. La EEPROM de cada placa se guarda en `pz.props.eeprom` (Propiedades → Borrar EEPROM).
6. Las librerías (`lib-*.js`) buscan la pieza que manejan por la dirección I2C o por los pines del código y escriben en el
   estado de ESA pieza (`rt.pantalla`, `rt.digitos`, `rt.pixeles`, `rt.oled`); `perifericos.js` lo dibuja. LedControl,
   Stepper, AccelStepper y SPI mueven pines de verdad: el MAX7219, el ULN2003 y los drivers STEP/DIR son chips lógicos.
   Los valores de los sensores (humedad, aceleración, presión…) se ajustan en Propiedades de cada pieza.

Qué acepta en cada momento: `A.soporte` en `api.js` (es el aviso del editor). Las fases que faltan y lo que no se
soportará están en `CLASIFICACION.md` y `TODO.md`. Después de cambiar el intérprete, abre `pruebas/arduino.html`.

## Dentro de la Biblioteca (integrado el 23-nov-2026)

1. La materia "Electrónica" del Hangar (`../data/edificios.js`, `modulo: 'laboratorio-electronica'`) abre el
   laboratorio a pantalla completa (estado `SUBJECT_MODULE`, `../js/ui/subject-module.js`).
2. La primera vez se cargan en orden los scripts de `../data/modulos.js` y `js/modulo.js` da de alta el laboratorio:
   pone `LAB.config.rutaBase = 'lab/'` (para las fichas que se cargan bajo demanda) y llama `LAB.iniciar`.
3. "Volver" (botón con `data-modulo-volver` en la barra) regresa a las materias; al salir se detiene la simulación.
   Mientras está cerrado, los atajos de teclado del lienzo no hacen nada (`lienzo.js`, `alTeclado`).
4. Toma los tokens de la Biblioteca (`--guinda`, `--fuente`, `--linea`…). Su altura se controla con `--lab-alto`.
   `../css/subject-module.css` le devuelve los márgenes y viñetas del navegador que quita el `base.css` de la Biblioteca.
5. Todo vive en `window.BID.lab`, clases `lab-*`, variables `--lab-*` e ids `lab-*`: no choca con el resto.
   Diferencias del marcado frente a `HTML-Electronica/index.html`: botón "Volver", título con `aria-level="2"` y el
   lienzo en `<section>` (la página ya tiene su `<main>` y su `<h1>`).

## Probar

Doble clic en `../index.html` → Hangar → Electrónica. Para el intérprete de código propio, doble clic en
`pruebas/arduino.html` (debe decir que todas las pruebas pasan: 88 al 23-nov-2026). Esa página no carga
`catalogo/piezas/`: después de editar el catálogo abre también el laboratorio en la Biblioteca y revisa la consola
(un error de sintaxis ahí deja fuera piezas enteras). Para el navegador integrado de Claude (no abre `file://`) hay que
servir la carpeta `Pagina Web LD` con un servidor estático temporal (ver la memoria del proyecto) y abrir
`http://localhost:8817/Archivo-De-La-P%C3%A1ginaW/index.html`.
