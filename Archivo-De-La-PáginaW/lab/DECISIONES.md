# Decisiones · Laboratorio de Electrónica Virtual

## 20-nov-2026 · Primera entrega (base)

- **Carpeta de scripts clásicos, no un solo HTML.** Con más de 400 piezas un archivo único pesaría varios MB y sería
  imposible de editar a mano. Se usa la misma arquitectura que la Biblioteca (IIFE + namespace `BID`, sin módulos ni
  `fetch`), así que abre con doble clic y se integra copiando archivos. Si algún día hace falta un solo archivo, se
  puede juntar con un script de PowerShell.
- **Catálogo por familias + datos.** Unas 20 familias saben dibujarse y comportarse; cada pieza es un dato pequeño.
  Ejemplo: los 9 sensores MQ son la familia `modulo` con distintos datos. Agregar una pieza no toca otro archivo.
- **Carga diferida.** Las vistas previas de la biblioteca se dibujan solo al verse (IntersectionObserver) y las fichas
  largas se cargan con `<script>` dinámico al abrirlas (funciona en `file://`).
- **Simulación de corriente directa por análisis nodal** con modelos por estados (diodo, LED, transistor, MOSFET,
  regulador, fuente con límite). No es SPICE: no hay transitorios (los capacitores son circuito abierto) ni CA.
- **PWM real por fases.** Un pin con PWM conmuta entre alto y bajo en cada paso de simulación (secuencia de baja
  discrepancia) y el brillo de los LEDs se promedia en ~400 ms. Promediar el voltaje no servía: con 30 % de ciclo el
  LED quedaba apagado porque 1.5 V no alcanza su caída.
- **El código de Arduino no se compila.** Cada programa trae su sketch real (para copiar) y un comportamiento en JS
  que lo imita. Un intérprete de C++ completo no es viable sin librerías externas.
- **Placas alimentadas por USB siempre.** Con la simulación detenida, sus pines de 5 V y 3.3 V siguen activos para que
  la revisión detecte problemas mientras se arma; los pines de E/S quedan en alta impedancia.
- **Interfaz oscura, mesa clara.** Barra y paneles usan la paleta de la Biblioteca (negro, blanco, guinda); el lienzo es
  una mesa clara para que los componentes se vean como en la realidad. Iconos SVG propios.
- **Responsivo (escritorio, tableta y celular)** por petición expresa del autor, aunque la Biblioteca es solo
  escritorio. En pantallas < 900 px la biblioteca y el panel son hojas que suben desde abajo.
- **Colores físicos fuera de tokens.** Los colores de bandas, plásticos y cobre viven en `catalogo/familias/base.js`
  (son datos del componente, no de la interfaz). Algunos colores de estado del lienzo (resaltado de avisos, texto del
  estado vacío sobre la mesa) están fijos en `lab.css`; pendiente moverlos a tokens.
- **Diseño.** La skill impeccable pidió crear PRODUCT.md con una entrevista; se omitió por indicación del autor de
  decidir y avanzar, tomando como referencia visual los tokens existentes de la Biblioteca.
- **Datos técnicos sin verificar.** Pinouts, voltajes y corrientes vienen de hojas de datos públicas y del módulo más
  común en el mercado, pero NO se han revisado uno por uno. La ficha lo advierte. El autor debe verificarlos
  (sobre todo placas y módulos que use en clase).
- **Sin contenido inventado de la escuela.** No hay datos del CECyT 17 en el laboratorio.

## 22-nov-2026 · Código propio en las placas · Fase 1 (lenguaje y monitor serie)

- **Sí se interpreta el código del estudiante.** La decisión anterior ("el código de Arduino no se compila") sigue
  valiendo para los 11 programas de ejemplo (`programas.js` no se tocó), pero ahora existe "Mi código": un intérprete
  propio de un subconjunto amplio de Arduino C/C++ en `js/simulacion/arduino/`, sin librerías externas.
- **Compilar a JavaScript, no interpretar el árbol.** El código se traduce una vez a funciones generadoras
  (`function*`) y se ejecuta con `new Function`. Es mucho más rápido que recorrer el árbol (importa en el equipo del
  autor) y los generadores permiten que `delay()`, `parseInt()` o un `while (true)` "esperen" sin congelar la página.
  No es una dependencia externa ni un módulo: sigue abriendo con doble clic.
