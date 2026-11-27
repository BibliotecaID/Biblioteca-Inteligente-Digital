/* =====================================================================================================
   PROGRAMAS DE PLACA
   -----------------------------------------------------------------------------------------------------
   Cada programa trae dos cosas:
   - codigo: el sketch de Arduino real, comentado, listo para copiar al IDE.
   - crear(): su "comportamiento" en JavaScript, que imita al sketch dentro del simulador.
     setup(io, mem) corre una vez; loop(io, mem) corre 20 veces por segundo. No hay delay(): el tiempo
     se lleva con io.millis(). mem es una memoria propia del programa.
   API io: pinMode · digitalWrite · analogWrite · digitalRead · analogRead · millis · servo(pin, ángulo) ·
           tone(pin, Hz) · noTone · serial(texto) · lcd(fila, texto) · lcdLimpiar · map · constrain · random
   pines: pines que usa (para saber en qué placas puede correr).
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab;

  LAB.programa('parpadeo', {
    nombre: 'Parpadeo (LED en el pin 13)', pines: [13],
    codigo: [
      '// Parpadeo: enciende y apaga un LED en el pin 13 cada segundo.',
      '',
      'void setup() {',
      '  pinMode(13, OUTPUT);     // el pin 13 será una salida',
      '}',
      '',
      'void loop() {',
      '  digitalWrite(13, HIGH);  // 5 V en el pin: el LED enciende',
      '  delay(1000);             // espera 1000 ms = 1 segundo',
      '  digitalWrite(13, LOW);   // 0 V en el pin: el LED se apaga',
      '  delay(1000);',
      '}'
    ].join('\n'),
    crear: function () {
      return {
        setup: function (io) { io.pinMode(13, io.OUTPUT); },
        loop: function (io) { io.digitalWrite(13, (io.millis() % 2000) < 1000 ? io.HIGH : io.LOW); }
      };
    }
  });

  LAB.programa('boton-led', {
    nombre: 'Botón en el pin 2 enciende el LED del pin 13', pines: [2, 13],
    codigo: [
      '// Botón: mientras lo presionas, el LED se enciende.',
      '// El botón va entre 5 V y el pin 2; una resistencia de 10 kΩ lleva el pin 2 a GND (pull-down).',
      '',
      'const int BOTON = 2;',
      'const int LED = 13;',
      '',
      'void setup() {',
      '  pinMode(BOTON, INPUT);   // el pin 2 lee',
      '  pinMode(LED, OUTPUT);',
      '}',
      '',
      'void loop() {',
      '  int estado = digitalRead(BOTON);   // HIGH si está presionado, LOW si no',
      '  digitalWrite(LED, estado);         // el LED copia al botón',
      '}'
    ].join('\n'),
    crear: function () {
      return {
        setup: function (io) { io.pinMode(2, io.INPUT); io.pinMode(13, io.OUTPUT); },
        loop: function (io) { io.digitalWrite(13, io.digitalRead(2)); }
      };
    }
  });

  LAB.programa('pot-brillo', {
    nombre: 'Potenciómetro en A0 controla el brillo del pin 9', pines: ['A0', 9],
    codigo: [
      '// Potenciómetro: la perilla controla el brillo de un LED con PWM.',
      '',
      'const int POT = A0;   // cursor del potenciómetro',
      'const int LED = 9;    // pin con PWM (~)',
      '',
      'void setup() {',
      '  Serial.begin(9600);  // para ver la lectura en el monitor serie',
      '}',
      '',
      'void loop() {',
      '  int lectura = analogRead(POT);        // 0 a 1023',
      '  int brillo = map(lectura, 0, 1023, 0, 255);',
      '  analogWrite(LED, brillo);             // 0 = apagado, 255 = máximo',
      '  Serial.println(lectura);',
      '  delay(100);',
      '}'
    ].join('\n'),
    crear: function () {
      var ult = -1000;
      return {
        setup: function () { },
        loop: function (io) {
          var l = io.analogRead('A0');
          io.analogWrite(9, io.map(l, 0, 1023, 0, 255));
          if (io.millis() - ult >= 250) { ult = io.millis(); io.serial(l); }
        }
      };
    }
  });

  LAB.programa('rgb-colores', {
    nombre: 'LED RGB: recorre los colores (pines 9, 10 y 11)', pines: [9, 10, 11],
    codigo: [
      '// LED RGB de cátodo común: mezcla rojo, verde y azul con PWM.',
      '',
      'const int ROJO = 9, VERDE = 10, AZUL = 11;',
      '',
      'void color(int r, int g, int b) {',
      '  analogWrite(ROJO, r);',
      '  analogWrite(VERDE, g);',
      '  analogWrite(AZUL, b);',
      '}',
      '',
      'void setup() { }',
      '',
      'void loop() {',
      '  color(255, 0, 0);     delay(1000);  // rojo',
      '  color(0, 255, 0);     delay(1000);  // verde',
      '  color(0, 0, 255);     delay(1000);  // azul',
      '  color(255, 255, 0);   delay(1000);  // amarillo',
      '  color(0, 255, 255);   delay(1000);  // cian',
      '  color(255, 0, 255);   delay(1000);  // magenta',
      '  color(255, 255, 255); delay(1000);  // blanco',
      '}'
    ].join('\n'),
    crear: function () {
      var C = [[255, 0, 0], [0, 255, 0], [0, 0, 255], [255, 255, 0], [0, 255, 255], [255, 0, 255], [255, 255, 255]];
      return {
        loop: function (io) {
          var c = C[Math.floor(io.millis() / 1000) % C.length];
          io.analogWrite(9, c[0]); io.analogWrite(10, c[1]); io.analogWrite(11, c[2]);
        }
      };
    }
  });

  LAB.programa('buzzer-melodia', {
    nombre: 'Buzzer en el pin 8 toca la escala', pines: [8],
    codigo: [
      '// Escala musical con un buzzer pasivo en el pin 8.',
      '',
      'const int BUZZER = 8;',
      'int notas[] = {262, 294, 330, 349, 392, 440, 494, 523};  // Do Re Mi Fa Sol La Si Do (Hz)',
      '',
      'void setup() { }',
      '',
      'void loop() {',
      '  for (int i = 0; i < 8; i++) {',
      '    tone(BUZZER, notas[i]);   // vibra a esa frecuencia',
      '    delay(300);',
      '    noTone(BUZZER);           // silencio',
      '    delay(100);',
      '  }',
      '  delay(1000);',
      '}'
    ].join('\n'),
    crear: function () {
      var N = [262, 294, 330, 349, 392, 440, 494, 523];
      return {
        loop: function (io) {
          var t = io.millis() % (8 * 400 + 1000), i = Math.floor(t / 400);
          if (i < 8 && t % 400 < 300) io.tone(8, N[i]); else io.noTone(8);
        }
      };
    }
  });

  LAB.programa('ldr-noche', {
    nombre: 'LDR en A0: enciende el LED del pin 13 al oscurecer', pines: ['A0', 13],
    codigo: [
      '// Luz nocturna: si hay poca luz, enciende el LED.',
      '// LDR entre 5 V y A0; resistencia de 10 kΩ entre A0 y GND (divisor de voltaje).',
      '',
      'const int SENSOR = A0;',
      'const int LED = 13;',
      'const int UMBRAL = 400;   // ajústalo según tu cuarto',
      '',
      'void setup() {',
      '  pinMode(LED, OUTPUT);',
      '  Serial.begin(9600);',
      '}',
      '',
      'void loop() {',
      '  int luz = analogRead(SENSOR);   // más luz = número más alto',
      '  Serial.println(luz);',
      '  if (luz < UMBRAL) {',
      '    digitalWrite(LED, HIGH);      // está oscuro',
      '  } else {',
      '    digitalWrite(LED, LOW);',
      '  }',
      '  delay(200);',
      '}'
    ].join('\n'),
    crear: function () {
      var ult = -1000;
      return {
        setup: function (io) { io.pinMode(13, io.OUTPUT); },
        loop: function (io) {
          var luz = io.analogRead('A0');
          io.digitalWrite(13, luz < 400 ? 1 : 0);
          if (io.millis() - ult >= 500) { ult = io.millis(); io.serial(luz); }
        }
      };
    }
  });

  LAB.programa('tmp36-serial', {
    nombre: 'TMP36 en A0: temperatura al monitor serie', pines: ['A0', 13],
    codigo: [
      '// Termómetro con TMP36: muestra la temperatura en el monitor serie.',
      '// Si pasa de 30 °C enciende el LED integrado (pin 13) como alarma.',
      '',
      'const int SENSOR = A0;',
      '',
      'void setup() {',
      '  pinMode(13, OUTPUT);',
      '  Serial.begin(9600);',
      '}',
      '',
      'void loop() {',
      '  int lectura = analogRead(SENSOR);            // 0 a 1023',
      '  float voltaje = lectura * 5.0 / 1023.0;      // pasa a volts',
      '  float temperatura = (voltaje - 0.5) * 100.0; // fórmula del TMP36',
      '  Serial.print("Temperatura: ");',
      '  Serial.print(temperatura);',
      '  Serial.println(" C");',
      '  digitalWrite(13, temperatura > 30 ? HIGH : LOW);',
      '  delay(1000);',
      '}'
    ].join('\n'),
    crear: function () {
      var ult = -2000;
      return {
        setup: function (io) { io.pinMode(13, io.OUTPUT); },
        loop: function (io) {
          if (io.millis() - ult < 1000) return;
          ult = io.millis();
          var v = io.analogRead('A0') * 5 / 1023, t = (v - 0.5) * 100;
          io.serial('Temperatura: ' + t.toFixed(2) + ' C');
          io.digitalWrite(13, t > 30 ? 1 : 0);
        }
      };
    }
  });

  LAB.programa('servo-barrido', {
    nombre: 'Servo en el pin 9: barrido de 0° a 180°', pines: [9],
    codigo: [
      '// Barrido: el servo va de 0° a 180° y regresa.',
      '#include <Servo.h>',
      '',
      'Servo miServo;',
      '',
      'void setup() {',
      '  miServo.attach(9);   // señal (cable naranja) en el pin 9',
      '}',
      '',
      'void loop() {',
      '  for (int angulo = 0; angulo <= 180; angulo++) {',
      '    miServo.write(angulo);',
      '    delay(15);',
      '  }',
      '  for (int angulo = 180; angulo >= 0; angulo--) {',
      '    miServo.write(angulo);',
      '    delay(15);',
      '  }',
      '}'
    ].join('\n'),
    crear: function () {
      return {
        loop: function (io) {
          var t = (io.millis() / 15) % 362, a = t <= 181 ? t : 362 - t;
          io.servo(9, Math.min(180, Math.round(a)));
        }
      };
    }
  });

  LAB.programa('semaforo', {
    nombre: 'Semáforo (pines 10, 11 y 12)', pines: [10, 11, 12],
    codigo: [
      '// Semáforo: verde 4 s, amarillo 1 s, rojo 4 s.',
      'const int ROJO = 10, AMARILLO = 11, VERDE = 12;',
      '',
      'void setup() {',
      '  pinMode(ROJO, OUTPUT);',
      '  pinMode(AMARILLO, OUTPUT);',
      '  pinMode(VERDE, OUTPUT);',
      '}',
      '',
      'void loop() {',
      '  digitalWrite(VERDE, HIGH);    delay(4000); digitalWrite(VERDE, LOW);',
      '  digitalWrite(AMARILLO, HIGH); delay(1000); digitalWrite(AMARILLO, LOW);',
      '  digitalWrite(ROJO, HIGH);     delay(4000); digitalWrite(ROJO, LOW);',
      '}'
    ].join('\n'),
    crear: function () {
      return {
        setup: function (io) { [10, 11, 12].forEach(function (p) { io.pinMode(p, io.OUTPUT); }); },
        loop: function (io) {
          var t = io.millis() % 9000;
          io.digitalWrite(12, t < 4000 ? 1 : 0);
          io.digitalWrite(11, t >= 4000 && t < 5000 ? 1 : 0);
          io.digitalWrite(10, t >= 5000 ? 1 : 0);
        }
      };
    }
  });

  LAB.programa('lcd-hola', {
    nombre: 'LCD I2C: mensaje y contador de segundos', pines: ['A4', 'A5'],
    codigo: [
      '// Pantalla LCD 16x2 con adaptador I2C.',
      '#include <Wire.h>',
      '#include <LiquidCrystal_I2C.h>',
      '',
      'LiquidCrystal_I2C lcd(0x27, 16, 2);   // dirección 0x27 (a veces 0x3F)',
      '',
      'void setup() {',
      '  lcd.init();',
      '  lcd.backlight();',
      '  lcd.setCursor(0, 0);',
      '  lcd.print("Hola, mundo!");',
      '}',
      '',
      'void loop() {',
      '  lcd.setCursor(0, 1);',
      '  lcd.print("Segundos: ");',
      '  lcd.print(millis() / 1000);',
      '  delay(200);',
      '}'
    ].join('\n'),
    crear: function () {
      return {
        setup: function (io) { io.lcd(0, 'Hola, mundo!'); },
        loop: function (io) { io.lcd(1, 'Segundos: ' + Math.floor(io.millis() / 1000)); }
      };
    }
  });

  LAB.programa('serial-contador', {
    nombre: 'Monitor serie: contador cada segundo', pines: [],
    codigo: [
      '// Envía un número cada segundo a la computadora.',
      'int contador = 0;',
      '',
      'void setup() {',
      '  Serial.begin(9600);',
      '}',
      '',
      'void loop() {',
      '  Serial.print("Contador: ");',
      '  Serial.println(contador);',
      '  contador++;',
      '  delay(1000);',
      '}'
    ].join('\n'),
    crear: function () {
      var n = 0, ult = -1000;
      return { loop: function (io) { if (io.millis() - ult >= 1000) { ult = io.millis(); io.serial('Contador: ' + (n++)); } } };
    }
  });
})(window);
