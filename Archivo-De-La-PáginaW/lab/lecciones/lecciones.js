/* =====================================================================================================
   LECCIONES DEL MODO APRENDER (1 a 10)
   -----------------------------------------------------------------------------------------------------
   Formato de una lección:
     { id, numero, titulo, objetivo, explicacion: ['párrafo', …], componentes: ['id-del-catálogo', …],
       programa: 'id' (lo carga cada placa que agregues), pasos: [{ texto, ayuda, ok: function (c) {…} }],
       reto: 'idea para seguir' }
   El verificador c está documentado en js/lecciones/motor-lecciones.js.
   Para agregar una lección: copiar un bloque al final. Las lecciones 11 en adelante están en TODO.md.
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab;

  function ledConResistencia(c, pin) {
    // el pin de la placa llega al LED a través de una resistencia (en cualquier orden) y el cátodo va a GND
    var g = c.gnd(), rp = c.redPlaca(pin);
    return c.piezas('led').some(function (led) {
      var a = c.red(led, 'a'), k = c.red(led, 'k');
      var kGnd = c.misma(k, g) || !!c.puente(k, g, 'resistencia');
      var aPin = c.misma(a, rp) || !!c.puente(a, rp, 'resistencia');
      var conR = !!c.puente(a, rp, 'resistencia') || !!c.puente(k, g, 'resistencia');
      return kGnd && aPin && conR;
    });
  }

  /* ------------------------------------------------- 1 -------------------------------------------- */
  LAB.leccion({
    id: 'l01', numero: 1, titulo: '¿Qué es un circuito?',
    objetivo: 'Encender un LED con una pila y entender que la corriente necesita un camino cerrado.',
    explicacion: [
      'Un circuito es un camino cerrado por donde circula la corriente eléctrica. La pila la empuja desde su lado positivo (+), pasa por los componentes y regresa por el negativo (−).',
      'Si el camino se abre en cualquier punto, la corriente se detiene y nada funciona.',
      'El LED solo deja pasar corriente en un sentido: entra por la pata larga (ánodo, +) y sale por la corta (cátodo, −). Siempre lleva una resistencia en serie que limita la corriente; sin ella, se quema.'
    ],
    componentes: ['protoboard-400', 'pila-9v', 'resistencia-1-4w', 'led-5mm'],
    props: { 'resistencia-1-4w': { ohms: 470 } },
    pasos: [
      { texto: 'Coloca una protoboard', ok: function (c) { return c.hay('protoboard'); } },
      { texto: 'Agrega una pila de 9 V', ayuda: 'Acerca sus cables a los rieles: el + al riel rojo y el − al azul.', ok: function (c) { return c.hay('bateria'); } },
      { texto: 'Agrega un LED y una resistencia de 470 Ω', ayuda: 'Con 9 V: (9 − 2) V ÷ 0.015 A ≈ 470 Ω.', ok: function (c) { return c.hay('led') && c.hay('resistencia', function (r) { return r.props.ohms >= 330 && r.props.ohms <= 1000; }); } },
      { texto: 'Cierra el circuito: + → resistencia → pata larga del LED → pata corta → −', ayuda: 'Usa los orificios de una misma columna para unir dos patas, o un cable.', ok: function (c) { return c.algunLed(); } },
      { texto: 'Presiona «Simular» y mira encender el LED', ok: function (c) { return c.simulando() && c.visto('led'); } },
      { texto: 'Revisa que no haya errores en la pestaña Avisos', ok: function (c) { return c.sinErrores(); } }
    ],
    reto: 'Quita la resistencia y simula: lee lo que dice la revisión del circuito. Después voltea el LED y observa qué pasa.'
  });

  /* ------------------------------------------------- 2 -------------------------------------------- */
  LAB.leccion({
    id: 'l02', numero: 2, titulo: 'LED con resistencia y Arduino',
    objetivo: 'Hacer parpadear un LED controlado por un programa.',
    explicacion: [
      'El Arduino puede poner 5 V o 0 V en cada uno de sus pines digitales. Con digitalWrite(13, HIGH) el pin 13 da 5 V y el LED enciende; con LOW da 0 V y se apaga.',
      'La resistencia se calcula con la ley de Ohm: R = (V de la fuente − V del LED) ÷ corriente. Para un LED rojo con 5 V: (5 − 2) ÷ 0.015 ≈ 200 Ω, por eso se usa una de 220 Ω.',
      'Un pin del Arduino Uno entrega como máximo 20 mA recomendados (40 mA es el límite absoluto).'
    ],
    componentes: ['arduino-uno-r3', 'protoboard-400', 'resistencia-1-4w', 'led-5mm'],
    props: { 'resistencia-1-4w': { ohms: 220 } },
    programa: 'parpadeo',
    pasos: [
      { texto: 'Agrega un Arduino Uno', ayuda: 'Ya trae cargado el programa de parpadeo.', ok: function (c) { return c.hay('placa'); } },
      { texto: 'Agrega una protoboard, un LED y una resistencia de 220 Ω', ok: function (c) { return c.hay('protoboard') && c.hay('led') && c.hay('resistencia', function (r) { return r.props.ohms >= 150 && r.props.ohms <= 1000; }); } },
      { texto: 'Conecta el pin 13 a la resistencia y la resistencia a la pata larga del LED', ok: function (c) { var rp = c.redPlaca('D13'); return c.piezas('led').some(function (l) { return !!c.puente(c.red(l, 'a'), rp, 'resistencia') || c.misma(c.red(l, 'a'), rp); }); } },
      { texto: 'Conecta la pata corta del LED a GND', ok: function (c) { return ledConResistencia(c, 'D13'); } },
      { texto: 'Presiona «Simular» y mira parpadear el LED', ok: function (c) { return c.simulando() && c.visto('led'); } },
      { texto: 'Sin errores en la revisión', ok: function (c) { return c.sinErrores(); } }
    ],
    reto: 'Cambia el LED al pin 12. ¿Qué tendrías que cambiar en el programa? (Pista: el número dentro de pinMode y digitalWrite.)'
  });

  /* ------------------------------------------------- 3 -------------------------------------------- */
  LAB.leccion({
    id: 'l03', numero: 3, titulo: 'Ley de Ohm',
    objetivo: 'Medir la corriente con el multímetro y comprobar que I = V ÷ R.',
    explicacion: [
      'La ley de Ohm une las tres medidas básicas: voltaje (V, en volts), corriente (I, en amperes) y resistencia (R, en ohms): V = I × R.',
      'Con una pila de 9 V y una resistencia de 1 kΩ: I = 9 V ÷ 1000 Ω = 0.009 A = 9 mA. (La pila tiene una pequeña resistencia interna, así que medirás un poco menos.)',
      'Para medir corriente, el multímetro se pone en SERIE: el circuito se abre y la corriente pasa por dentro del multímetro (bornes A y COM). Para medir voltaje se pone en PARALELO (bornes VΩ y COM).'
    ],
    componentes: ['protoboard-400', 'pila-9v', 'resistencia-1-4w', 'multimetro'],
    props: { 'resistencia-1-4w': { ohms: 1000 }, multimetro: { modo: 'A' } },
    pasos: [
      { texto: 'Agrega una pila de 9 V y una resistencia de 1 kΩ', ok: function (c) { return c.hay('bateria') && c.hay('resistencia'); } },
      { texto: 'Agrega un multímetro y ponlo en «Corriente (A)»', ok: function (c) { return c.hay('multimetro', function (m) { return m.props.modo === 'A'; }); } },
      { texto: 'Conéctalo en serie: + → resistencia → borne A … COM → −', ayuda: 'Si la lectura es casi cero, el circuito sigue abierto.', ok: function (c) { var i = c.multimetro('A'); return i != null && Math.abs(i) > 0.0005; } },
      { texto: 'Comprueba la ley de Ohm: la lectura coincide con V ÷ R', ok: function (c) {
        var i = Math.abs(c.multimetro('A') || 0), b = c.piezas('bateria')[0], r = c.piezas('resistencia')[0];
        if (!b || !r || !i) return false;
        var esperado = b.props.voltaje / (r.props.ohms + b.props.rint + 0.1);
        return Math.abs(i - esperado) / esperado < 0.08;
      } },
      { texto: 'Sin errores en la revisión', ok: function (c) { return c.sinErrores(); } }
    ],
    reto: 'Cambia la resistencia a 2.2 kΩ y luego a 470 Ω. Antes de mirar el multímetro, calcula cuánto debería marcar.'
  });

  /* ------------------------------------------------- 4 -------------------------------------------- */
  LAB.leccion({
    id: 'l04', numero: 4, titulo: 'Botón: entrada digital',
    objetivo: 'Leer un botón con digitalRead y encender un LED mientras está presionado.',
    explicacion: [
      'Un pin configurado como entrada (INPUT) lee si hay 5 V (HIGH) o 0 V (LOW).',
      'Si el pin queda "al aire" cuando sueltas el botón, lee ruido y cambia solo: es una entrada flotante. Por eso se agrega una resistencia de 10 kΩ del pin a GND (pull-down): mantiene el pin en LOW hasta que el botón lo une con 5 V.',
      'El botón de 4 patas tiene sus patas unidas en pares: colócalo atravesando el canal central de la protoboard.'
    ],
    componentes: ['arduino-uno-r3', 'protoboard-400', 'boton-tactil', 'resistencia-1-4w', 'led-5mm'],
    props: { 'resistencia-1-4w': { ohms: 10000 } },
    programa: 'boton-led',
    pasos: [
      { texto: 'Agrega un Arduino Uno, una protoboard y un botón', ok: function (c) { return c.hay('placa') && c.hay('protoboard') && c.hay('boton'); } },
      { texto: 'Une un lado del botón con 5 V', ok: function (c) { var v = c.cinco(); return c.piezas('boton').some(function (b) { return c.misma(c.red(b, '1a'), v) || c.misma(c.red(b, '2a'), v); }); } },
      { texto: 'Une el otro lado del botón con el pin 2', ok: function (c) { var p = c.redPlaca('D2'); return c.piezas('boton').some(function (b) { return c.misma(c.red(b, '1a'), p) || c.misma(c.red(b, '2a'), p); }); } },
      { texto: 'Pon una resistencia de 10 kΩ entre el pin 2 y GND (pull-down)', ok: function (c) { return !!c.puente(c.redPlaca('D2'), c.gnd(), 'resistencia', function (r) { return r.props.ohms >= 4700; }); } },
      { texto: 'Conecta un LED con resistencia de 220 Ω al pin 13', ok: function (c) { return ledConResistencia(c, 'D13'); } },
      { texto: 'Simula y mantén presionado el botón', ayuda: 'Durante la simulación, haz clic sostenido sobre el botón.', ok: function (c) { return c.simulando() && c.visto('led'); } },
      { texto: 'Sin errores ni advertencias', ok: function (c) { return c.sinAvisos(); } }
    ],
    reto: 'Quita la resistencia de 10 kΩ, simula y lee la advertencia de entrada flotante. Luego prueba pinMode(2, INPUT_PULLUP) en tu Arduino real.'
  });

  /* ------------------------------------------------- 5 -------------------------------------------- */
  LAB.leccion({
    id: 'l05', numero: 5, titulo: 'Potenciómetro: entrada analógica y PWM',
    objetivo: 'Controlar el brillo de un LED con una perilla.',
    explicacion: [
      'Un potenciómetro es una resistencia con un cursor. Con sus extremos en 5 V y GND, el pin central entrega cualquier voltaje entre 0 y 5 V: es un divisor de voltaje.',
      'analogRead(A0) convierte ese voltaje en un número de 0 a 1023.',
      'analogWrite(9, valor) no da un voltaje intermedio: prende y apaga el pin muy rápido (PWM). El valor va de 0 a 255 y solo funciona en los pines marcados con ~ (3, 5, 6, 9, 10 y 11 en el Uno).'
    ],
    componentes: ['arduino-uno-r3', 'protoboard-400', 'potenciometro-10k', 'resistencia-1-4w', 'led-5mm'],
    props: { 'resistencia-1-4w': { ohms: 220 } },
    programa: 'pot-brillo',
    pasos: [
      { texto: 'Agrega un Arduino Uno y un potenciómetro', ok: function (c) { return c.hay('placa') && c.hay('potenciometro'); } },
      { texto: 'Conecta un extremo del potenciómetro a 5 V y el otro a GND', ok: function (c) {
        var v = c.cinco(), g = c.gnd();
        return c.piezas('potenciometro').some(function (p) { var a = c.red(p, '1'), b = c.red(p, '3'); return (c.misma(a, v) && c.misma(b, g)) || (c.misma(a, g) && c.misma(b, v)); });
      } },
      { texto: 'Conecta el pin central (cursor) a A0', ok: function (c) { var a0 = c.redPlaca('A0'); return c.piezas('potenciometro').some(function (p) { return c.misma(c.red(p, 'W'), a0); }); } },
      { texto: 'Conecta un LED con resistencia de 220 Ω al pin 9 (PWM)', ok: function (c) { return ledConResistencia(c, 'D9'); } },
      { texto: 'Simula y gira la perilla', ayuda: 'Arrastra sobre el potenciómetro durante la simulación, o usa el control de Propiedades.', ok: function (c) { return c.simulando() && c.visto('led'); } },
      { texto: 'Abre el monitor serie y observa la lectura', ok: function (c) { return c.visto('serial'); } }
    ],
    reto: 'Mueve el LED al pin 8 (sin ~) y simula. ¿Qué te dice la revisión?'
  });

  /* ------------------------------------------------- 6 -------------------------------------------- */
  LAB.leccion({
    id: 'l06', numero: 6, titulo: 'LED RGB: mezcla de colores',
    objetivo: 'Mezclar rojo, verde y azul para formar otros colores.',
    explicacion: [
      'Un LED RGB son tres LEDs en una sola pieza. En el de cátodo común, la pata más larga va a GND y cada color se enciende con su propio pin.',
      'Cada color necesita su resistencia (220 Ω). Con PWM cambias la intensidad de cada uno: rojo + verde = amarillo, verde + azul = cian, los tres = blanco.'
    ],
    componentes: ['arduino-uno-r3', 'protoboard-400', 'led-rgb-catodo', 'resistencia-1-4w'],
    props: { 'resistencia-1-4w': { ohms: 220 } },
    programa: 'rgb-colores',
    pasos: [
      { texto: 'Agrega un Arduino Uno y un LED RGB de cátodo común', ok: function (c) { return c.hay('placa') && c.hay('led-rgb'); } },
      { texto: 'Conecta la pata común (la más larga) a GND', ok: function (c) { return c.piezas('led-rgb').some(function (l) { return c.misma(c.red(l, 'C'), c.gnd()); }); } },
      { texto: 'Rojo → resistencia → pin 9', ok: function (c) { return c.piezas('led-rgb').some(function (l) { return !!c.puente(c.red(l, 'R'), c.redPlaca('D9'), 'resistencia'); }); } },
      { texto: 'Verde → resistencia → pin 10', ok: function (c) { return c.piezas('led-rgb').some(function (l) { return !!c.puente(c.red(l, 'G'), c.redPlaca('D10'), 'resistencia'); }); } },
      { texto: 'Azul → resistencia → pin 11', ok: function (c) { return c.piezas('led-rgb').some(function (l) { return !!c.puente(c.red(l, 'B'), c.redPlaca('D11'), 'resistencia'); }); } },
      { texto: 'Simula y mira cambiar los colores', ok: function (c) { return c.simulando() && c.visto('rgb'); } }
    ],
    reto: 'Cambia el programa en tu Arduino real para hacer color(255, 80, 0). ¿Qué color sale?'
  });

  /* ------------------------------------------------- 7 -------------------------------------------- */
  LAB.leccion({
    id: 'l07', numero: 7, titulo: 'Buzzer: sonidos y melodías',
    objetivo: 'Tocar la escala musical con un buzzer pasivo.',
    explicacion: [
      'El sonido es aire que vibra. Un buzzer pasivo vibra a la frecuencia que le mandes con tone(pin, frecuencia): 262 Hz es Do, 440 Hz es La.',
      'Un buzzer activo, en cambio, suena con solo darle 5 V, pero siempre con el mismo tono.',
      'Activa el sonido de tu computadora para escucharlo.'
    ],
    componentes: ['arduino-uno-r3', 'protoboard-400', 'buzzer-pasivo'],
    programa: 'buzzer-melodia',
    pasos: [
      { texto: 'Agrega un Arduino Uno y un buzzer pasivo', ok: function (c) { return c.hay('placa') && c.hay('buzzer'); } },
      { texto: 'Conecta el + del buzzer (pata larga) al pin 8', ok: function (c) { return c.piezas('buzzer').some(function (b) { return c.misma(c.red(b, '+'), c.redPlaca('D8')); }); } },
      { texto: 'Conecta el − del buzzer a GND', ok: function (c) { return c.piezas('buzzer').some(function (b) { return c.misma(c.red(b, '-'), c.gnd()); }); } },
      { texto: 'Simula y escucha la escala', ok: function (c) { return c.simulando() && c.visto('sonido'); } }
    ],
    reto: 'Escribe en tu Arduino real las notas de una canción que conozcas.'
  });

  /* ------------------------------------------------- 8 -------------------------------------------- */
  LAB.leccion({
    id: 'l08', numero: 8, titulo: 'Sensor de luz (LDR)',
    objetivo: 'Hacer una luz nocturna que se enciende sola al oscurecer.',
    explicacion: [
      'La fotorresistencia (LDR) baja su resistencia cuando recibe luz. Sola no da un voltaje: se combina con una resistencia fija de 10 kΩ para formar un divisor de voltaje.',
      'Con la LDR arriba (entre 5 V y A0) y la de 10 kΩ abajo (entre A0 y GND), más luz significa más voltaje en A0 y un número más alto en analogRead.',
      'El programa compara la lectura con un umbral: si es menor, está oscuro y enciende el LED.'
    ],
    componentes: ['arduino-uno-r3', 'protoboard-400', 'ldr', 'resistencia-1-4w', 'led-5mm'],
    props: { 'resistencia-1-4w': { ohms: 10000 } },
    programa: 'ldr-noche',
    pasos: [
      { texto: 'Agrega un Arduino Uno, una LDR y una resistencia de 10 kΩ', ok: function (c) { return c.hay('placa') && c.hay('ldr') && c.hay('resistencia', function (r) { return r.props.ohms >= 4700; }); } },
      { texto: 'Pon la LDR entre 5 V y A0', ok: function (c) { return !!c.puente(c.cinco(), c.redPlaca('A0'), 'ldr'); } },
      { texto: 'Pon la resistencia de 10 kΩ entre A0 y GND', ok: function (c) { return !!c.puente(c.redPlaca('A0'), c.gnd(), 'resistencia', function (r) { return r.props.ohms >= 4700; }); } },
      { texto: 'Conecta un LED con resistencia de 220 Ω al pin 13', ok: function (c) { return ledConResistencia(c, 'D13'); } },
      { texto: 'Simula y oscurece la LDR (menos de 10 lux)', ayuda: 'Arrastra sobre la LDR hacia la izquierda o usa el control «Luz que recibe».', ok: function (c) { return c.simulando() && c.visto('ledOscuro'); } }
    ],
    reto: 'Cambia el umbral del programa en tu Arduino real según la luz de tu salón.'
  });

  /* ------------------------------------------------- 9 -------------------------------------------- */
  LAB.leccion({
    id: 'l09', numero: 9, titulo: 'Sensor de temperatura (TMP36)',
    objetivo: 'Medir la temperatura y verla en el monitor serie.',
    explicacion: [
      'El TMP36 entrega un voltaje que depende de la temperatura: 0.5 V a 0 °C y sube 10 mV por cada grado (0.75 V = 25 °C).',
      'Con la cara plana hacia ti, sus patas son: +Vs (5 V), Vout (salida) y GND. Si lo conectas al revés se calienta y se daña.',
      'El programa convierte la lectura: voltaje = lectura × 5 ÷ 1023 y temperatura = (voltaje − 0.5) × 100.'
    ],
    componentes: ['arduino-uno-r3', 'protoboard-400', 'tmp36'],
    programa: 'tmp36-serial',
    pasos: [
      { texto: 'Agrega un Arduino Uno y un TMP36', ok: function (c) { return c.hay('placa') && c.hay('tmp36'); } },
      { texto: 'Conecta +Vs a 5 V', ok: function (c) { return c.piezas('tmp36').some(function (t) { return c.misma(c.red(t, '+Vs'), c.cinco()); }); } },
      { texto: 'Conecta Vout a A0', ok: function (c) { return c.piezas('tmp36').some(function (t) { return c.misma(c.red(t, 'Vout'), c.redPlaca('A0')); }); } },
      { texto: 'Conecta GND a GND', ok: function (c) { return c.piezas('tmp36').some(function (t) { return c.misma(c.red(t, 'GND'), c.gnd()); }); } },
      { texto: 'Simula y abre el monitor serie', ok: function (c) { return c.simulando() && c.visto('serial'); } },
      { texto: 'Sube la temperatura a más de 30 °C: el LED L de la placa se enciende', ok: function (c) { return c.simulando() && c.piezas('tmp36').some(function (t) { return t.props.temperatura > 31; }); } }
    ],
    reto: 'Agrega un LED rojo externo en el pin 13 como alarma visible.'
  });

  /* ------------------------------------------------- 10 ------------------------------------------- */
  LAB.leccion({
    id: 'l10', numero: 10, titulo: 'Servomotor',
    objetivo: 'Mover un servo a ángulos exactos.',
    explicacion: [
      'Un servo es un motor con engranes y un control interno que lo lleva al ángulo que le pidas (0° a 180°) con un pulso cada 20 ms.',
      'Tiene tres cables: café (GND), rojo (5 V) y naranja (señal). La señal puede ir a cualquier pin digital.',
      'Un servo pequeño (SG90) puede alimentarse del pin de 5 V del Arduino; uno grande (MG996R) necesita su propia fuente y GND común.'
    ],
    componentes: ['arduino-uno-r3', 'servo-sg90'],
    programa: 'servo-barrido',
    pasos: [
      { texto: 'Agrega un Arduino Uno y un servo SG90', ok: function (c) { return c.hay('placa') && c.hay('servo'); } },
      { texto: 'Cable café (GND) a GND', ok: function (c) { return c.piezas('servo').some(function (s) { return c.misma(c.red(s, 'GND'), c.gnd()); }); } },
      { texto: 'Cable rojo (VCC) a 5 V', ok: function (c) { return c.piezas('servo').some(function (s) { return c.misma(c.red(s, 'VCC'), c.cinco()); }); } },
      { texto: 'Cable naranja (señal) al pin 9', ok: function (c) { return c.piezas('servo').some(function (s) { return c.misma(c.red(s, 'SIG'), c.redPlaca('D9')); }); } },
      { texto: 'Simula y mira el barrido de 0° a 180°', ok: function (c) { return c.simulando() && c.visto('servo'); } },
      { texto: 'Sin errores en la revisión', ok: function (c) { return c.sinErrores(); } }
    ],
    reto: 'Cambia el servo por un MG996R y lee lo que dice la revisión sobre su alimentación.'
  });
})(window);