- **Aritmética fiel a la placa.** Tipos y conversiones de C: `int` de 16 bits en AVR y de 32 en ESP32/Pico/ARM,
  desbordes, división entera, `unsigned`, `float` de 32 bits (`double` = `float` en AVR), literales `1000 * 60`
  que se desbordan como en el Uno, `Serial.print` de decimales igual que `Print::printFloat` (nan, inf, ovf).
  Se eligió así porque muchos errores reales de los estudiantes vienen de ahí.
- **Detalles de AVR que se imitan a propósito** (cada uno con su aviso): `digitalWrite` sin `pinMode` activa el
  pull-up (el LED apenas brilla); `analogWrite(pin, 300)` se recorta a 8 bits (44); `sprintf` con `%f` escribe "?";
  `random()` sin `randomSeed` repite la secuencia de avr-libc; las macros `min`, `max`, `abs`, `round`… son macros.
- **Tiempo virtual.** Cada placa lleva su propio reloj (`millis`, `micros`). En cada paso de la simulación (50 ms)
  avanza hasta el tiempo real o hasta usar 6 ms de procesador; si se atrasa, se pone al día. Un ciclo cede el paso
  cada 1000 vueltas (≈ 2 µs por vuelta en AVR). Por eso un `while (true)` nunca traba el navegador.
- **Leer justo después de escribir.** Si el código cambia una salida y lee un pin en el mismo instante, se recalcula el
  circuito (hasta 4 veces por paso). Se agregó `LAB.sim.resolverAhora()` en `motor.js`.
- **PWM por software.** Si un pin cambia 2 o más veces en un paso, se muestra su brillo promedio (como lo vería el ojo).
- **Puerto serie con tiempos reales.** Bufer de 64 caracteres y velocidad según `Serial.begin`: imprimir sin `delay`
  no inunda el monitor. Sin `Serial.begin` no sale nada (con aviso). El Digispark no tiene `Serial`: error al compilar.
- **Errores en español con número de línea** y sugerencia de nombre parecido ("¿Quisiste decir digitalWrite?"). Los de
  compilación se ven en el editor; los de ejecución (índice fuera del arreglo, división entre cero, recursión sin fin)
  en la pestaña Revisión. Una recursión sin fin se detiene con mensaje en vez de colgar la página.
- **Excepción aprobada por el autor:** `ledcSetup`, `ledcAttach`, `ledcAttachPin`, `ledcWrite` y `ledcWriteTone`
  del ESP32 (casi todos los tutoriales de ESP32 los usan). El resto de funciones propias de cada placa no se acepta.
- **Adelantados de otras fases** porque los usan los programas de ejemplo: `tone`/`noTone`, `Servo` y
  `LiquidCrystal_I2C` en versión básica. Limitación conocida hasta la Fase 3: la LCD muestra lo de la placa conectada
  a su SDA (dos LCD en la misma placa verían lo mismo) y `createChar` se dibuja como ▒.
- **Memoria RAM como en el IDE.** En placas AVR se suman las variables globales y los textos sin `F()`; más del 75 %
  da aviso y más del 100 % es error, como al compilar en Arduino.
- **Editor.** `<textarea>` con una capa de colores detrás (sin librerías), números de línea, sangría con Tab,
  Ctrl+Enter para cargar y borrador mientras la página esté abierta. El aviso "qué acepta" se arma desde
  `A.soporte` en `api.js`, para que siempre diga la verdad de la fase en que vamos.
- **Cambios mínimos a archivos existentes:** `motor.js` (pasa la pieza a `crear(pz, d)`, `resolverAhora()` y el evento
  `simInicio` para limpiar el monitor antes de `setup()`), `revisor.js` (respeta el nivel que trae cada aviso),
  `placa.js` (campo "Mi código"), `propiedades.js` (tipo de campo `codigo`), `ficha.js` (no lista "Mi código" como
  ejemplo), `serial.js` (texto sin salto de línea y cuadro para escribir), `main.js` (inicia el editor).
- **Pruebas sin circuito.** `pruebas/arduino.html` corre 51 pruebas en una placa virtual con un puerto falso: los 11
  sketches contra sus imitaciones, los 11 ejemplos nuevos, el lenguaje, los errores y la ejecución.

## 22-nov-2026 · Código propio · Fase 2 (struct, interrupciones, pulseIn, registros, EEPROM)

- **struct como objetos que se copian.** Un struct es un objeto de JavaScript con campos `c_<nombre>` (para no chocar
  con nombres propios de JavaScript) y una "fábrica" con sus valores por defecto. Se copian al asignar, al pasarlos a
  funciones y al devolverlos (valor, como en C). Listas `{1, 2}`, anidadas y con nombre `{.x = 1}`. `sizeof` suma sus
  campos sin relleno (en ESP32/ARM el compilador real puede agregar bytes de relleno).
