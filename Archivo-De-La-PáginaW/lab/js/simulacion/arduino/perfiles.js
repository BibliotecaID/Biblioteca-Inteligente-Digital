/* =====================================================================================================
   ARDUINO · PERFIL DE CADA PLACA
   -----------------------------------------------------------------------------------------------------
   Lo que cambia entre placas al ejecutar código propio: tamaño de int y double, resolución del ADC,
   número que tiene A0, pines con interrupción, memoria RAM y EEPROM, si tiene puerto serie y las
   macros que define su núcleo (__AVR__, ESP32…). Los pines en sí salen de catalogo/piezas/placas.js.
   Agregar una placa = un renglón en PLACAS (si falta, se usa el perfil de su arquitectura).
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab, A = LAB.arduino = LAB.arduino || {};

  // opUs: tiempo aproximado que tarda la placa en una "operación" del simulador (vuelta de ciclo o llamada)
  var ARQ = {
    avr: { intBits: 16, dbl: 32, adcBits: 10, opUs: 2, serie: true, macros: { __AVR__: 1, ARDUINO_ARCH_AVR: 1 } },
    megaavr: { intBits: 16, dbl: 32, adcBits: 10, opUs: 2, serie: true, macros: { ARDUINO_ARCH_MEGAAVR: 1 } },
    renesas: { intBits: 32, dbl: 64, adcBits: 10, opUs: 0.5, serie: true, macros: { ARDUINO_ARCH_RENESAS: 1 } },
    samd: { intBits: 32, dbl: 64, adcBits: 10, opUs: 0.6, serie: true, macros: { ARDUINO_ARCH_SAMD: 1 } },
    mbed: { intBits: 32, dbl: 64, adcBits: 10, opUs: 0.3, serie: true, macros: { ARDUINO_ARCH_MBED: 1 } },
    esp32: { intBits: 32, dbl: 64, adcBits: 12, opUs: 0.15, serie: true, ledc: true, macros: { ESP32: 1, ARDUINO_ARCH_ESP32: 1 } },
    esp8266: { intBits: 32, dbl: 64, adcBits: 10, opUs: 0.3, serie: true, macros: { ESP8266: 1, ARDUINO_ARCH_ESP8266: 1 } },
    rp2040: { intBits: 32, dbl: 64, adcBits: 10, opUs: 0.25, serie: true, macros: { ARDUINO_ARCH_RP2040: 1 } }
  };

  // ram y eeprom en bytes · a0: número que vale A0 · int: pines con interrupción (vacío = todos los de E/S).
  // En AVR la lista va en el orden de su número de interrupción (INT0, INT1…): attachInterrupt(0, …) = primer pin.
  // pwmHz: frecuencia del PWM de analogWrite (los pines de pwmRapido van al doble).
  var PLACAS = {
    'arduino-uno-r3': { arq: 'avr', ram: 2048, eeprom: 1024, a0: 14, int: [2, 3], pwmRapido: [5, 6], macro: 'ARDUINO_AVR_UNO' },
    'arduino-nano': { arq: 'avr', ram: 2048, eeprom: 1024, a0: 14, int: [2, 3], pwmRapido: [5, 6], macro: 'ARDUINO_AVR_NANO' },
    'arduino-mega-2560': { arq: 'avr', ram: 8192, eeprom: 4096, a0: 54, int: [2, 3, 21, 20, 19, 18], pwmRapido: [4, 13], macro: 'ARDUINO_AVR_MEGA2560' },
    'arduino-leonardo': { arq: 'avr', ram: 2560, eeprom: 1024, a0: 18, int: [3, 2, 0, 1, 7], pwmRapido: [3, 11], macro: 'ARDUINO_AVR_LEONARDO' },
    'arduino-pro-micro': { arq: 'avr', ram: 2560, eeprom: 1024, a0: 18, int: [3, 2, 0, 1, 7], pwmRapido: [3], macro: 'ARDUINO_AVR_MICRO' },
    'digispark-attiny85': { arq: 'avr', ram: 512, eeprom: 512, a0: null, int: [2], serie: false, opUs: 3, canales: ['D5', 'D2', 'D4', 'D3'], macro: 'ARDUINO_AVR_DIGISPARK' },
    'arduino-nano-every': { arq: 'megaavr', ram: 6144, eeprom: 256, a0: 14, int: [], macro: 'ARDUINO_AVR_NANO_EVERY' },
    'arduino-uno-r4-minima': { arq: 'renesas', ram: 32768, eeprom: 8192, a0: 14, int: [2, 3], macro: 'ARDUINO_UNOR4_MINIMA' },
    'arduino-uno-r4-wifi': { arq: 'renesas', ram: 32768, eeprom: 8192, a0: 14, int: [2, 3], macro: 'ARDUINO_UNOR4_WIFI' },
    'arduino-nano-33-iot': { arq: 'samd', ram: 32768, eeprom: 0, a0: 14, int: [], macro: 'ARDUINO_SAMD_NANO_33_IOT' },
    'arduino-nano-33-ble': { arq: 'mbed', ram: 262144, eeprom: 0, a0: 14, int: [], macro: 'ARDUINO_ARDUINO_NANO33BLE' },
    'esp32-devkit': { arq: 'esp32', ram: 327680, eeprom: 4096, a0: null, int: [], adcPorCanal: false, macro: 'ARDUINO_ESP32_DEV' },
    'nodemcu-esp8266': { arq: 'esp8266', ram: 81920, eeprom: 4096, a0: 17, int: [], macro: 'ARDUINO_ESP8266_NODEMCU' },
    'wemos-d1-mini': { arq: 'esp8266', ram: 81920, eeprom: 4096, a0: 17, int: [], macro: 'ARDUINO_ESP8266_WEMOS_D1MINI' },
    'raspberry-pi-pico': { arq: 'rp2040', ram: 270336, eeprom: 4096, a0: null, int: [], adcPorCanal: false, macro: 'ARDUINO_RASPBERRY_PI_PICO' },
    'raspberry-pi-pico-w': { arq: 'rp2040', ram: 270336, eeprom: 4096, a0: null, int: [], adcPorCanal: false, macro: 'ARDUINO_RASPBERRY_PI_PICO_W' },
    'raspberry-pi-pico-2': { arq: 'rp2040', ram: 532480, eeprom: 4096, a0: null, int: [], adcPorCanal: false, macro: 'ARDUINO_RASPBERRY_PI_PICO_2' }
  };

  function mezclar(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in b) o[k] = b[k]; return o; }

  /**
   * Perfil completo de una placa del catálogo (d = entrada del catálogo con d.placa).
   * Incluye la tabla de pines: porId, número → id, canales analógicos, constantes A0… y LED_BUILTIN.
   */
  A.perfil = function (d) {
    if (d._perfilArduino) return d._perfilArduino;
    var dato = PLACAS[d.id] || {};
    var arq = dato.arq || (d.placa.logica === 3.3 ? 'rp2040' : 'avr');
    var P = mezclar(ARQ[arq], dato);
    P.arq = arq; P.id = d.id; P.nombre = d.nombre;
    P.avr = arq === 'avr' || arq === 'megaavr';
    P.logica = d.placa.logica || 5;
    P.ram = P.ram || 32768;
    P.macros = mezclar(P.macros, {});
    if (dato.macro) P.macros[dato.macro] = 1;
    if (P.adcPorCanal == null) P.adcPorCanal = true;

    var spec = d.placa, porId = {}, alias = spec.alias || {};
    spec.pines.forEach(function (q) { porId[q.id] = { id: q.id, n: q.n, tipo: q.tipo || 'io', f: q.f || [] }; });
    P.porId = porId;
    P.soloAnalog = spec.soloAnalog || [];

    // canales analógicos (analogRead(0) = A0 en las placas Arduino)
    var canales = dato.canales ? dato.canales.slice() : [];
    if (!canales.length) for (var i = 0; i < 20; i++) { if (porId['A' + i]) canales[i] = 'A' + i; else if (alias['A' + i]) canales[i] = alias['A' + i]; }
    P.canales = canales;

    // constantes A0, A1…: el número que vale cada una en esta placa
    P.constA = {};
    canales.forEach(function (id, k) {
      if (/^D\d+$/.test(id)) P.constA['A' + k] = parseInt(id.slice(1), 10);
      else if (P.a0 != null) P.constA['A' + k] = P.a0 + k;
    });
    if (d.id === 'digispark-attiny85') { P.constA = { A0: 0, A1: 1, A2: 2, A3: 3 }; }

    // LED integrado
    var led = alias.LED_BUILTIN;
    if (!led) spec.pines.some(function (q) { if ((q.f || []).indexOf('LED') >= 0) { led = q.id; return true; } return false; });
    if (!led && porId.D13) led = 'D13';
    P.ledBuiltin = led && /^D\d+$/.test(led) ? parseInt(led.slice(1), 10) : null;

    // pines con interrupción
    var conInt = [];
    if (dato.int && dato.int.length) conInt = dato.int.slice();
    else spec.pines.forEach(function (q) { if ((q.tipo || 'io') === 'io' && /^D\d+$/.test(q.id) && (q.f || []).indexOf('Solo entrada') < 0) conInt.push(parseInt(q.id.slice(1), 10)); });
    P.interrupciones = conInt;
    P.intPorNumero = arq === 'avr';   // en las placas AVR attachInterrupt recibe el número de interrupción, no el pin
    P.pwmHz = arq === 'avr' || arq === 'megaavr' || arq === 'renesas' ? 490 : 1000;
    P.pwmRapido = dato.pwmRapido || [];
    d._perfilArduino = P;
    return P;
  };

  /** Pin para digitalRead / digitalWrite / pinMode: número → id del catálogo ("D13", "A0") o null. */
  A.pinDigital = function (P, n) {
    if (typeof n !== 'number' || !isFinite(n) || n !== Math.floor(n) || n < 0) return null;
    if (P.porId['D' + n] && P.porId['D' + n].tipo === 'io') return 'D' + n;
    if (P.a0 != null && n >= P.a0 && P.porId['A' + (n - P.a0)]) return 'A' + (n - P.a0);
    return null;
  };

  /** Pin para analogRead: acepta el número de canal (0, 1…) en las placas Arduino y el número de pin. */
  A.pinAnalogico = function (P, n) {
    if (typeof n !== 'number' || !isFinite(n) || n !== Math.floor(n) || n < 0) return null;
    if (P.adcPorCanal && P.canales[n]) return P.canales[n];
    return A.pinDigital(P, n);
  };
})(window);
