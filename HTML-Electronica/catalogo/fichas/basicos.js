/* =====================================================================================================
   FICHAS "¿CÓMO FUNCIONA?" · COMPONENTES BÁSICOS (se carga solo al abrir una ficha)
   Formato: LAB.fichas[idDelCatalogo] = { como: ['párrafo', …], cuidado: 'texto', codigo: 'sketch' }
   Una misma ficha puede servir a varias piezas (ver la función para()).
   ===================================================================================================== */
(function (w) {
  'use strict';
  var LAB = w.BID.lab;
  function para(ids, ficha) { ids.forEach(function (id) { LAB.fichas[id] = ficha; }); }
  function conPrefijo(pref) { return LAB.catalogo.filter(function (d) { return d.id.indexOf(pref) === 0; }).map(function (d) { return d.id; }); }

  para(conPrefijo('protoboard'), {
    como: [
      'Una protoboard es una tablilla con orificios unidos por dentro con laminillas de metal. Al meter una pata en un orificio queda conectada con los demás orificios de su grupo.',
      'Cada columna numerada une cinco orificios: a, b, c, d y e por un lado, y f, g, h, i y j por el otro. El canal del centro las separa; por eso los circuitos integrados se colocan atravesándolo.',
      'Los rieles de los bordes (marcados + y −) corren a lo largo de la protoboard y sirven para repartir la alimentación. En algunas protoboards grandes el riel está cortado a la mitad.'
    ],
    cuidado: 'No metas patas demasiado gruesas: aflojan los contactos. Si algo no funciona, revisa que dos patas no estén en la misma columna por accidente.'
  });

  para(conPrefijo('resistencia').concat(['resistencia-potencia']), {
    como: [
      'Una resistencia se opone al paso de la corriente. Su valor se mide en ohms (Ω): mientras más ohms, menos corriente deja pasar.',
      'La ley de Ohm las relaciona: corriente = voltaje ÷ resistencia. Con 5 V y 220 Ω pasan unos 23 mA.',
      'El valor se lee con las bandas de color. En una de 4 bandas, las dos primeras son dígitos, la tercera es el multiplicador (cuántos ceros) y la cuarta la tolerancia. Rojo-rojo-café-dorado = 2, 2, ×10 = 220 Ω ±5 %.',
      'La potencia (1/4 W, 1/2 W…) dice cuánto calor puede disipar sin quemarse: potencia = voltaje × corriente.'
    ],
    cuidado: 'Si una resistencia se calienta mucho, está disipando más potencia de la que aguanta.',
    codigo: '// Una resistencia no se programa: limita la corriente.\n// Ejemplo: LED en el pin 9 con resistencia de 220 ohms\nvoid setup() { pinMode(9, OUTPUT); }\nvoid loop() { digitalWrite(9, HIGH); }'
  });

  para(['potenciometro-10k', 'potenciometro-deslizable', 'potenciometro-multivuelta', 'trimmer-10k', 'reostato'], {
    como: [
      'Un potenciómetro es una resistencia con un contacto que se desliza (el cursor). Entre los extremos siempre hay el valor total; entre un extremo y el cursor, una parte.',
      'Si conectas un extremo a 5 V y el otro a GND, el cursor entrega un voltaje entre 0 y 5 V según la posición: es un divisor de voltaje.'
    ],
    codigo: '// Lee un potenciómetro en A0\nvoid setup() { Serial.begin(9600); }\n\nvoid loop() {\n  int valor = analogRead(A0);   // 0 a 1023\n  Serial.println(valor);\n  delay(100);\n}'
  });

  para(['ldr', 'modulo-ldr'], {
    como: [
      'La fotorresistencia (LDR) está hecha de un material que conduce mejor cuando le llega luz: con mucha luz tiene pocos cientos de ohms; a oscuras, cerca de un millón.',
      'Para leerla con el Arduino se arma un divisor de voltaje con una resistencia fija de 10 kΩ y se mide el punto medio con analogRead.'
    ],
    codigo: '// LDR entre 5V y A0, resistencia de 10k entre A0 y GND\nvoid setup() { Serial.begin(9600); }\n\nvoid loop() {\n  int luz = analogRead(A0);   // más luz = número más alto\n  Serial.println(luz);\n  delay(200);\n}'
  });

  para(conPrefijo('capacitor').concat(['supercapacitor']), {
    como: [
      'Un capacitor tiene dos placas de metal separadas por un aislante. Guarda carga eléctrica y la devuelve rápido, como un pequeño tanque de energía.',
      'Se usa para filtrar el ruido de la alimentación, estabilizar el voltaje junto a motores y chips, y medir tiempos (junto con una resistencia).',
      'Los cerámicos no tienen polaridad y se leen por código: 104 = 10 seguido de 4 ceros en picofaradios = 100 000 pF = 100 nF. Los electrolíticos sí tienen polaridad: la franja marca el negativo.',
      'En corriente directa, una vez cargado, el capacitor ya no deja pasar corriente.'
    ],
    cuidado: 'Nunca conectes un electrolítico al revés ni con más voltaje del que marca: puede inflarse o explotar.'
  });

  para(['diodo-1n4007', 'diodo-1n4148', 'diodo-schottky', 'diodo-zener-5v1', 'diodo-tvs'], {
    como: [
      'Un diodo deja pasar la corriente en un solo sentido: del ánodo al cátodo (el lado de la franja). Al conducir "se queda" con unos 0.7 V.',
      'El 1N4007 se usa para proteger contra polaridad invertida y como diodo de protección (flyback) en motores y relevadores: se pone en paralelo con la carga, con la franja hacia el positivo.',
      'El diodo zener se usa al revés: conduce cuando el voltaje llega a su valor (5.1 V) y así lo mantiene fijo.'
    ]
  });

  para(['led-5mm', 'led-3mm', 'led-10mm', 'led-alto-brillo', 'led-ir', 'led-uv', 'led-parpadeo'], {
    como: [
      'LED significa diodo emisor de luz. Como todo diodo, solo deja pasar corriente en un sentido: entra por la pata larga (ánodo, +) y sale por la corta (cátodo, −, lado plano).',
      'Cada color "se queda" con un voltaje distinto: rojo ≈ 2 V, verde ≈ 2.2 V, azul y blanco ≈ 3.1 V.',
      'Siempre lleva una resistencia en serie. Se calcula así: R = (voltaje de la fuente − voltaje del LED) ÷ corriente. Para 5 V y LED rojo a 15 mA: (5 − 2) ÷ 0.015 = 200 Ω → 220 Ω.'
    ],
    cuidado: 'Sin resistencia, un LED se quema en segundos. Más de 5 V al revés también lo daña.',
    codigo: '// LED en el pin 13 (con resistencia de 220 ohms)\nvoid setup() {\n  pinMode(13, OUTPUT);\n}\n\nvoid loop() {\n  digitalWrite(13, HIGH);\n  delay(500);\n  digitalWrite(13, LOW);\n  delay(500);\n}'
  });

  para(['led-rgb-catodo', 'led-rgb-anodo', 'led-bicolor'], {
    como: [
      'Un LED RGB trae tres LEDs (rojo, verde y azul) que comparten una pata: la más larga.',
      'En el de cátodo común esa pata va a GND y cada color se enciende con HIGH. En el de ánodo común va a 5 V y cada color se enciende con LOW.',
      'Variando la intensidad de cada color con analogWrite se forman millones de colores.'
    ],
    codigo: '// LED RGB de cátodo común en los pines 9, 10 y 11\nvoid setup() { }\n\nvoid loop() {\n  analogWrite(9, 255); analogWrite(10, 0);   analogWrite(11, 0);   delay(1000); // rojo\n  analogWrite(9, 0);   analogWrite(10, 255); analogWrite(11, 0);   delay(1000); // verde\n  analogWrite(9, 0);   analogWrite(10, 0);   analogWrite(11, 255); delay(1000); // azul\n}'
  });

  para(['2n2222', 'bc547', '2n3904', 'tip120', 'tip122', 'tip31', 'tip41'], {
    como: [
      'Un transistor NPN funciona como un interruptor que se controla con corriente: una corriente pequeña que entra por la base permite que pase una corriente grande del colector al emisor.',
      'Para encender un motor con un Arduino: el pin va a la base a través de una resistencia de 1 kΩ, el emisor a GND y la carga entre el positivo y el colector.',
      'Los Darlington (TIP120, TIP122) son dos transistores en uno: necesitan todavía menos corriente en la base.'
    ],
    cuidado: 'Si la carga es un motor o relevador, agrega un diodo 1N4007 en paralelo con ella.',
    codigo: '// Motor con transistor en el pin 9 (resistencia de 1k a la base)\nvoid setup() { pinMode(9, OUTPUT); }\n\nvoid loop() {\n  digitalWrite(9, HIGH);  // motor encendido\n  delay(2000);\n  digitalWrite(9, LOW);   // motor apagado\n  delay(2000);\n}'
  });

  para(['irlz44n', 'irfz44n', 'irf520', '2n7000', 'irf9540'], {
    como: [
      'Un MOSFET es un interruptor que se controla con voltaje: casi no consume corriente en la compuerta (G), y cuando el voltaje entre compuerta y fuente (S) supera su umbral, deja pasar corriente del drenador (D) a la fuente.',
      'Los de "nivel lógico" como el IRLZ44N abren por completo con 5 V; otros, como el IRF520 o el IRFZ44N, necesitan 10 V para no calentarse.',
      'Pon una resistencia de unos 10 kΩ entre compuerta y GND para que quede apagado cuando el pin no esté definido.'
    ]
  });

  LAB.fichas.ne555 = {
    como: [
      'El 555 es un temporizador: compara voltajes dentro del chip y cambia su salida entre alto y bajo.',
      'En modo astable (con dos resistencias y un capacitor) oscila solo y puede hacer parpadear un LED sin microcontrolador. En modo monoestable da un pulso de duración fija al recibir un disparo.',
      'Simulación del oscilador: próximamente.'
    ]
  };
  LAB.fichas['74hc595'] = {
    como: [
      'El 74HC595 convierte datos que llegan en serie (uno tras otro) en 8 salidas en paralelo. Con solo 3 pines del Arduino (datos, reloj y cerrojo) controlas 8 LEDs, y encadenando varios, muchos más.'
    ],
    codigo: '// 74HC595: SER al pin 11, SRCLK al 12, RCLK al 8\nconst int datos = 11, reloj = 12, cerrojo = 8;\n\nvoid setup() {\n  pinMode(datos, OUTPUT); pinMode(reloj, OUTPUT); pinMode(cerrojo, OUTPUT);\n}\n\nvoid loop() {\n  for (int n = 0; n < 256; n++) {\n    digitalWrite(cerrojo, LOW);\n    shiftOut(datos, reloj, MSBFIRST, n);\n    digitalWrite(cerrojo, HIGH);\n    delay(200);\n  }\n}'
  };
  para(['l293d', 'l298n'], {
    como: [
      'Un puente H son cuatro interruptores que permiten invertir el sentido de la corriente en un motor: así gira hacia adelante o hacia atrás.',
      'Por cada motor hay dos entradas (IN1 e IN2): HIGH y LOW = adelante; LOW y HIGH = atrás; iguales = detenido. La entrada EN (enable) con PWM controla la velocidad.',
      'El L298N pierde cerca de 2 V: con 6 V de baterías, el motor recibe unos 4 V.'
    ],
    cuidado: 'Une siempre el GND del puente H con el GND del Arduino.',
    codigo: '// Motor A del L298N: ENA al pin 9, IN1 al 8, IN2 al 7\nvoid setup() {\n  pinMode(8, OUTPUT); pinMode(7, OUTPUT);\n}\n\nvoid loop() {\n  digitalWrite(8, HIGH); digitalWrite(7, LOW);   // adelante\n  analogWrite(9, 200);                           // velocidad (0-255)\n  delay(2000);\n  digitalWrite(8, LOW); digitalWrite(7, HIGH);   // atrás\n  delay(2000);\n}'
  });
  para(['lm7805', 'lm7812', 'lm7905', 'lm317', '78l05', 'ams1117-3v3', 'ams1117-5v'], {
    como: [
      'Un regulador lineal entrega un voltaje fijo aunque la entrada cambie. El sobrante lo convierte en calor: calor = (entrada − salida) × corriente.',
      'El 7805 necesita al menos 7 V en la entrada para dar 5 V estables. Lleva un capacitor de 0.33 µF en la entrada y uno de 0.1 µF en la salida.',
      'El LM317 es ajustable: mantiene 1.25 V entre OUT y ADJ, y con dos resistencias eliges la salida.'
    ],
    cuidado: 'Si cae mucho voltaje con mucha corriente, necesita disipador.'
  });
  para(conPrefijo('pila').concat(conPrefijo('portapilas'), conPrefijo('lipo'), ['cr2032', 'li-ion-18650', 'plomo-6v', 'plomo-12v', 'power-bank']), {
    como: [
      'Una batería convierte energía química en eléctrica. Tiene cuatro datos importantes: voltaje (V), capacidad (mAh, cuánto dura), corriente máxima (cuánto puede dar a la vez) y resistencia interna (cuánto baja su voltaje al exigirle).',
      'Duración aproximada = capacidad ÷ consumo. Una pila de 9 V de 500 mAh con un circuito de 50 mA dura unas 10 horas.',
      'Las pilas en serie suman voltaje (4 × 1.5 V = 6 V); en paralelo suman capacidad.'
    ],
    cuidado: 'Las baterías de litio (LiPo, 18650) solo se cargan con un cargador para litio y nunca se ponen en corto: pueden incendiarse.'
  });
  LAB.fichas['fuente-laboratorio'] = {
    como: [
      'La fuente de laboratorio da el voltaje que elijas y tiene un límite de corriente: si el circuito pide más (por ejemplo, por un corto), la fuente baja su voltaje para protegerlo. A esto se le llama modo de corriente constante (CC).'
    ]
  };
  LAB.fichas.multimetro = {
    como: [
      'El multímetro mide varias cosas según la posición de la perilla.',
      'Voltaje: se conecta en paralelo, la punta roja en VΩ y la negra en COM, tocando los dos puntos entre los que quieres medir.',
      'Corriente: se conecta en serie, es decir, el circuito se abre y la corriente pasa por el multímetro (bornes A y COM). Si lo pones en paralelo con una fuente, provocas un corto.',
      'Resistencia y continuidad: siempre con el circuito apagado. La continuidad pita cuando dos puntos están unidos.'
    ]
  };
  LAB.fichas['dht11'] = {
    como: ['El DHT11 tiene un sensor de humedad y un termistor, y un pequeño chip que envía las dos lecturas por un solo cable digital. Solo puede leerse una vez por segundo.'],
    codigo: '// DHT11 en el pin 2 (librería "DHT sensor library" de Adafruit)\n#include <DHT.h>\nDHT dht(2, DHT11);\n\nvoid setup() {\n  Serial.begin(9600);\n  dht.begin();\n}\n\nvoid loop() {\n  float h = dht.readHumidity();\n  float t = dht.readTemperature();\n  Serial.print("Temperatura: "); Serial.print(t);\n  Serial.print(" C  Humedad: "); Serial.print(h); Serial.println(" %");\n  delay(2000);\n}'
  };
  LAB.fichas['hc-sr04'] = {
    como: [
      'El HC-SR04 manda un chillido ultrasónico (40 kHz, no lo oímos) y escucha el eco. Midiendo cuánto tarda en volver calcula la distancia: el sonido viaja a unos 343 m/s.',
      'distancia (cm) = tiempo del eco (µs) ÷ 58.'
    ],
    codigo: '// HC-SR04: TRIG al pin 9, ECHO al pin 10\nconst int TRIG = 9, ECHO = 10;\n\nvoid setup() {\n  pinMode(TRIG, OUTPUT);\n  pinMode(ECHO, INPUT);\n  Serial.begin(9600);\n}\n\nvoid loop() {\n  digitalWrite(TRIG, LOW);  delayMicroseconds(2);\n  digitalWrite(TRIG, HIGH); delayMicroseconds(10);   // pulso de disparo\n  digitalWrite(TRIG, LOW);\n  long tiempo = pulseIn(ECHO, HIGH);                // duración del eco\n  float cm = tiempo / 58.0;\n  Serial.print(cm); Serial.println(" cm");\n  delay(200);\n}'
  };
  LAB.fichas['pir-hc-sr501'] = {
    como: ['El sensor PIR detecta cambios en el calor infrarrojo que emiten las personas. La cúpula blanca es una lente que divide la vista en zonas: cuando algo caliente pasa de una zona a otra, la salida se pone en alto.'],
    codigo: '// PIR en el pin 2, LED en el 13\nvoid setup() {\n  pinMode(2, INPUT);\n  pinMode(13, OUTPUT);\n}\n\nvoid loop() {\n  digitalWrite(13, digitalRead(2));\n}'
  };
  para(['tmp36', 'lm35'], {
    como: [
      'Estos sensores entregan un voltaje proporcional a la temperatura: 10 mV por grado. El TMP36 suma 0.5 V para poder medir bajo cero (0.75 V = 25 °C); el LM35 no (0.25 V = 25 °C).',
      'Con la cara plana hacia ti, las patas son: alimentación, salida y GND.'
    ],
    cuidado: 'Si lo conectas al revés se calienta en segundos y se daña.',
    codigo: '// TMP36 en A0\nvoid setup() { Serial.begin(9600); }\n\nvoid loop() {\n  float v = analogRead(A0) * 5.0 / 1023.0;\n  float t = (v - 0.5) * 100.0;   // para el LM35: t = v * 100\n  Serial.println(t);\n  delay(1000);\n}'
  });
  LAB.fichas['lcd-16x2-i2c'] = {
    como: ['La pantalla LCD de 16×2 muestra 2 renglones de 16 caracteres. El adaptador I2C (chip PCF8574 en la parte trasera) reduce los cables a 4: VCC, GND, SDA y SCL. En el Uno, SDA es A4 y SCL es A5.'],
    codigo: '#include <Wire.h>\n#include <LiquidCrystal_I2C.h>\nLiquidCrystal_I2C lcd(0x27, 16, 2);\n\nvoid setup() {\n  lcd.init();\n  lcd.backlight();\n  lcd.print("Hola, mundo!");\n}\n\nvoid loop() { }'
  };
  LAB.fichas['oled-096-i2c'] = {
    como: ['Cada punto de una pantalla OLED es un pequeño LED orgánico que brilla por sí mismo, por eso no necesita luz de fondo y se ve con mucho contraste. Esta tiene 128×64 puntos y se conecta por I2C.'],
    codigo: '#include <Adafruit_SSD1306.h>\nAdafruit_SSD1306 pantalla(128, 64, &Wire, -1);\n\nvoid setup() {\n  pantalla.begin(SSD1306_SWITCHCAPVCC, 0x3C);\n  pantalla.clearDisplay();\n  pantalla.setTextColor(SSD1306_WHITE);\n  pantalla.setCursor(0, 0);\n  pantalla.print("Hola");\n  pantalla.display();\n}\n\nvoid loop() { }'
  };
  LAB.fichas['rele-1ch'] = {
    como: [
      'Un relevador es un interruptor mecánico movido por un electroimán. El Arduino controla la bobina (5 V) y los contactos pueden manejar otro circuito, incluso de corriente alterna.',
      'COM es el común; NO (normalmente abierto) se une a COM cuando el relevador se activa; NC (normalmente cerrado) está unido a COM cuando está en reposo.',
      'Este módulo se activa con LOW en IN y ya trae su transistor y su diodo de protección.'
    ],
    cuidado: 'La corriente de los contactos de pared (127 V) puede matar. Practica con cargas de corriente directa y bajo supervisión.',
    codigo: '// Relevador en el pin 7 (se activa con LOW)\nvoid setup() { pinMode(7, OUTPUT); digitalWrite(7, HIGH); }\n\nvoid loop() {\n  digitalWrite(7, LOW);   // activa\n  delay(2000);\n  digitalWrite(7, HIGH);  // desactiva\n  delay(2000);\n}'
  };
  para(['servo-sg90', 'servo-mg90s', 'servo-mg996r', 'servo-continuo'], {
    como: [
      'Un servo tiene un motor, engranes, un potenciómetro y un circuito de control. Recibe un pulso cada 20 ms: un pulso de 1 ms lo lleva a 0°, uno de 1.5 ms a 90° y uno de 2 ms a 180°.',
      'La librería Servo genera esos pulsos por ti con miServo.write(ángulo).'
    ],
    cuidado: 'Los servos grandes piden mucha corriente: aliméntalos con una fuente aparte y une las tierras.',
    codigo: '#include <Servo.h>\nServo s;\n\nvoid setup() { s.attach(9); }\n\nvoid loop() {\n  s.write(0);   delay(1000);\n  s.write(90);  delay(1000);\n  s.write(180); delay(1000);\n}'
  });
  para(['motor-dc-130', 'motor-tt', 'motor-n20', 'motor-dc-12v', 'motor-dc-24v', 'motor-vibracion', 'ventilador-5v', 'ventilador-12v', 'bomba-agua', 'bomba-peristaltica', 'solenoide-12v', 'electroiman-5v', 'valvula-solenoide'], {
    como: [
      'Un motor de corriente directa tiene imanes y una bobina que gira. A más voltaje, más velocidad; si inviertes los cables, gira al revés.',
      'Al arrancar o trabarse consume mucha más corriente que en marcha, por eso nunca se conecta directo a un pin: se usa un transistor, un MOSFET o un puente H.',
      'Al apagarlo, la bobina genera un pico de voltaje inverso: un diodo en paralelo (flyback) lo absorbe.'
    ]
  });
  para(['buzzer-activo', 'buzzer-pasivo'], {
    como: [
      'Un buzzer tiene una laminilla que vibra y produce sonido. El activo trae su propio oscilador: suena con solo darle voltaje. El pasivo necesita que le mandes la vibración con tone(), y por eso puede tocar notas.'
    ],
    codigo: '// Buzzer pasivo en el pin 8\nvoid setup() { }\n\nvoid loop() {\n  tone(8, 440);   // La\n  delay(500);\n  noTone(8);\n  delay(500);\n}'
  });
  LAB.fichas['boton-tactil'] = {
    como: [
      'El botón de 4 patas une sus dos lados mientras lo presionas. Las patas están unidas por pares (1a con 1b y 2a con 2b), así que se coloca atravesando el canal de la protoboard.',
      'Para leerlo necesitas una resistencia de 10 kΩ que mantenga el pin en un valor conocido cuando lo sueltas (pull-down a GND o pull-up a 5 V), o usar INPUT_PULLUP.'
    ],
    codigo: '// Botón entre el pin 2 y GND, usando la resistencia interna\nvoid setup() {\n  pinMode(2, INPUT_PULLUP);\n  pinMode(13, OUTPUT);\n}\n\nvoid loop() {\n  bool presionado = digitalRead(2) == LOW;   // con pull-up se lee al revés\n  digitalWrite(13, presionado);\n}'
  };
})(window);