- **Chips lógicos que reaccionan al instante.** El cálculo eléctrico va 20 veces por segundo, pero `shiftOut` mueve el
  reloj cientos de veces. Por eso cada `digitalWrite` avisa a los chips conectados a esa red (`LAB.logica.flancoPlaca`)
  con las entradas de justo antes del flanco (así se encadenan dos 74HC595). Las entradas que actúan por nivel (carga del
  74HC165, borrado del 595, reset del CD4017, latch del CD4511) también se registran al cambiar. Sin código (un botón en
  el reloj) el modelo eléctrico detecta el flanco entre un cálculo y otro.
- **Lectura inmediata.** `digitalRead` primero mira si la red la maneja otra salida de una placa o un chip (nivel
  exacto); si no, usa el voltaje calculado. Cada placa guarda su nivel lógico aparte (`rt.logico`), porque el nivel
  eléctrico puede mostrarse como brillo promedio cuando un pin cambia muy rápido.
- **pulseIn sin simular microsegundos.** El HC-SR04 responde si en su TRIG hubo un pulso alto de al menos 8 µs hace
  poco: el eco dura distancia × 58.3 µs (38 ms sin eco o fuera de rango) y empieza 0.45 ms después; el tiempo de la
  placa avanza lo que duraría la espera. Otras fuentes: señal periódica del sensor de flujo, PWM (490 Hz en AVR, 980 en
  los pines rápidos) y `tone`. Sin pulsos, espera su tiempo límite y devuelve 0, como la placa real.
- **Interrupciones.** Las de botones se leen por nivel al inicio de cada paso (también durante un `delay`); las de
  señales periódicas se cuentan con su frecuencia en el tiempo de la placa, intercaladas con el programa (el
  caudalímetro da 12.0 ± 0.1 L/min). La función corre completa; `delay()` adentro da aviso y no espera; `millis()`
  adentro da la hora real aunque `loop()` esté dormida. En AVR `attachInterrupt` recibe el número de interrupción
  (Uno: 0 = pin 2, 1 = pin 3; Mega: 2 = pin 21…), así que `attachInterrupt(2, …)` en el Uno da error, como en la placa.
- **EEPROM persistente con el circuito.** Se guarda en `pz.props.eeprom` (solo los bytes distintos de 255) cada segundo
  y al detener; no se borra al cambiar el código, igual que en la placa. Cada escritura tarda 3.3 ms en AVR y hay aviso
  de desgaste a las 200 escrituras en la misma celda. En ESP32/ESP8266/Pico se pide `EEPROM.begin()` con aviso.
- **Catálogo (aprobado en la clasificación):** modelo `logica` en 12 chips de `componentes.js`; caudal ajustable y
  modelo `pulsos` en el YF-S201; la bocina suena con `tone()` (`sonido: true` y `visual` en la familia generico2).
- **motor.js:** al iniciar la simulación se calcula el circuito una vez antes de correr los programas, para que los
  chips sepan desde el primer instante que tienen alimentación.
- **Pruebas:** 66 en `pruebas/arduino.html` (15 nuevas de la Fase 2) y pruebas en el simulador real con circuitos
  armados: 74HC595 + display, HC-SR04, YF-S201, 74HC165 con interruptores DIP, CD4017 con botón, 74HC08 y EEPROM.

## 22-nov-2026 · Código propio · Fase 3 (librerías, pantallas, sensores y motores)

- **Cada librería busca SU pieza.** `A.buscar` (en `lib-pantallas.js`) encuentra la pieza por su dirección I2C o por los
  pines que dice el código, y la librería escribe en el estado de esa pieza (`rt.pantalla`, `rt.digitos`, `rt.pixeles`,
  `rt.oled`). Antes la LCD mostraba lo de la placa y dos LCD veían lo mismo; ahora cada una tiene lo suyo. Si la pieza no
  está conectada, la dirección no coincide o un pin está cruzado, hay aviso claro (y la pieza no muestra nada, como la
  real). Sin circuito (pruebas) se usa el camino de antes (`puerto.lcd`).
- **Direcciones I2C editables.** `LAB.perif.I2C` guarda las direcciones posibles de cada pieza (la primera es la de
  fábrica). Si hay más de una, aparece "Dirección I2C" en Propiedades. Ejemplo realista: el BMP280 morado viene en 0x76 y
  `bmp.begin()` busca 0x77, así que falla igual que en la vida real. El escáner I2C con `Wire` encuentra todo lo que hay en
  el bus (también los choques, como el DS3231 y el MPU6050, ambos en 0x68).
