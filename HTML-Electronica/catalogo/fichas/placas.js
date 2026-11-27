/* =====================================================================================================
   FICHAS · PLACAS DE DESARROLLO (se carga al abrir la ficha de una placa)
   La pestaña "Pines" (visor de pinout) se arma sola con los datos de catalogo/piezas/placas.js.
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab;
  var arduino = {
    como: [
      'Una placa Arduino es una pequeña computadora (microcontrolador) que repite un programa sin parar: setup() corre una vez al encender y loop() se repite para siempre.',
      'Sus pines digitales pueden dar 5 V o 0 V (digitalWrite) o leer si hay voltaje (digitalRead). Los pines A0–A5 miden voltajes entre 0 y 5 V (analogRead, de 0 a 1023). Los marcados con ~ simulan voltajes intermedios con PWM (analogWrite, de 0 a 255).',
      'Cada pin entrega como máximo 20 mA recomendados: suficiente para un LED, no para un motor.',
      'Se alimenta por USB (5 V) o por el jack/VIN con 7 a 12 V.'
    ],
    cuidado: 'Nunca unas un pin de salida directamente a GND o a 5 V, y no conectes motores directo a los pines.'
  };
  var tres = {
    como: [
      'Esta placa trabaja a 3.3 V: sus pines dan 3.3 V en alto y NO toleran 5 V. Conectar un módulo de 5 V directo puede dañarla; usa un convertidor de nivel lógico o un divisor de voltaje.',
      'Se programa igual que un Arduino (setup y loop). El número de pin en el programa es el número de GPIO.',
      'Tiene más velocidad y memoria que un Arduino Uno, y en muchos casos WiFi o Bluetooth.'
    ],
    cuidado: 'Revisa el nivel lógico de cada módulo antes de conectarlo.'
  };
  ['arduino-uno-r3', 'arduino-uno-r4-minima', 'arduino-uno-r4-wifi', 'arduino-leonardo', 'arduino-mega-2560', 'arduino-nano', 'arduino-nano-every', 'arduino-pro-micro', 'digispark-attiny85'].forEach(function (id) { LAB.fichas[id] = arduino; });
  ['arduino-nano-33-iot', 'arduino-nano-33-ble', 'esp32-devkit', 'nodemcu-esp8266', 'wemos-d1-mini', 'raspberry-pi-pico', 'raspberry-pi-pico-w', 'raspberry-pi-pico-2'].forEach(function (id) { LAB.fichas[id] = tres; });
})(window);
