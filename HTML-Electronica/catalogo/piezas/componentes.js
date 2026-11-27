/* =====================================================================================================
   CATÁLOGO · COMPONENTES DISCRETOS Y DE ALIMENTACIÓN
   Protoboards · resistencias · potenciómetros · capacitores · inductores · diodos · LEDs · transistores ·
   MOSFET · circuitos integrados · reguladores · baterías y fuentes · instrumentos.
   Valores típicos de hoja de datos (VERIFICADO: no; ver DECISIONES.md). Agregar = copiar una línea.
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab;

  /* ================================================ PROTOBOARDS ==================================== */
  LAB.piezas([
    { id: 'protoboard-830', familia: 'protoboard', nombre: 'Protoboard 830 puntos', categoria: 'protoboards', destacado: true, ficha: 'basicos',
      props: { tamano: '830', rieles: 'continuo', numeros: true }, etiquetas: ['breadboard', 'protoboard', 'completa'],
      desc: 'Placa de pruebas sin soldadura de tamaño completo: 63 columnas y 4 rieles de alimentación.',
      uso: 'Armar circuitos sin soldar, insertando patas y cables.', datos: [['Puntos', '830 (630 + 200 de rieles)'], ['Paso', '2.54 mm (0.1 in)']] },
    { id: 'protoboard-400', familia: 'protoboard', nombre: 'Protoboard 400 puntos', categoria: 'protoboards', ficha: 'basicos',
      props: { tamano: '400', rieles: 'continuo', numeros: true }, etiquetas: ['breadboard', 'media'], desc: 'Media protoboard: 30 columnas y 4 rieles.', uso: 'Circuitos pequeños y medianos.', datos: [['Puntos', '400'], ['Paso', '2.54 mm']] },
    { id: 'protoboard-170', familia: 'protoboard', nombre: 'Protoboard mini 170 puntos', categoria: 'protoboards', ficha: 'basicos',
      props: { tamano: '170', numeros: true }, etiquetas: ['breadboard', 'mini'], desc: 'Protoboard mini de 17 columnas, sin rieles.', uso: 'Módulos pequeños o pegada sobre un robot.', datos: [['Puntos', '170'], ['Rieles', 'No tiene']] }
  ]);

  /* ============================================== RESISTENCIAS ===================================== */
  function R(id, nombre, props, extra) {
    return LAB.util.mezclar({ id: id, familia: 'resistencia', nombre: nombre, categoria: 'resistencias', ficha: 'basicos', props: props,
      etiquetas: ['resistencia', 'resistor', 'ohm'], desc: 'Limita la corriente que pasa por el circuito. El valor se lee con las bandas de color.',
      uso: 'Proteger LEDs, dividir voltajes, resistencias pull-up y pull-down.' }, extra);
  }
  LAB.piezas([
    R('resistencia-1-4w', 'Resistencia 1/4 W', { ohms: 220, bandas: 4, tol: 5, potencia: '1/4' }, { destacado: true, datos: [['Potencia', '0.25 W'], ['Tolerancia típica', '±5 % (carbón) · ±1 % (película metálica)'], ['Voltaje máximo', '250 V']] }),
    R('resistencia-1-8w', 'Resistencia 1/8 W', { ohms: 1000, bandas: 4, tol: 5, potencia: '1/8' }, { datos: [['Potencia', '0.125 W']] }),
    R('resistencia-1-2w', 'Resistencia 1/2 W', { ohms: 100, bandas: 4, tol: 5, potencia: '1/2' }, { datos: [['Potencia', '0.5 W']] }),
    R('resistencia-1w', 'Resistencia 1 W', { ohms: 47, bandas: 5, tol: 1, potencia: '1' }, { datos: [['Potencia', '1 W']] }),
    R('resistencia-2w', 'Resistencia 2 W', { ohms: 10, bandas: 5, tol: 1, potencia: '2' }, { datos: [['Potencia', '2 W']] }),
    R('resistencia-5-bandas', 'Resistencia de precisión (5 bandas)', { ohms: 4700, bandas: 5, tol: 1, potencia: '1/4' }, { etiquetas: ['resistencia', '5 bandas', 'precision'], datos: [['Tolerancia', '±1 %']] }),
    R('resistencia-6-bandas', 'Resistencia de 6 bandas (con coeficiente)', { ohms: 10000, bandas: 6, tol: 1, ppm: 50, potencia: '1/4' }, { etiquetas: ['resistencia', '6 bandas', 'ppm'], datos: [['6.ª banda', 'Coeficiente de temperatura (ppm/°C)']] }),
    R('resistencia-potencia', 'Resistencia de alambre 5 W (cemento)', { ohms: 10, potencia: '2', forma: 'cemento' }, { etiquetas: ['potencia', 'cemento', 'alambre'], desc: 'Resistencia de alambre encapsulada en cerámica, para disipar mucha potencia.', datos: [['Potencia', '5 W (el simulador avisa desde 2 W)']] })
  ]);
  ['0402', '0603', '0805', '1206'].forEach(function (e) {
    LAB.piezas([{ id: 'resistencia-smd-' + e, familia: 'resistencia-smd', nombre: 'Resistencia SMD ' + e, categoria: 'resistencias', props: { ohms: 1000, encapsulado: e },
      etiquetas: ['smd', 'montaje superficial', e], desc: 'Resistencia de montaje superficial. Su valor viene impreso con 3 dígitos (102 = 1 kΩ).', uso: 'Placas de circuito impreso compactas.' }]);
  });
  LAB.piezas([
    { id: 'potenciometro-10k', familia: 'potenciometro', nombre: 'Potenciómetro rotativo 10 kΩ', categoria: 'resistencias', destacado: true, ficha: 'basicos', props: { ohms: 10000, posicion: 50, forma: 'rotativo' },
      etiquetas: ['potenciometro', 'perilla', 'resistencia variable'], desc: 'Resistencia que cambia al girar la perilla. El pin central (cursor) entrega un voltaje variable.', uso: 'Controlar volumen, brillo, velocidad o una posición.',
      datos: [['Resistencia total', '10 kΩ (lineal B)'], ['Potencia', '0.1–0.2 W'], ['Giro', '≈ 270°']] },
    { id: 'potenciometro-deslizable', familia: 'potenciometro', nombre: 'Potenciómetro deslizable 10 kΩ', categoria: 'resistencias', props: { ohms: 10000, posicion: 50, forma: 'deslizable' }, etiquetas: ['slider', 'fader', 'deslizable'], desc: 'Potenciómetro lineal que se mueve en línea recta.', uso: 'Mezcladoras de audio, controles tipo fader.' },
    { id: 'potenciometro-multivuelta', familia: 'potenciometro', nombre: 'Potenciómetro de precisión multivuelta', categoria: 'resistencias', props: { ohms: 10000, posicion: 50, forma: 'multivuelta' }, etiquetas: ['trimpot', '3296', 'precision'], desc: 'Necesita ~25 vueltas de tornillo para recorrer su rango: ajuste muy fino.', uso: 'Calibrar sensores y referencias de voltaje.' },
    { id: 'trimmer-10k', familia: 'potenciometro', nombre: 'Trimmer 10 kΩ', categoria: 'resistencias', props: { ohms: 10000, posicion: 50, forma: 'trimmer' }, etiquetas: ['trimmer', 'preset'], desc: 'Potenciómetro pequeño que se ajusta con desarmador.', uso: 'Ajustes que se hacen una vez, como el contraste de un LCD.' },
    { id: 'reostato', familia: 'potenciometro', nombre: 'Reóstato 100 Ω', categoria: 'resistencias', props: { ohms: 100, posicion: 50, forma: 'rotativo' }, etiquetas: ['reostato'], desc: 'Resistencia variable de potencia: se usa con solo dos terminales (extremo y cursor).', uso: 'Regular corriente en cargas sencillas.' },
    { id: 'ldr', familia: 'ldr', nombre: 'Fotorresistencia LDR (GL5528)', categoria: 'resistencias', destacado: true, ficha: 'basicos', props: { lux: 300 }, etiquetas: ['ldr', 'fotoresistencia', 'luz', 'sensor'],
      desc: 'Su resistencia baja cuando recibe más luz.', uso: 'Detectar si es de día o de noche; encender luces automáticas.',
      datos: [['Resistencia con luz (10 lux)', '8–20 kΩ'], ['Resistencia a oscuras', '≈ 1 MΩ'], ['Voltaje máximo', '150 V']] },
    { id: 'termistor-ntc', familia: 'termistor', nombre: 'Termistor NTC 10 kΩ', categoria: 'resistencias', props: { tipo: 'ntc', r25: 10000, beta: 3950 }, etiquetas: ['ntc', 'termistor', 'temperatura'],
      desc: 'Su resistencia baja cuando sube la temperatura.', uso: 'Medir temperatura con un divisor de voltaje.', datos: [['R a 25 °C', '10 kΩ'], ['Beta', '3950 K']] },
    { id: 'termistor-ptc', familia: 'termistor', nombre: 'Termistor PTC', categoria: 'resistencias', props: { tipo: 'ptc', r25: 100 }, etiquetas: ['ptc', 'termistor'], desc: 'Su resistencia sube con la temperatura.', uso: 'Protección contra sobrecalentamiento.' },
    { id: 'varistor', familia: 'generico2', nombre: 'Varistor (MOV)', categoria: 'resistencias', forma: 'disco', color: '#2a5fd6', texto: '10D', span: 10, modelo: { tipo: 'abierto' }, etiquetas: ['varistor', 'mov', 'proteccion'], desc: 'Conduce solo cuando el voltaje supera un límite: absorbe picos.', uso: 'Proteger fuentes contra picos de la red eléctrica.' },
    { id: 'fusible-reseteable', familia: 'generico2', nombre: 'Fusible reseteable (PTC) 500 mA', categoria: 'carga', forma: 'disco', color: '#e3b21c', texto: '050', span: 10, modelo: { tipo: 'fusible', r: 0.3, ihold: 0.5 }, etiquetas: ['polyfuse', 'fusible', 'ptc'], desc: 'Se "abre" si pasa demasiada corriente y se recupera al enfriarse.', uso: 'Proteger puertos USB y baterías.' },
    { id: 'fusible-vidrio', familia: 'generico2', nombre: 'Fusible de vidrio 1 A', categoria: 'carga', forma: 'tubo', span: 50, modelo: { tipo: 'fusible', r: 0.1, ihold: 1 }, etiquetas: ['fusible', 'vidrio', 'portafusibles'], desc: 'Hilo que se funde si la corriente pasa del límite.', uso: 'Proteger un circuito contra cortocircuitos.' }
  ]);

  /* ============================================== CAPACITORES ====================================== */
  function C(id, nombre, f, v, forma, extra) {
    return LAB.util.mezclar({ id: id, familia: 'capacitor', nombre: nombre, categoria: 'capacitores', ficha: 'basicos', props: { faradios: f, vmax: v, forma: forma },
      etiquetas: ['capacitor', 'condensador', forma], desc: 'Guarda energía eléctrica por un momento.', uso: 'Filtrar ruido, estabilizar la alimentación, temporizar.' }, extra);
  }
  LAB.piezas([
    C('capacitor-ceramico-104', 'Capacitor cerámico 100 nF (104)', 1e-7, 50, 'ceramico', { destacado: true, desc: 'Capacitor pequeño sin polaridad. "104" significa 10 × 10⁴ pF = 100 nF.', uso: 'Desacoplo: junto a los pines de alimentación de cada chip.', datos: [['Código', '104 = 100 nF'], ['Polaridad', 'No'], ['Voltaje máximo', '50 V']] }),
    C('capacitor-ceramico-22p', 'Capacitor cerámico 22 pF', 22e-12, 50, 'ceramico', { datos: [['Uso típico', 'Junto a cristales de 16 MHz']] }),
    C('capacitor-multicapa', 'Capacitor multicapa (MLCC) 1 µF', 1e-6, 25, 'multicapa'),
    C('capacitor-pelicula', 'Capacitor de película 100 nF', 1e-7, 100, 'pelicula', { desc: 'Capacitor muy estable, sin polaridad.', uso: 'Filtros de audio y temporizadores precisos.' }),
    C('capacitor-electrolitico-10u', 'Capacitor electrolítico 10 µF', 1e-5, 25, 'electrolitico', { desc: 'Capacitor con polaridad: la franja marca la pata negativa (−).', uso: 'Filtrar la alimentación.', datos: [['Polaridad', 'Sí: pata larga = +, franja = −'], ['Voltaje máximo', '25 V']] }),
    C('capacitor-electrolitico-100u', 'Capacitor electrolítico 100 µF', 1e-4, 25, 'electrolitico', { destacado: true, desc: 'Capacitor con polaridad: la franja marca la pata negativa (−).', uso: 'Junto a motores y servos para evitar caídas de voltaje.', datos: [['Polaridad', 'Sí'], ['Voltaje máximo', '25 V']] }),
    C('capacitor-electrolitico-1000u', 'Capacitor electrolítico 1000 µF', 1e-3, 16, 'electrolitico', { datos: [['Polaridad', 'Sí'], ['Voltaje máximo', '16 V']] }),
    C('capacitor-tantalio', 'Capacitor de tantalio 10 µF', 1e-5, 16, 'tantalio', { desc: 'Capacitor polarizado pequeño y estable. El "+" está marcado.', datos: [['Polaridad', 'Sí (marca +)']] }),
    C('capacitor-smd', 'Capacitor SMD 100 nF', 1e-7, 50, 'smd'),
    C('supercapacitor', 'Supercapacitor 1 F 5.5 V', 1, 5.5, 'super', { desc: 'Guarda mucha más energía que un capacitor normal; parecido a una batería pequeña.', uso: 'Respaldo de reloj o de memoria.', datos: [['Voltaje máximo', '5.5 V']] }),
    { id: 'inductor-axial', familia: 'generico2', nombre: 'Inductor axial 100 µH', categoria: 'capacitores', forma: 'axial', color: '#2f8f5a', texto: '101', span: 40, modelo: { tipo: 'R', r: 1.2 }, etiquetas: ['inductor', 'bobina'], desc: 'Bobina que se opone a los cambios de corriente.', uso: 'Filtros y convertidores de voltaje.' },
    { id: 'bobina-toroidal', familia: 'generico2', nombre: 'Bobina toroidal', categoria: 'capacitores', forma: 'toroide', span: 20, modelo: { tipo: 'R', r: 0.1 }, etiquetas: ['toroide', 'bobina'], desc: 'Alambre enrollado sobre un anillo de ferrita.', uso: 'Convertidores buck y boost.' },
    { id: 'ferrita', familia: 'generico2', nombre: 'Perla de ferrita', categoria: 'capacitores', forma: 'perla', span: 30, modelo: { tipo: 'R', r: 0.05 }, etiquetas: ['ferrita'], desc: 'Absorbe ruido de alta frecuencia en un cable.', uso: 'Reducir interferencia.' },
    { id: 'cristal-16mhz', familia: 'generico2', nombre: 'Cristal de cuarzo 16 MHz', categoria: 'capacitores', forma: 'cristal', texto: '16.000', span: 20, modelo: { tipo: 'abierto' }, etiquetas: ['cristal', 'oscilador', 'hc-49'], desc: 'Vibra a una frecuencia exacta: es el "reloj" del microcontrolador.', uso: 'Junto al ATmega328P con dos capacitores de 22 pF.' },
    { id: 'cristal-32k', familia: 'generico2', nombre: 'Cristal de reloj 32.768 kHz', categoria: 'capacitores', forma: 'caja', color: '#8c9097', texto: '32k', span: 10, modelo: { tipo: 'abierto' }, etiquetas: ['cristal', 'rtc'], desc: 'Cristal para relojes: 32 768 oscilaciones por segundo.', uso: 'Relojes de tiempo real.' },
    { id: 'resonador', familia: 'generico2', nombre: 'Resonador cerámico 16 MHz', categoria: 'capacitores', forma: 'caja', color: '#2a5fd6', texto: '16M', span: 20, modelo: { tipo: 'abierto' }, etiquetas: ['resonador'], desc: 'Alternativa económica al cristal.', uso: 'Reloj de microcontroladores.' }
  ]);

  /* ============================================== DIODOS Y LEDS ==================================== */
  function D(id, nombre, op) {
    return LAB.util.mezclar({ id: id, familia: 'diodo', nombre: nombre, categoria: 'diodos', ficha: 'basicos', etiquetas: ['diodo'], desc: 'Deja pasar la corriente en un solo sentido: del ánodo al cátodo (franja).', uso: 'Proteger contra polaridad invertida y picos de motores.' }, op);
  }
  LAB.piezas([
    D('diodo-1n4007', 'Diodo rectificador 1N4007', { marca: '4007', vf: 0.8, imax: 1, vrrm: 1000, destacado: true, etiquetas: ['diodo', '1n4007', 'rectificador', 'flyback'], datos: [['Corriente máxima', '1 A'], ['Voltaje inverso', '1000 V'], ['Caída típica', '0.7–1.0 V']] }),
    D('diodo-1n4148', 'Diodo de señal 1N4148', { vidrio: true, vf: 0.7, imax: 0.3, vrrm: 100, etiquetas: ['diodo', '1n4148', 'señal'], datos: [['Corriente máxima', '300 mA'], ['Voltaje inverso', '100 V']] }),
    D('diodo-schottky', 'Diodo Schottky 1N5819', { marca: '5819', vf: 0.35, imax: 1, vrrm: 40, etiquetas: ['schottky', '1n5819'], desc: 'Diodo rápido con poca caída de voltaje (≈ 0.3 V).', datos: [['Caída', '≈ 0.3–0.45 V'], ['Voltaje inverso', '40 V']] }),
    D('diodo-zener-5v1', 'Diodo Zener 5.1 V (1N4733)', { vidrio: true, color: '#e0782a', vf: 0.7, vz: 5.1, imax: 0.17, etiquetas: ['zener', '1n4733'], desc: 'Conduce al revés al llegar a 5.1 V: sirve para fijar un voltaje.', uso: 'Referencias de voltaje y protección de entradas.', datos: [['Voltaje zener', '5.1 V'], ['Potencia', '1 W']] }),
    D('diodo-tvs', 'Diodo TVS (P6KE)', { marca: 'P6KE', vf: 0.8, vz: 15, imax: 5, etiquetas: ['tvs', 'proteccion'], desc: 'Absorbe picos de voltaje muy rápidos.', uso: 'Proteger entradas contra descargas.' }),
    { id: 'puente-rectificador', familia: 'dip', nombre: 'Puente rectificador (DB107)', categoria: 'diodos', marca: 'DB107', pines: ['AC1', '-', 'AC2', '+'], ancho: 30, etiquetas: ['puente', 'rectificador'], desc: 'Cuatro diodos que convierten corriente alterna en directa.', uso: 'Fuentes de alimentación.' }
  ]);
  function L(id, nombre, props, op) {
    return LAB.util.mezclar({ id: id, familia: 'led', nombre: nombre, categoria: 'diodos', ficha: 'basicos', props: props, etiquetas: ['led', 'luz'],
      desc: 'Diodo que emite luz. Necesita una resistencia en serie; la pata larga es el positivo.', uso: 'Indicadores, iluminación, señales.',
      datos: [['Corriente recomendada', '10–20 mA'], ['Corriente máxima', '30 mA'], ['Caída (rojo)', '≈ 2.0 V'], ['Caída (azul/blanco)', '≈ 3.1 V'], ['Voltaje inverso máximo', '5 V']] }, op);
  }
  LAB.piezas([
    L('led-5mm', 'LED 5 mm', { color: 'rojo', tam: 5 }, { destacado: true }),
    L('led-3mm', 'LED 3 mm', { color: 'verde', tam: 3 }),
    L('led-10mm', 'LED 10 mm', { color: 'amarillo', tam: 10 }),
    L('led-alto-brillo', 'LED de alto brillo (blanco)', { color: 'blanco', tam: 5 }, { etiquetas: ['led', 'alto brillo'] }),
    L('led-ir', 'LED infrarrojo 940 nm', { color: 'ir', tam: 5 }, { etiquetas: ['led', 'infrarrojo', 'ir'], desc: 'Emite luz infrarroja (invisible para el ojo).', uso: 'Controles remotos y sensores de obstáculos.' }),
    L('led-uv', 'LED ultravioleta', { color: 'uv', tam: 5 }, { etiquetas: ['led', 'uv'] }),
    L('led-parpadeo', 'LED de parpadeo automático', { color: 'rojo', tam: 5, tipo: 'parpadeo' }, { etiquetas: ['led', 'parpadeo', 'flash'], desc: 'Trae un chip adentro que lo hace parpadear solo.' }),
    { id: 'led-rgb-catodo', familia: 'led-rgb', nombre: 'LED RGB cátodo común', categoria: 'diodos', ficha: 'basicos', props: { comun: 'catodo' }, destacado: true, etiquetas: ['rgb', 'led', 'colores'],
      desc: 'Tres LEDs (rojo, verde y azul) en una sola pieza. La pata larga va a tierra (GND).', uso: 'Mezclar colores con PWM.', datos: [['Patas', 'R · común · G · B'], ['Corriente por color', '20 mA máx.']] },
    { id: 'led-rgb-anodo', familia: 'led-rgb', nombre: 'LED RGB ánodo común', categoria: 'diodos', ficha: 'basicos', props: { comun: 'anodo' }, etiquetas: ['rgb', 'led'], desc: 'LED RGB cuya pata larga va al positivo. Cada color se enciende con LOW.', uso: 'Mezclar colores.' },
    { id: 'led-bicolor', familia: 'led-rgb', nombre: 'LED bicolor (rojo/verde)', categoria: 'diodos', props: { comun: 'catodo' }, etiquetas: ['bicolor'], desc: 'Dos LEDs en una pieza (aquí se usa con el canal azul apagado).', uso: 'Indicadores de dos estados.' },
    { id: 'barra-leds', familia: 'barra-led', nombre: 'Barra de 10 LEDs', categoria: 'diodos', etiquetas: ['bargraph', 'barra', 'vumetro'], desc: 'Diez LEDs en línea en un encapsulado DIP.', uso: 'Vúmetros e indicadores de nivel.' },
    { id: 'display-7seg-1', familia: 'siete-seg', nombre: 'Display de 7 segmentos (1 dígito)', categoria: 'pantallas', props: { comun: 'catodo' }, destacado: true, etiquetas: ['7 segmentos', 'display', '5161'],
      desc: 'Ocho LEDs con forma de número (a–g y punto). Cada segmento necesita su resistencia.', uso: 'Mostrar números.', datos: [['Común', 'Cátodo (5161AS) o ánodo (5161BS)'], ['Corriente por segmento', '10–20 mA']] },
    { id: 'laser-diodo', familia: 'generico2', nombre: 'Módulo diodo láser 5 V', categoria: 'diodos', forma: 'caja', color: '#8c9097', texto: 'LASER', span: 10, modelo: { tipo: 'R', r: 160 }, etiquetas: ['laser'], desc: 'Emite un haz de luz concentrado. ¡Nunca apuntes a los ojos!', uso: 'Señalización y sensores de barrera.' },
    { id: 'fotodiodo', familia: 'generico2', nombre: 'Fotodiodo', categoria: 'diodos', forma: 'disco', color: '#3a3346', texto: 'PD', span: 10, modelo: { tipo: 'abierto' }, etiquetas: ['fotodiodo'], desc: 'Genera una pequeña corriente con la luz.', uso: 'Sensores de luz rápidos.' },
    { id: 'fototransistor', familia: 'generico2', nombre: 'Fototransistor', categoria: 'diodos', forma: 'disco', color: '#1d1d20', texto: 'PT', span: 10, modelo: { tipo: 'abierto' }, etiquetas: ['fototransistor'], desc: 'Transistor que se activa con la luz.', uso: 'Detectores de luz e infrarrojo.' }
  ]);

  /* =========================================== TRANSISTORES Y MOSFET =============================== */
  function T(id, nombre, fam, pines, modelo, op) {
    return LAB.util.mezclar({ id: id, familia: fam, nombre: nombre, categoria: 'transistores', ficha: 'basicos', pines: pines, modelo: modelo }, op);
  }
  var npnD = 'Transistor NPN: una corriente pequeña en la base controla una grande del colector al emisor.';
  var pnpD = 'Transistor PNP: se activa cuando la base está más baja que el emisor.';
  LAB.piezas([
    T('2n2222', 'Transistor NPN 2N2222', 'to92', ['E', 'B', 'C'], { tipo: 'npn', beta: 150 }, { marca: '2N2222', icmax: 0.6, destacado: true, nombresPin: ['Emisor', 'Base', 'Colector'], etiquetas: ['npn', '2n2222', 'transistor'], desc: npnD, uso: 'Encender cargas de hasta ~500 mA desde un pin.', datos: [['Corriente de colector', '600 mA'], ['Voltaje CE', '40 V'], ['Ganancia (hFE)', '100–300'], ['Patas (cara plana al frente)', 'E · B · C']] }),
    T('bc547', 'Transistor NPN BC547', 'to92', ['C', 'B', 'E'], { tipo: 'npn', beta: 200 }, { marca: 'BC547', icmax: 0.1, nombresPin: ['Colector', 'Base', 'Emisor'], etiquetas: ['npn', 'bc547'], desc: npnD, uso: 'Señales y cargas pequeñas (≤ 100 mA).', datos: [['Corriente de colector', '100 mA'], ['Patas', 'C · B · E']] }),
    T('2n3904', 'Transistor NPN 2N3904', 'to92', ['E', 'B', 'C'], { tipo: 'npn', beta: 150 }, { marca: '2N3904', icmax: 0.2, nombresPin: ['Emisor', 'Base', 'Colector'], etiquetas: ['npn', '2n3904'], desc: npnD, uso: 'Conmutación de cargas pequeñas.', datos: [['Corriente de colector', '200 mA'], ['Patas', 'E · B · C']] }),
    T('2n2907', 'Transistor PNP 2N2907', 'to92', ['E', 'B', 'C'], { tipo: 'pnp', beta: 150 }, { marca: '2N2907', icmax: 0.6, nombresPin: ['Emisor', 'Base', 'Colector'], etiquetas: ['pnp', '2n2907'], desc: pnpD, uso: 'Conmutar el lado positivo de una carga.', datos: [['Corriente de colector', '600 mA']] }),
    T('bc557', 'Transistor PNP BC557', 'to92', ['C', 'B', 'E'], { tipo: 'pnp', beta: 200 }, { marca: 'BC557', icmax: 0.1, nombresPin: ['Colector', 'Base', 'Emisor'], etiquetas: ['pnp', 'bc557'], desc: pnpD, uso: 'Señales pequeñas.' }),
    T('2n7000', 'MOSFET N 2N7000', 'to92', ['S', 'G', 'D'], { tipo: 'nmos', vth: 2.1, vfull: 4.5, ron: 1.8 }, { marca: '2N7000', nombresPin: ['Fuente', 'Compuerta', 'Drenador'], etiquetas: ['mosfet', '2n7000', 'nivel logico'], desc: 'MOSFET pequeño que se controla con voltaje (casi no consume corriente en la compuerta).', uso: 'Convertidores de nivel y cargas de hasta 200 mA.', datos: [['Corriente', '200 mA'], ['Vgs umbral', '0.8–3 V']] }),
    T('tip120', 'Darlington NPN TIP120', 'to220', ['B', 'C', 'E'], { tipo: 'npn', beta: 1000, vbe: 1.4 }, { marca: 'TIP120', icmax: 5, nombresPin: ['Base', 'Colector', 'Emisor'], etiquetas: ['darlington', 'tip120', 'motor'], desc: 'Dos transistores en uno: con muy poca corriente controla hasta 5 A.', uso: 'Motores, tiras LED y solenoides.', datos: [['Corriente de colector', '5 A'], ['Ganancia', '≈ 1000'], ['Patas', 'B · C · E']] }),
    T('tip122', 'Darlington NPN TIP122', 'to220', ['B', 'C', 'E'], { tipo: 'npn', beta: 1000, vbe: 1.4 }, { marca: 'TIP122', icmax: 5, nombresPin: ['Base', 'Colector', 'Emisor'], etiquetas: ['darlington', 'tip122'], desc: 'Darlington de 100 V y 5 A.', uso: 'Cargas grandes desde un microcontrolador.' }),
    T('tip31', 'Transistor de potencia NPN TIP31', 'to220', ['B', 'C', 'E'], { tipo: 'npn', beta: 25 }, { marca: 'TIP31C', icmax: 3, nombresPin: ['Base', 'Colector', 'Emisor'], etiquetas: ['tip31', 'potencia'], desc: npnD, uso: 'Amplificadores y conmutación de 3 A.' }),
    T('tip41', 'Transistor de potencia NPN TIP41', 'to220', ['B', 'C', 'E'], { tipo: 'npn', beta: 25 }, { marca: 'TIP41C', icmax: 6, nombresPin: ['Base', 'Colector', 'Emisor'], etiquetas: ['tip41', 'potencia'], desc: npnD, uso: 'Conmutación de hasta 6 A.' }),
    T('irf520', 'MOSFET N IRF520', 'to220', ['G', 'D', 'S'], { tipo: 'nmos', vth: 3, vfull: 10, ron: 0.27 }, { marca: 'IRF520', nombresPin: ['Compuerta', 'Drenador', 'Fuente'], etiquetas: ['mosfet', 'irf520'], desc: 'MOSFET de potencia. Ojo: con 5 V en la compuerta no abre por completo.', uso: 'Cargas de 12 V con una fuente de compuerta de 10 V.', datos: [['Corriente', '9 A'], ['Vgs para abrir por completo', '10 V']] }),
    T('irfz44n', 'MOSFET N IRFZ44N', 'to220', ['G', 'D', 'S'], { tipo: 'nmos', vth: 3, vfull: 10, ron: 0.0175 }, { marca: 'IRFZ44N', nombresPin: ['Compuerta', 'Drenador', 'Fuente'], etiquetas: ['mosfet', 'irfz44n'], desc: 'MOSFET de 49 A. Necesita 10 V en la compuerta para abrir por completo.', uso: 'Motores y tiras LED grandes.' }),
    T('irlz44n', 'MOSFET N de nivel lógico IRLZ44N', 'to220', ['G', 'D', 'S'], { tipo: 'nmos', vth: 1.5, vfull: 4, ron: 0.025 }, { marca: 'IRLZ44N', destacado: true, nombresPin: ['Compuerta', 'Drenador', 'Fuente'], etiquetas: ['mosfet', 'irlz44n', 'nivel logico'], desc: 'MOSFET que abre por completo con 5 V: ideal para Arduino.', uso: 'Controlar motores y tiras LED con PWM.', datos: [['Corriente', '47 A'], ['Vgs para abrir', '4–5 V']] }),
    T('irf9540', 'MOSFET P IRF9540', 'to220', ['G', 'D', 'S'], { tipo: 'pmos', vth: 3, vfull: 10, ron: 0.2 }, { marca: 'IRF9540', nombresPin: ['Compuerta', 'Drenador', 'Fuente'], etiquetas: ['mosfet', 'canal p', 'irf9540'], desc: 'MOSFET de canal P: conmuta el lado positivo.', uso: 'Interruptores del lado alto.' })
  ]);
  LAB.piezas([
    { id: 'jfet-2n5457', familia: 'to92', nombre: 'JFET canal N 2N5457', categoria: 'transistores', marca: '2N5457', pines: ['D', 'S', 'G'], modelo: {}, etiquetas: ['jfet'], desc: 'Transistor de efecto de campo de unión.', uso: 'Preamplificadores de audio.' },
    { id: 'scr-c106', familia: 'to92', nombre: 'SCR C106', categoria: 'transistores', marca: 'C106', pines: ['K', 'A', 'G'], modelo: {}, etiquetas: ['scr', 'tiristor'], desc: 'Interruptor que, una vez disparado, sigue conduciendo.', uso: 'Control de potencia en CA.' },
    { id: 'triac-bt136', familia: 'to220', nombre: 'TRIAC BT136', categoria: 'transistores', marca: 'BT136', pines: ['T1', 'T2', 'G'], modelo: {}, etiquetas: ['triac'], desc: 'Interruptor para corriente alterna.', uso: 'Dimmers y control de focos.' },
    { id: 'igbt', familia: 'to220', nombre: 'IGBT (G4PC30)', categoria: 'transistores', marca: 'IGBT', pines: ['G', 'C', 'E'], modelo: { tipo: 'nmos', d: 'C', s: 'E', g: 'G', vth: 5, vfull: 12, ron: 0.1 }, etiquetas: ['igbt'], desc: 'Mezcla de MOSFET y transistor para voltajes altos.', uso: 'Inversores y soldadoras.' },
    { id: 'diac-db3', familia: 'generico2', nombre: 'DIAC DB3', categoria: 'transistores', forma: 'axial', color: '#e0782a', texto: 'DB3', span: 40, modelo: { tipo: 'abierto' }, etiquetas: ['diac'], desc: 'Conduce en ambos sentidos al pasar de ~32 V.', uso: 'Disparo de TRIACs.' },
    { id: 'pc817', familia: 'dip', nombre: 'Optoacoplador PC817', categoria: 'transistores', marca: 'PC817', pines: ['A', 'K', 'E', 'C'], etiquetas: ['optoacoplador', 'pc817'], desc: 'Conecta dos circuitos con luz, sin unirlos eléctricamente.', uso: 'Aislar el Arduino de cargas de otro voltaje.' },
    { id: '4n35', familia: 'dip', nombre: 'Optoacoplador 4N35', categoria: 'transistores', marca: '4N35', pines: ['A', 'K', 'NC', 'E', 'C', 'B'], etiquetas: ['optoacoplador', '4n35'], desc: 'Optoacoplador con salida a transistor.', uso: 'Aislamiento de señales.' },
    { id: 'moc3021', familia: 'dip', nombre: 'Optoacoplador MOC3021 (triac)', categoria: 'transistores', marca: 'MOC3021', pines: ['A', 'K', 'NC', 'MT1', 'NC', 'MT2'], etiquetas: ['moc3021', 'optotriac'], desc: 'Optoacoplador con salida a TRIAC para controlar CA.', uso: 'Encender cargas de 127 V de forma aislada.' }
  ]);

  /* ========================================== CIRCUITOS INTEGRADOS ================================= */
  function CI(id, nombre, pines, op) {
    return LAB.util.mezclar({ id: id, familia: 'dip', nombre: nombre, categoria: 'integrados', marca: id.toUpperCase().replace(/-/g, ''), pines: pines.split(','), vcc: [4.5, 5.5], icc: 0.005, etiquetas: ['ci', 'chip', id] }, op);
  }
  var HC14 = '1A,1Y,2A,2Y,3A,3Y,GND,4Y,4A,5Y,5A,6Y,6A,VCC';
  LAB.piezas([
    CI('ne555', 'Temporizador NE555', 'GND,TRIG,OUT,RESET,CTRL,THR,DIS,VCC', { marca: 'NE555', vcc: [4.5, 16], icc: 0.006, destacado: true, ficha: 'basicos', desc: 'El temporizador más famoso: genera pulsos y retardos.', uso: 'Hacer parpadear LEDs, generar tonos, retardos.', datos: [['Alimentación', '4.5–16 V'], ['Corriente de salida', '200 mA']] }),
    CI('ne556', 'Doble temporizador NE556', 'DIS1,THR1,CTRL1,RESET1,OUT1,TRIG1,GND,TRIG2,OUT2,RESET2,CTRL2,THR2,DIS2,VCC', { marca: 'NE556', vcc: [4.5, 16], desc: 'Dos 555 en un solo chip.' }),
    CI('lm358', 'Amplificador operacional doble LM358', 'OUT1,IN1-,IN1+,GND,IN2+,IN2-,OUT2,VCC', { marca: 'LM358', vcc: [3, 32], icc: 0.0007, desc: 'Dos amplificadores operacionales que funcionan con una sola fuente.', uso: 'Amplificar señales de sensores y comparar voltajes.' }),
    CI('lm324', 'Amplificador operacional cuádruple LM324', 'OUT1,IN1-,IN1+,VCC,IN2+,IN2-,OUT2,OUT3,IN3-,IN3+,GND,IN4+,IN4-,OUT4', { marca: 'LM324', vcc: [3, 32], desc: 'Cuatro amplificadores operacionales.' }),
    CI('lm741', 'Amplificador operacional LM741', 'NULL1,IN-,IN+,V-,NULL2,OUT,V+,NC', { marca: 'LM741', vcc: [10, 36], desc: 'El amplificador operacional clásico (requiere fuente doble).' }),
    CI('lm393', 'Comparador doble LM393', 'OUT1,IN1-,IN1+,GND,IN2+,IN2-,OUT2,VCC', { marca: 'LM393', vcc: [2, 36], desc: 'Compara dos voltajes y dice cuál es mayor (salida colector abierto).', uso: 'Módulos de sensores con salida digital.' }),
    CI('lm311', 'Comparador LM311', 'GND,IN+,IN-,V-,BAL,BAL/STB,OUT,VCC', { marca: 'LM311', vcc: [5, 30] }),
    CI('tl072', 'Amplificador operacional TL072', 'OUT1,IN1-,IN1+,V-,IN2+,IN2-,OUT2,V+', { marca: 'TL072', vcc: [10, 36], desc: 'Amplificador operacional de bajo ruido para audio.' }),
    CI('ne5532', 'Amplificador operacional NE5532', 'OUT1,IN1-,IN1+,V-,IN2+,IN2-,OUT2,V+', { marca: 'NE5532', vcc: [10, 44], desc: 'Amplificador operacional de audio de alta calidad.' }),
    CI('74hc595', 'Registro de desplazamiento 74HC595', 'QB,QC,QD,QE,QF,QG,QH,GND,QH\',SRCLR,SRCLK,RCLK,OE,SER,QA,VCC', { modelo: { tipo: 'logica', chip: '595' }, marca: '74HC595', vcc: [2, 6], destacado: true, desc: 'Convierte 3 pines del Arduino en 8 salidas.', uso: 'Controlar muchos LEDs o displays con pocos pines.' }),
    CI('74hc165', 'Registro de entrada 74HC165', 'SH/LD,CLK,E,F,G,H,QH\',GND,QH,SER,A,B,C,D,CLKINH,VCC', { modelo: { tipo: 'logica', chip: '165' }, marca: '74HC165', vcc: [2, 6], desc: 'Lee 8 entradas con solo 3 pines.' }),
    CI('74hc00', 'Compuerta NAND 74HC00', '1A,1B,1Y,2A,2B,2Y,GND,3Y,3A,3B,4Y,4A,4B,VCC', { modelo: { tipo: 'logica', chip: '00' }, marca: '74HC00', vcc: [2, 6], desc: 'Cuatro compuertas NAND de 2 entradas.' }),
    CI('74hc04', 'Compuerta NOT 74HC04', HC14, { modelo: { tipo: 'logica', chip: '04' }, marca: '74HC04', vcc: [2, 6], desc: 'Seis inversores (compuertas NOT).' }),
    CI('74hc08', 'Compuerta AND 74HC08', '1A,1B,1Y,2A,2B,2Y,GND,3Y,3A,3B,4Y,4A,4B,VCC', { modelo: { tipo: 'logica', chip: '08' }, marca: '74HC08', vcc: [2, 6], desc: 'Cuatro compuertas AND de 2 entradas.' }),
    CI('74hc14', 'Inversor Schmitt 74HC14', HC14, { modelo: { tipo: 'logica', chip: '14' }, marca: '74HC14', vcc: [2, 6], desc: 'Seis inversores con histéresis: limpian señales ruidosas.', uso: 'Eliminar rebotes de botones.' }),
    CI('74hc74', 'Flip-flop D doble 74HC74', '1CLR,1D,1CLK,1PRE,1Q,1Q\',GND,2Q\',2Q,2PRE,2CLK,2D,2CLR,VCC', { modelo: { tipo: 'logica', chip: '7474' }, marca: '74HC74', vcc: [2, 6] }),
    CI('74hc138', 'Decodificador 3 a 8 74HC138', 'A,B,C,G2A,G2B,G1,Y7,GND,Y6,Y5,Y4,Y3,Y2,Y1,Y0,VCC', { modelo: { tipo: 'logica', chip: '138' }, marca: '74HC138', vcc: [2, 6] }),
    CI('74hc4051', 'Multiplexor analógico 74HC4051', 'Y4,Y6,Z,Y7,Y5,E,VEE,GND,S2,S1,S0,Y3,Y0,Y1,Y2,VCC', { modelo: { tipo: 'logica', chip: '4051' }, marca: '74HC4051', vcc: [2, 6], desc: 'Conecta una entrada analógica a 8 canales.' }),
    CI('cd4017', 'Contador de décadas CD4017', 'Q5,Q1,Q0,Q2,Q6,Q7,Q3,VSS,Q8,Q4,Q9,CO,CLKINH,CLK,RST,VDD', { modelo: { tipo: 'logica', chip: '4017' }, marca: 'CD4017', vcc: [3, 15], desc: 'Avanza una salida en cada pulso (0 a 9).', uso: 'Secuenciadores de luces.' }),
    CI('cd4511', 'Decodificador BCD a 7 segmentos CD4511', 'B,C,LT,BI,LE,D,A,VSS,e,d,c,b,a,g,f,VDD', { modelo: { tipo: 'logica', chip: '4511' }, marca: 'CD4511', vcc: [3, 15] }),
    CI('cd4060', 'Contador con oscilador CD4060', 'Q12,Q13,Q14,Q6,Q5,Q7,Q4,VSS,PHI0,PHI0\',PHI1,RST,Q9,Q8,Q10,VDD', { modelo: { tipo: 'logica', chip: '4060' }, marca: 'CD4060', vcc: [3, 15] }),
    CI('uln2003', 'Arreglo Darlington ULN2003', 'IN1,IN2,IN3,IN4,IN5,IN6,IN7,GND,COM,OUT7,OUT6,OUT5,OUT4,OUT3,OUT2,OUT1', { modelo: { tipo: 'logica', chip: 'uln2003' }, marca: 'ULN2003', vcc: null, desc: 'Siete transistores Darlington con diodos: maneja relevadores y motores paso a paso.', uso: 'Motor 28BYJ-48, relevadores.' }),
    CI('uln2803', 'Arreglo Darlington ULN2803', 'IN1,IN2,IN3,IN4,IN5,IN6,IN7,IN8,GND,COM,OUT8,OUT7,OUT6,OUT5,OUT4,OUT3,OUT2,OUT1', { modelo: { tipo: 'logica', chip: 'uln2803' }, marca: 'ULN2803', vcc: null, desc: 'Ocho canales Darlington.' }),
    CI('l293d', 'Puente H doble L293D', 'EN1,IN1,OUT1,GND,GND,OUT2,IN2,VS,EN2,IN3,OUT3,GND,GND,OUT4,IN4,VSS', { marca: 'L293D', vcc: null, destacado: true, desc: 'Controla dos motores DC en ambos sentidos (600 mA por canal).', uso: 'Robots pequeños.',
      modelo: { tipo: 'puente-h', vm: 'VS', gnd: 'GND_4', logica: 'VSS', caida: 1.4, canales: [{ en: 'EN1', in1: 'IN1', in2: 'IN2', o1: 'OUT1', o2: 'OUT2' }, { en: 'EN2', in1: 'IN3', in2: 'IN4', o1: 'OUT3', o2: 'OUT4' }] } }),
    CI('mcp23017', 'Expansor de E/S I2C MCP23017', 'GPB0,GPB1,GPB2,GPB3,GPB4,GPB5,GPB6,GPB7,VDD,VSS,NC,SCL,SDA,NC,A0,A1,A2,RESET,INTB,INTA,GPA0,GPA1,GPA2,GPA3,GPA4,GPA5,GPA6,GPA7', { marca: 'MCP23017', vcc: [1.8, 5.5], desc: '16 pines extra controlados por I2C.' }),
    CI('pcf8574', 'Expansor I2C PCF8574', 'A0,A1,A2,P0,P1,P2,P3,VSS,P4,P5,P6,P7,INT,SCL,SDA,VDD', { modelo: { tipo: 'logica', chip: 'pcf8574' }, marca: 'PCF8574', vcc: [2.5, 6], desc: '8 pines extra por I2C (es el chip de los adaptadores LCD I2C).' }),
    CI('mcp3008', 'ADC de 8 canales MCP3008', 'CH0,CH1,CH2,CH3,CH4,CH5,CH6,CH7,DGND,CS,DIN,DOUT,CLK,AGND,VREF,VDD', { modelo: { tipo: 'logica', chip: 'mcp3008' }, marca: 'MCP3008', vcc: [2.7, 5.5], desc: 'Convertidor analógico a digital de 10 bits por SPI.' }),
    CI('ds3231-chip', 'Reloj de tiempo real DS3231 (chip)', '32K,VCC,INT,RST,NC,NC,NC,NC,NC,NC,NC,NC,GND,VBAT,SDA,SCL', { marca: 'DS3231', vcc: [2.3, 5.5], desc: 'Reloj muy preciso con compensación de temperatura.' }),
    CI('max7219', 'Controlador de LEDs MAX7219', 'DIN,DIG0,DIG4,GND,DIG6,DIG2,DIG3,DIG7,GND,DIG5,DIG1,LOAD,CLK,SEGA,SEGF,SEGB,SEGG,ISET,V+,SEGC,SEGE,SEGDP,SEGD,DOUT', { marca: 'MAX7219', vcc: [4, 5.5], ancho: 30, desc: 'Maneja una matriz 8×8 o 8 dígitos de 7 segmentos por SPI.' }),
    CI('tlc5940', 'Controlador PWM de 16 canales TLC5940', 'OUT1,OUT2,OUT3,OUT4,OUT5,OUT6,OUT7,OUT8,OUT9,OUT10,OUT11,OUT12,OUT13,OUT14,OUT15,SIN,SCLK,XLAT,BLANK,GND,VCC,IREF,DCPRG,GSCLK,SOUT,XERR,OUT0,VPRG', { marca: 'TLC5940', vcc: [3, 5.5] }),
    CI('lm386', 'Amplificador de audio LM386', 'GAIN,IN-,IN+,GND,OUT,VS,BYP,GAIN', { marca: 'LM386', vcc: [4, 12], desc: 'Amplificador pequeño para bocinas de 8 Ω.' }),
    CI('attiny85', 'Microcontrolador ATtiny85', 'PB5/RST,PB3,PB4,GND,PB0,PB1,PB2,VCC', { marca: 'ATtiny85', vcc: [2.7, 5.5], desc: 'Microcontrolador de 8 patas que se programa como un Arduino.', uso: 'Proyectos diminutos.' }),
    CI('atmega328p', 'Microcontrolador ATmega328P (DIP-28)', 'RESET,RXD/PD0,TXD/PD1,PD2,PD3,PD4,VCC,GND,XTAL1,XTAL2,PD5,PD6,PD7,PB0,PB1,PB2,PB3,PB4,PB5,AVCC,AREF,GND,PC0,PC1,PC2,PC3,PC4,PC5', { marca: 'ATMEGA328P', vcc: [1.8, 5.5], desc: 'El chip del Arduino Uno, para armar tu propio Arduino en protoboard.' })
  ]);

  /* ======================================= REGULADORES Y CONVERTIDORES ============================= */
  function REG(id, nombre, fam, pines, m, op) {
    return LAB.util.mezclar({ id: id, familia: fam, nombre: nombre, categoria: 'reguladores', ficha: 'basicos', pines: pines, modelo: m, etiquetas: ['regulador', 'voltaje', id] }, op);
  }
  LAB.piezas([
    REG('lm7805', 'Regulador 7805 (5 V)', 'to220', ['IN', 'GND', 'OUT'], { tipo: 'reg', ent: 'IN', ref: 'GND', sal: 'OUT', v: 5, caida: 2 }, { marca: 'L7805', imax: 1.5, vinmax: 35, destacado: true, nombresPin: ['Entrada', 'Tierra', 'Salida 5 V'], desc: 'Entrega 5 V fijos a partir de 7–35 V. Necesita al menos 2 V más en la entrada.', uso: 'Alimentar un circuito de 5 V con una batería de 9 o 12 V.', datos: [['Salida', '5 V'], ['Entrada', '7–35 V'], ['Corriente máxima', '1.5 A (con disipador)'], ['Patas', 'IN · GND · OUT']] }),
    REG('lm7812', 'Regulador 7812 (12 V)', 'to220', ['IN', 'GND', 'OUT'], { tipo: 'reg', ent: 'IN', ref: 'GND', sal: 'OUT', v: 12, caida: 2 }, { marca: 'L7812', imax: 1.5, vinmax: 35, nombresPin: ['Entrada', 'Tierra', 'Salida 12 V'], desc: 'Regulador fijo de 12 V.' }),
    REG('lm7905', 'Regulador negativo 7905 (−5 V)', 'to220', ['GND', 'IN', 'OUT'], { tipo: 'reg', ent: 'IN', ref: 'GND', sal: 'OUT', v: -5, caida: 2 }, { marca: 'L7905', imax: 1.5, nombresPin: ['Tierra', 'Entrada (−)', 'Salida −5 V'], desc: 'Entrega −5 V. Ojo: sus patas van en distinto orden que el 7805.' }),
    REG('lm317', 'Regulador ajustable LM317', 'to220', ['ADJ', 'OUT', 'IN'], { tipo: 'reg', ent: 'IN', ref: 'ADJ', sal: 'OUT', v: 1.25, caida: 3 }, { marca: 'LM317', imax: 1.5, vinmax: 40, ajustable: true, nombresPin: ['Ajuste', 'Salida', 'Entrada'], desc: 'Mantiene 1.25 V entre OUT y ADJ: con dos resistencias eliges el voltaje (Vout = 1.25 × (1 + R2/R1)).', uso: 'Fuentes ajustables de 1.25 a 37 V.' }),
    REG('78l05', 'Regulador 78L05 (100 mA)', 'to92', ['OUT', 'GND', 'IN'], { tipo: 'reg', ent: 'IN', ref: 'GND', sal: 'OUT', v: 5, caida: 1.7 }, { marca: '78L05', imax: 0.1, vinmax: 30, nombresPin: ['Salida', 'Tierra', 'Entrada'], desc: 'Versión pequeña del 7805 para 100 mA.' })
  ]);

  /* ============================================== BATERÍAS Y FUENTES =============================== */
  function B(id, nombre, props, op) {
    return LAB.util.mezclar({ id: id, familia: 'bateria', nombre: nombre, categoria: 'alimentacion', ficha: 'basicos', props: props, etiquetas: ['bateria', 'pila', 'energia'],
      desc: 'Fuente de energía con voltaje, capacidad y corriente máxima.', uso: 'Alimentar circuitos sin cable.' }, op);
  }
  LAB.piezas([
    B('pila-9v', 'Pila de 9 V', { forma: '9v', voltaje: 9, mah: 500, imax: 0.5, rint: 1.7 }, { destacado: true, etiquetas: ['9v', 'pila', 'bateria'], datos: [['Voltaje', '9 V'], ['Capacidad (alcalina)', '≈ 500 mAh'], ['Corriente recomendada', '< 100 mA'], ['Resistencia interna', '1–2 Ω']] }),
    B('pila-aa-1', 'Pila AA (alcalina) en portapilas', { forma: 'aa', celdas: 1, voltaje: 1.5, vcelda: 1.5, rcelda: 0.15, mah: 2500, imax: 1, rint: 0.15 }, { etiquetas: ['aa', 'pila'] }),
    B('portapilas-2aa', 'Portapilas 2 × AA (3 V)', { forma: 'aa', celdas: 2, voltaje: 3, vcelda: 1.5, rcelda: 0.15, mah: 2500, imax: 1, rint: 0.3 }, { etiquetas: ['aa', 'portapilas', '3v'] }),
    B('portapilas-3aa', 'Portapilas 3 × AA (4.5 V)', { forma: 'aa', celdas: 3, voltaje: 4.5, vcelda: 1.5, rcelda: 0.15, mah: 2500, imax: 1, rint: 0.45 }, { etiquetas: ['aa', 'portapilas'] }),
    B('portapilas-4aa', 'Portapilas 4 × AA (6 V)', { forma: 'aa', celdas: 4, voltaje: 6, vcelda: 1.5, rcelda: 0.15, mah: 2500, imax: 1, rint: 0.6 }, { destacado: true, etiquetas: ['aa', 'portapilas', '6v', 'robot'] }),
    B('portapilas-6aa', 'Portapilas 6 × AA (9 V)', { forma: 'aa', celdas: 6, voltaje: 9, vcelda: 1.5, rcelda: 0.15, mah: 2500, imax: 1, rint: 0.9 }, { etiquetas: ['aa', 'portapilas'] }),
    B('portapilas-4aa-nimh', 'Portapilas 4 × AA recargables NiMH', { forma: 'aa', celdas: 4, voltaje: 4.8, vcelda: 1.2, rcelda: 0.03, mah: 2000, imax: 4, rint: 0.12 }, { etiquetas: ['nimh', 'recargable', 'aa'], datos: [['Voltaje por pila', '1.2 V']] }),
    B('portapilas-3aaa', 'Portapilas 3 × AAA (4.5 V)', { forma: 'aaa', celdas: 3, voltaje: 4.5, vcelda: 1.5, rcelda: 0.25, mah: 1000, imax: 0.5, rint: 0.75 }, { etiquetas: ['aaa', 'portapilas'] }),
    B('cr2032', 'Pila de botón CR2032', { forma: 'coin', voltaje: 3, mah: 220, imax: 0.003, rint: 15 }, { etiquetas: ['cr2032', 'boton', 'moneda', 'litio'], datos: [['Voltaje', '3 V'], ['Capacidad', '≈ 220 mAh'], ['Corriente continua', '≈ 3 mA (pulsos de hasta 15 mA)']] }),
    B('lipo-500', 'Batería LiPo 3.7 V 500 mAh', { forma: 'lipo', voltaje: 3.7, mah: 500, imax: 1, rint: 0.15 }, { etiquetas: ['lipo', 'litio', '3.7v', '1s'], datos: [['Voltaje', '3.7 V nominal (4.2 V llena)'], ['Descarga', '1–2 C'], ['Atención', 'Cargar solo con un cargador para litio (TP4056)']] }),
    B('lipo-1000', 'Batería LiPo 3.7 V 1000 mAh', { forma: 'lipo', voltaje: 3.7, mah: 1000, imax: 2, rint: 0.1 }, { etiquetas: ['lipo', 'litio'] }),
    B('lipo-2s', 'Paquete LiPo 2S 7.4 V 2200 mAh', { forma: 'lipo', voltaje: 7.4, mah: 2200, imax: 44, rint: 0.03 }, { etiquetas: ['lipo', '2s', '7.4v', 'rc'], datos: [['Celdas', '2 en serie'], ['Descarga', '20 C']] }),
    B('lipo-3s', 'Paquete LiPo 3S 11.1 V 2200 mAh', { forma: 'lipo', voltaje: 11.1, mah: 2200, imax: 44, rint: 0.045 }, { etiquetas: ['lipo', '3s', '11.1v', 'dron'] }),
    B('li-ion-18650', 'Celda Li-ion 18650', { forma: '18650', voltaje: 3.7, mah: 2600, imax: 5, rint: 0.05 }, { etiquetas: ['18650', 'litio', 'li-ion'], datos: [['Voltaje', '3.6–3.7 V nominal'], ['Capacidad', '2000–3500 mAh']] }),
    B('plomo-6v', 'Batería de plomo-ácido 6 V 4.5 Ah', { forma: 'plomo', voltaje: 6, mah: 4500, imax: 10, rint: 0.05 }, { etiquetas: ['plomo', 'acido', 'sla', '6v'] }),
    B('plomo-12v', 'Batería de plomo-ácido 12 V 7 Ah', { forma: 'plomo', voltaje: 12, mah: 7000, imax: 20, rint: 0.03 }, { etiquetas: ['plomo', 'acido', 'sla', '12v'] }),
    B('power-bank', 'Power bank USB 5 V', { forma: 'banco', voltaje: 5, mah: 10000, imax: 2, rint: 0.1 }, { etiquetas: ['power bank', 'usb', 'bateria externa'] }),
    B('panel-solar', 'Panel solar 6 V 1 W', { forma: 'solar', voltaje: 6, mah: 100000, imax: 0.17, rint: 8 }, { etiquetas: ['solar', 'panel', 'fotovoltaico'], desc: 'Convierte la luz del sol en electricidad (aquí con sol pleno).', datos: [['Voltaje', '6 V'], ['Corriente máxima', '≈ 170 mA']] }),
    B('fuente-usb', 'Alimentación USB 5 V', { forma: 'usb', voltaje: 5, mah: 1000000, imax: 0.5, rint: 0.2 }, { etiquetas: ['usb', '5v'], desc: 'Un puerto USB de computadora: 5 V y hasta 500 mA.' }),
    B('adaptador-12v', 'Adaptador de pared 12 V 2 A', { forma: 'pared', voltaje: 12, mah: 1000000, imax: 2, rint: 0.1 }, { etiquetas: ['eliminador', 'adaptador', 'jack', '12v'], desc: 'Fuente de pared con conector de barril (jack DC).' }),
    B('adaptador-9v', 'Adaptador de pared 9 V 1 A', { forma: 'pared', voltaje: 9, mah: 1000000, imax: 1, rint: 0.2 }, { etiquetas: ['eliminador', 'adaptador', '9v'] }),
    { id: 'fuente-laboratorio', familia: 'fuente-lab', nombre: 'Fuente de laboratorio variable', categoria: 'alimentacion', destacado: true, ficha: 'basicos', props: { voltaje: 5, ilim: 1 }, etiquetas: ['fuente', 'laboratorio', 'variable'],
      desc: 'Fuente con voltaje ajustable (0–30 V) y límite de corriente que protege el circuito.', uso: 'Probar circuitos sin miedo a quemarlos.' }
  ]);

  /* ================================================ INSTRUMENTOS =================================== */
  LAB.piezas([
    { id: 'multimetro', familia: 'multimetro', nombre: 'Multímetro digital', categoria: 'instrumentos', destacado: true, ficha: 'basicos', props: { modo: 'V' }, etiquetas: ['multimetro', 'voltimetro', 'amperimetro', 'ohmetro', 'tester'],
      desc: 'Mide voltaje, corriente, resistencia y continuidad.', uso: 'Revisar que un circuito funcione como esperas.',
      datos: [['Voltaje', 'Se conecta en paralelo (VΩ y COM)'], ['Corriente', 'Se conecta en serie (A y COM)'], ['Resistencia', 'Con el circuito sin energía']] }
  ]);
})(window);