- **Lo que se puede, por pines de verdad.** LedControl, Stepper, AccelStepper y SPI mueven los pines como las librerías
  reales; el MAX7219, el ULN2003, los drivers A4988/DRV8825/TMC2209/TB6600 y el MCP3008 son chips lógicos que reaccionan a
  cada flanco. Así también funciona el código "a mano" (shiftOut al MAX7219, secuencias de bobinas) y los errores reales:
  `Stepper(2048, 8, 9, 10, 11)` en vez de `8, 10, 9, 11` hace vibrar el 28BYJ-48 en lugar de girar.
- **Lo que depende de tiempos de microsegundos, a alto nivel.** TM1637, NeoPixel (WS2812), DHT, OneWire/DS18B20, HX711 y
  los sensores I2C leen o escriben directo la pieza. Aun así se imitan los detalles que enseñan: el NeoPixel recibe los
  bytes en el orden del tipo (NEO_RGB en una tira GRB cambia rojo por verde), el DHT11 declarado con un DHT22 conectado da
  valores raros, el DS18B20 da 85 °C antes de convertir y -127 sin sensor, `requestTemperatures()` tarda 750 ms y el HX711
  da 10 lecturas por segundo.
- **LCD con caracteres propios punto por punto** (capa SVG sobre el texto), cursor y parpadeo. Como el HD44780 real,
  después de `createChar` lo que se escribe va a la CGRAM hasta un `setCursor`/`clear` (con aviso), y un ° escrito en el
  código llega en UTF-8 y sale como dos símbolos raros (con aviso: usar `lcd.write(223)`).
- **OLED (SSD1306/SH1106 + GFX):** memoria de 1 bit, algoritmos de Adafruit_GFX y la fuente clásica de 5×7; se dibuja en un
  `<canvas>` pequeño y se muestra como imagen solo cuando cambia (`display()`). El búfer de 1 KB no se cuenta en la RAM al
  compilar (la librería real lo pide al llamar `begin()`).
- **Relojes RTC:** toman la hora de la computadora más el ajuste de `rtc.adjust()`, que se guarda con el circuito (como la
  pila del módulo). `lostPower()` es verdadero hasta el primer ajuste.
- **Interacción nueva durante la simulación:** las teclas del teclado matricial se presionan con el cursor (y conectan su
  fila con su columna en el circuito); el encoder KY-040 gira con clics a sus lados (cada clic es un ciclo de cuadratura de
  8 ms con hora exacta: las interrupciones lo cuentan como el real, 2 cuentas por clic con CHANGE) y su centro es el botón.
- **Motores:** el 28BYJ-48 gira según el campo de sus bobinas (desde el ULN2003); los NEMA según los pasos de su driver
  (necesita VMOT); el brushless según el ancho de pulso del ESC (1000–2000 µs con `Servo`) y la batería en BAT+/BAT-.
- **Catálogo (aprobado en la clasificación):** salidas OUT1–OUT4 en el módulo ULN2003, dígitos de 7 segmentos reales en
  TM1637 y MAX7219, anillo NeoPixel con 12 LEDs, pines SDA/SCL del DS3231 suelto, modelos lógicos en MAX7219, ULN2003/2803,
  drivers, KY-040, PCF8574 y MCP3008, canales de los seguidores de línea, modelo del módulo MOSFET IRF520 y luz en el
  fotodiodo y el fototransistor. Todo vive en `perifericos.js`, que envuelve las familias sin reescribirlas.
- **Cambios mínimos a lo existente:** `lexico.js` (constantes al incluir una librería), `generador.js` (librerías con
  `.h`, `Tipo(…)`, `&objeto`, `Clase::CONSTANTE`, métodos estáticos, struct de librería), `programa.js` (búsqueda de piezas),
  `logica.js` (chips dentro de módulos, salidas débiles, tiempo de lectura, señales con hora), `ejecucion.js` (interrupciones
  a la hora exacta de cada flanco), `modulos.js` (decoraciones con clase para pintarlas), `api.js` (aviso del editor).
- **Error de esta sesión que conviene recordar:** en PowerShell la coma se evalúa antes que el `+`; un script que armaba
  textos con `"a" + $x + "b"` dentro de una lista dañó 11 piezas del catálogo (se repararon). `pruebas/arduino.html` no lo
  detectó porque no carga `catalogo/piezas/`; ahora el README pide abrir `index.html` y revisar la consola.
- **No implementado (queda en TODO):** de la lista de la Fase 3, la OLED por SPI y el MCP23017; de los opcionales, LCD gráfica ST7920 (U8g2), TFT a color, sensores I2C menos comunes, TCS3200, HX710,
  PCA9685, shield L293D, RFID, GPS e IR. Lo que hay quedó estable; estos se agregan con el mismo patrón.

## 22-nov-2026 · Código propio · Fase 4 (clases, referencias y punteros simples)

- **Clases sobre los struct.** Una clase es un struct con métodos: los campos viven en el objeto y los métodos son
  funciones generadoras que reciben el objeto (`$this`). Se aceptan constructores (con lista de inicio y sobrecarga),
  métodos dentro o fuera de la clase (`void Led::encender()`), `public`/`private` (usar un privado desde fuera es error de
  compilación, como en C++), `this->`, `enum` dentro de la clase, arreglos de objetos y objetos por valor o por referencia.
  El destructor se acepta y se ignora (no hay memoria dinámica). No hay herencia, `virtual`, `static`, plantillas ni
  sobrecarga de operadores: error claro con alternativa.
- **Referencias y punteros con el mismo objeto.** `&x` crea un objeto que lee y escribe la variable original (sobre un
  arreglo también puede moverse: `p + 1`, `p[i]`, `p++`). Un parámetro `int &x` recibe ese objeto y el compilador pone el
  `*` solo. Un puntero nulo o fuera del arreglo detiene el programa con mensaje (en la placa real leería basura).
  `char*` y `byte*` siguen siendo texto de C, como antes. No hay punteros a punteros, `void*`, punteros a funciones ni
  aritmética entre arreglos distintos.
- **Un error del analizador que salió aquí:** las tablas de palabras eran objetos comunes de JavaScript, así que `toString`
  (método de `DateTime`) parecía palabra reservada. Ahora son tablas sin prototipo.
- **Pruebas:** 88 en `pruebas/arduino.html` (22 nuevas de las Fases 3 y 4, con piezas "falsas" conectadas a pines) y
  circuitos reales en el simulador: dos LCD I2C, TM1637, matriz MAX7219, NeoPixel encadenado, teclado, encoder con
  interrupción, 28BYJ-48 + ULN2003, NEMA 17 + A4988, DHT22, DS18B20, DS3231, MPU6050 con Wire, BMP280, HX711, MCP3008 con
  potenciómetro, PCF8574 con LED y OLED.
- **Revisión de diseño (/web-design-guidelines, una vez):** editor y monitor serie. Se corrigió: medidas del editor en
  caché (no se leen estilos en cada desplazamiento), `name` en el área de código, sin enfocar el código al abrir en
  pantallas táctiles (el teclado tapaba el editor), "Copiado" anunciado a lectores de pantalla, monitor como `role="log"`,
  íconos decorativos ocultos, placeholder con ejemplo y "…", líneas largas que se parten, color explícito en los `select`
  (Windows en modo oscuro) y estado al pasar el cursor en los enlaces de línea. Se descartó "Title Case" en botones
  (regla del inglés; en español va solo la primera mayúscula).

## 23-nov-2026 · Integración a la Biblioteca (Etapa 2)
- Esta carpeta pasa a ser la copia maestra (`Archivo-De-La-PáginaW/lab/`); `HTML-Electronica/` queda como versión
  independiente congelada. Las decisiones de la fusión (estado `SUBJECT_MODULE`, carga diferida, reset de `base.css`,
  pantalla completa, rendimiento) están en `../DECISIONES.md`, sección del 23-nov-2026.
- Cambios propios del laboratorio en esta copia:
  - `js/modulo.js` (nuevo): alta en la Biblioteca (`iniciar`, `abrir`, `cerrar` → detiene la simulación).
  - `js/lienzo/lienzo.js`: los atajos de teclado no hacen nada con el laboratorio oculto o inerte.
  - `css/lab.css`: botón `.lab-volver` (solo flecha en ≤ 900 px, donde ocupa el lugar del logo) y
    `content-visibility: auto` en `.lab-item` (430 filas; mostrar el laboratorio bajó de ~100 ms a ~37 ms).
- Sin `index.html` propio: el marcado vive en el `index.html` de la Biblioteca y el orden de los scripts en
  `../data/modulos.js` (dos copias del marcado se desincronizarían).
