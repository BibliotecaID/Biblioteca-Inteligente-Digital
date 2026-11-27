# Clasificación de componentes para el código propio (Etapa 1)

22-nov-2026 · Revisión de las **430 piezas** del catálogo antes de programar el intérprete de Arduino.
Aprobada por el autor el 22-nov-2026, con la excepción de `ledc…` del ESP32 (propuesta 6) y los cambios al catálogo
(propuesta 1).

**Estado (22-nov-2026):** Fases 1, 2, 3 y 4 terminadas. De los 71 componentes de la Fase 3 funcionan 69: faltan la
OLED por SPI y el expansor MCP23017 (el escáner I2C lo encuentra, pero sin registros ni librería). De "solo si queda
estable" se hizo la OLED I2C; los demás opcionales (ST7920, TFT, sensores I2C menos comunes, TCS3200, HX710,
PCA9685, shield L293D, RFID, GPS, IR) quedaron en `TODO.md`. La Fase 4 trae clases básicas, referencias y punteros
simples. Detalles y límites en `DECISIONES.md`.

## Resumen

| Grupo | Piezas |
|---|---:|
| **(c) Placas programables** | **17** (+3 candidatas, ver abajo) |
| **(a) Controlables por código** | **264** |
| · Funcionan desde la Fase 1 (solo pines) | 103 |
| · Fase 2 (pulsos, registros, interrupciones, `tone`) | 17 |
| · Fase 3 (librerías y pantallas) | 71 |
| · Al final de la Fase 3, solo si queda estable | 25 |
| · Sin soporte de código (con motivo) | 48 |
| **(b) Pasivos y de apoyo** (siguen funcionando en el circuito) | **146** |
| **Total** | **430** |

### Cómo se entiende el "soporte"

- **Pines**: el código usa `digitalWrite`, `analogWrite`, `digitalRead`, `analogRead`. El componente responde por
  el cálculo eléctrico que el simulador ya tiene (LED, relevador, puente H, sensor con salida analógica…).
  No necesita librería.
- **Protocolo**: `pulseIn`, `shiftOut`/`shiftIn`, interrupciones, `tone`. El simulador "escucha" los flancos de los
  pines de la placa y el componente reacciona (el 74HC595 guarda los bits, el HC-SR04 devuelve el eco…).
- **Librería**: el código usa la librería real (`#include <DHT.h>`, `Servo`, `LiquidCrystal_I2C`…) con sus funciones
  de siempre. El simulador **no** simula los bits del cable: revisa que el componente esté bien cableado a los pines que
  dice el código y alimentado, y responde con los valores del componente (los que se ajustan con el deslizador en
  Propiedades). Si está mal cableado se comporta como en la vida real (`begin()` devuelve `false`, lecturas `NAN`, la
  pantalla no muestra nada) **y además** aparece un aviso claro.
- En I2C cada pieza tendrá su **dirección editable** (p. ej. LCD 0x27/0x3F): si el código usa otra, no responde, como en
  la placa real.

---

## (c) Placas programables · 17

Las 17 aceptan **"Mi código"** en Arduino (C/C++). Cada familia tiene su perfil (tamaño de `int`, resolución del ADC,
pines con interrupción, memoria EEPROM). Se respetan los pines de cada placa: usar un pin que no existe, PWM en un pin
sin `~` o `analogRead` en un pin sin ADC da error con el número de línea.

| Placas | `int` | ADC | Interrupciones (`attachInterrupt`) | Notas |
|---|---|---|---|---|
| Arduino Uno R3, Nano | 16 bits | 10 bits (0–1023) | D2, D3 | `double` = `float` (32 bits), como en AVR |
| Arduino Mega 2560 | 16 bits | 10 bits | D2, D3, D18–D21 | 4 puertos serie: por ahora solo `Serial` |
| Arduino Leonardo, Pro Micro | 16 bits | 10 bits | D0, D1, D2, D3, D7 | Teclado/ratón USB (HID): no |
| Arduino Nano Every | 16 bits | 10 bits | todos | |
| Arduino Uno R4 Minima / WiFi | 32 bits | 10 bits | los del simulador | R4 WiFi: WiFi y matriz de LEDs integrada, no |
| Arduino Nano 33 IoT / BLE | 32 bits | 10 bits | los del simulador | WiFi/Bluetooth: no |
| ESP32 DevKit | 32 bits | 12 bits (0–4095) | casi todos | WiFi/Bluetooth y `ledc…`: no (ver decisión 6) |
| NodeMCU ESP8266, Wemos D1 mini | 32 bits | 10 bits (solo A0) | los del simulador | WiFi: no |
| Raspberry Pi Pico, Pico W, Pico 2 | 32 bits | 10 bits | todos | En Arduino (núcleo arduino-pico). MicroPython: no |
| Digispark (ATtiny85) | 16 bits | 10 bits | P2 | **No tiene `Serial`**: si el código lo usa, error claro |

**Candidatas (hoy no son placas en el simulador):** el **ATmega328P** y el **ATtiny85** sueltos (chips DIP para
armar tu propio Arduino) y el **ESP32-CAM** (en el catálogo es un módulo). Se pueden volver programables dándoles
el perfil de placa (y pidiendo cristal y alimentación en el 328P), pero eso cambia cómo están dados de alta.
**Propuesta:** hacerlo al terminar la Fase 3. Mientras tanto se quedan como están.

---

## (a) Controlables por código · 264

### Funcionan desde la Fase 1, solo con pines · 103

Ya responden eléctricamente; basta con que el intérprete mueva los pines.

| Componentes | Cant. | Cómo se usan desde el código |
|---|---:|---|
| LED 3, 5 y 10 mm, alto brillo, infrarrojo, ultravioleta, de parpadeo automático | 7 | `digitalWrite` / `analogWrite` (brillo con PWM) |
| LED RGB cátodo común, RGB ánodo común, bicolor | 3 | `analogWrite` por color |
| Barra de 10 LEDs | 1 | `digitalWrite` por LED |
| Display de 7 segmentos de 1 dígito (directo) | 1 | `digitalWrite` por segmento |
| Módulo diodo láser 5 V | 1 | `digitalWrite` |
| Buzzer activo | 1 | `digitalWrite` (el pasivo, con `tone`, en la Fase 2) |
| Botones: táctil de 4 patas, 2 patas, de panel, con LED, paro de emergencia, final de carrera, reed | 7 | `digitalRead` (con `INPUT_PULLUP` o resistencia) |
| Interruptores: deslizable, palanca, balancín, DIP de 4 y de 8 | 5 | `digitalRead` |
| Potenciómetros: rotativo, deslizable, multivuelta, trimmer, reóstato | 5 | `analogRead` del cursor |
| LDR, termistor NTC, termistor PTC (en divisor de voltaje) | 3 | `analogRead` |
| TMP36, LM35 | 2 | `analogRead` + fórmula |
| Módulos con salida analógica y/o digital: LDR, UV GUVA-S12SD, MQ-2, MQ-3, MQ-4, MQ-5, MQ-6, MQ-7, MQ-8, MQ-9, MQ-135, llama, micrófono KY-038, MAX4466, inclinación SW-520D, vibración SW-420, golpe KY-031, Sharp GP2Y0A21, IR de obstáculos FC-51, TCRT5000, PIR HC-SR501, radar RCWL-0516, HLK-LD2410 (solo su pin OUT), humedad de suelo capacitivo y resistivo, lluvia FC-37, nivel de agua, turbidez, pH, TDS, fuerza FSR402, flex, corriente ACS712, divisor de voltaje 0–25 V, Hall KY-003, táctil TTP223, pulso (valor fijo ajustable), encoder óptico (salida DO), joystick KY-023 | 39 | `analogRead` / `digitalRead`. El valor se ajusta con el deslizador o arrastrando sobre la pieza durante la simulación |
| Relevadores de 1, 2, 4, 8 y 16 canales, SSR-40DA | 6 | `digitalWrite` en IN (activo en bajo o alto según el módulo) |
| Puentes H: L298N, L9110S, TB6612FNG, DRV8833, DRV8871, BTS7960, L293D (chip) | 7 | `digitalWrite` para el sentido + `analogWrite` en EN/PWM para la velocidad |
| Cargas a través de un driver (transistor, relevador o puente H): motor DC 130, TT, N20, 12 V, 24 V, vibración, ventiladores de 5 y 12 V, bomba de agua, bomba peristáltica, solenoide, electroimán, electroválvula, Peltier, calentador | 15 | Indirecto: el código maneja el driver; el motor gira según el voltaje que recibe |

### Fase 2 · 17

| Componentes | Cant. | Cómo |
|---|---:|---|
| Buzzer pasivo | 1 | `tone(pin, Hz[, ms])`, `noTone` |
| Bocina 8 Ω | 1 | `tone` (hoy no suena; propuesta: que suene como el buzzer pasivo) |
| Ultrasónicos HC-SR04 y JSN-SR04T | 2 | Pulso en TRIG + `pulseIn(ECHO, HIGH)` → distancia del deslizador |
| 74HC595 (registro de salida) | 1 | `shiftOut` o pulsos a mano + latch; sus salidas QA–QH encienden LEDs o un 7 segmentos. Se pueden encadenar |
| 74HC165 (registro de entrada) | 1 | `shiftIn` o pulsos a mano |
| CD4017, CD4060 (contadores) | 2 | Pulsos de reloj desde un pin |
| CD4511 (BCD a 7 segmentos) | 1 | 4 pines con el número en binario |
| 74HC00, 74HC04, 74HC08, 74HC14 (compuertas), 74HC74 (flip-flop D), 74HC138 (decodificador), 74HC4051 (multiplexor analógico) | 7 | Pines; hoy estos chips solo consumen corriente: les doy su lógica |
| Sensor de flujo YF-S201 | 1 | Interrupciones contando pulsos (≈ 450 por litro; el caudal se ajusta) |

### Fase 3 · librerías y pantallas · 71

| Componentes | Cant. | Librería / cómo |
|---|---:|---|
| Servos SG90, MG90S, MG996R, de rotación continua | 4 | `Servo` (`attach`, `write`, `writeMicroseconds`, `read`, `detach`) |
| Motor 28BYJ-48 + driver ULN2003 (módulo) + chips ULN2003 y ULN2803 | 4 | `Stepper`. Requiere cambios: el módulo ULN2003 no tiene salidas hacia el motor y los chips ULN no tienen modelo eléctrico (ver propuesta 1) |
| NEMA 8, 11, 14, 17, 23 + drivers A4988, DRV8825, TMC2209, TB6600 | 9 | Pulsos en STEP y sentido en DIR (a mano o con `Stepper`); `AccelStepper` básico si queda estable. Hoy el motor no gira: le agrego el giro por pasos |
| Motor brushless + ESC 30 A | 2 | `Servo` en la señal del ESC → velocidad |
| DHT11, DHT22 | 2 | `DHT` (`readTemperature`, `readHumidity`, `computeHeatIndex`). Agrego el valor de humedad |
| DS18B20 (TO-92) y sonda DS18B20 | 2 | `OneWire` + `DallasTemperature` |
| Teclados matriciales 4×4 y 3×4 | 2 | `Keypad` (`getKey`, `waitForKey`, `getState`). Agrego poder presionar las teclas durante la simulación |
| Encoder rotativo KY-040 | 1 | `digitalRead`/interrupciones en CLK y DT. Agrego girarlo con clics durante la simulación |
| LCD 16×2 I2C y 20×4 I2C | 2 | `LiquidCrystal_I2C` (`init`/`begin`, `print`, `setCursor`, `clear`, `createChar`, `backlight`/`noBacklight`, `scrollDisplayLeft`…) |
| LCD 16×2 paralelo | 1 | `LiquidCrystal` (RS, E, D4–D7), mismas funciones |
| Display de 4 dígitos TM1637 | 1 | `TM1637Display` (`showNumberDec`, `showNumberDecEx`, `setSegments`, `setBrightness`, `clear`) |
| Matriz 8×8 MAX7219, display de 8 dígitos MAX7219, matriz 32×8 (4 × MAX7219) | 3 | `LedControl` (`setLed`, `setRow`, `setDigit`, `setChar`, `clearDisplay`, `setIntensity`, `shutdown`), también por `SPI`/`shiftOut` a mano |
| Tira NeoPixel de 8 y anillo de 12 | 2 | `Adafruit_NeoPixel` (`begin`, `setPixelColor`, `show`, `clear`, `setBrightness`, `Color`, `ColorHSV`, `fill`) |
| OLED 0.96" SSD1306 (I2C y SPI) y OLED 1.3" SH1106 | 3 | `Adafruit_SSD1306` / `Adafruit_SH110X` + `Adafruit_GFX` (texto, píxeles, líneas, rectángulos, círculos, triángulos, `drawBitmap`). **Al final de la fase y solo si es estable** |
| Sensores I2C/SPI con su librería más común: MPU6050, BMP180, BMP280, BME280, SHT31, AHT10, BH1750, VL53L0X, VL53L1X, INA219, INA226, MLX90614, HMC5883L, QMC5883L, ADXL345, AS5600, MAX6675, MAX31855 | 18 | Librerías Adafruit / de uso común (p. ej. `Adafruit_MPU6050`, `Adafruit_BMP280`, `BH1750`, `max6675`). El MPU6050 también con `Wire` a mano (registros 0x3B…), que es como suele enseñarse. Agrego deslizadores para sus valores |
| HX711 + celda de carga | 2 | `HX711` (`begin`, `read`, `get_units`, `tare`, `set_scale`). Peso ajustable |
| MCP3008 (ADC SPI) | 1 | `SPI` a mano o `Adafruit_MCP3008`: lee el voltaje real de sus 8 canales |
| PCF8574 y MCP23017 (expansores I2C) | 2 | `Wire` a mano / `Adafruit_MCP23X17`: sus pines encienden LEDs o leen botones |
| Relojes DS1307, DS3231 (módulo y chip), PCF8563 | 4 | `RTClib` (`now`, `adjust`, `DateTime`…). Toman la hora de la computadora |
| Seguidores de línea de 3 y 5 canales, QTR-8A | 3 | `digitalRead`/`analogRead` por canal. Hoy no entregan señal: les agrego un valor por canal |
| Fotodiodo, fototransistor | 2 | `analogRead`. Hoy son circuito abierto: les agrego un modelo de luz como el de la LDR |
| Módulo MOSFET IRF520 | 1 | `analogWrite` en SIG. Hoy no conmuta: le agrego su modelo |

### Al final de la Fase 3, solo si queda estable · 25

Las implemento solo si lo anterior queda sólido. Si no, pasan a `TODO.md`.

| Componentes | Cant. | Cómo lo haría |
|---|---:|---|
| LCD gráfico 128×64 ST7920 | 1 | Subconjunto de `U8g2` (`drawStr`, `drawBox`, `drawFrame`, `drawLine`, `drawCircle`, `sendBuffer`) sobre el mismo motor de dibujo de la OLED |
| TFT ILI9341, ST7735, ST7789 | 3 | `Adafruit_GFX` a color con `Adafruit_ILI9341` / `Adafruit_ST7735` / `Adafruit_ST7789` (mismo motor que la OLED). El táctil del ILI9341: no |
| Sensores I2C menos comunes: CCS811, SGP30, BME680, TSL2561, VEML6070, TCS34725, APDS9960, PAJ7620, BNO055, MPU9250, LSM9DS1, AMG8833 | 12 | Igual que los demás I2C: su librería Adafruit/común con valores ajustables |
| TCS3200 (color) | 1 | `pulseIn` sobre su frecuencia según los filtros S2/S3 |
| Sensor de presión MPS20N0040D (HX710) | 1 | Como el HX711 |
| PCA9685 (16 servos I2C) | 1 | `Adafruit_PWMServoDriver`. Requiere agregarle las 16 salidas al módulo |
| Shield de motores L293D | 1 | `AFMotor` (`AF_DCMotor`, `setSpeed`, `run`) |
| Lector RFID RC522 | 1 | `MFRC522` con una tarjeta virtual (UID editable y botón "acercar tarjeta") |
| GPS NEO-6M y NEO-M8N | 2 | `TinyGPSPlus` + `SoftwareSerial` con coordenadas ajustables |
| Receptor IR VS1838B + emisor IR KY-005 | 2 | `IRremote` entre dos placas del mismo circuito (no hay control remoto en el catálogo) |

### Sin soporte de código · 48

Siguen en el catálogo y funcionan eléctricamente (alimentación, consumo, revisión), pero el código no los controla.

| Componentes | Cant. | Motivo |
|---|---:|---|
| Bluetooth HC-05, HC-06, HM-10 · WiFi ESP-01 | 4 | WiFi/Bluetooth no (decisión del autor) |
| Radio NRF24L01, LoRa SX1278, SX1276, RFM95, RF 433 MHz TX y RX, RF 315 MHz RX, XBee | 8 | Comunicación inalámbrica entre dispositivos fuera del alcance |
| GSM SIM800L, SIM900, 4G A7670 | 3 | Red celular |
| CAN MCP2515, RS485, RS232, Ethernet W5100, W5500, ENC28J60 | 6 | Redes y buses industriales: necesitan otro equipo del otro lado |
| Micro SD, DFPlayer Mini, MP3 YX5300, grabador ISD1820, amplificador I2S MAX98357A, micrófono I2S INMP441 | 6 | Archivos y audio digital: no hay archivos ni audio que procesar |
| Nextion 2.4", papel electrónico 2.9", panel HUB75 P10 | 3 | Nextion se programa con su propio editor; e-paper y HUB75 usan librerías muy grandes y temporización fina |
| Cámara OV7670, lector de huellas AS608, lector de código de barras GM65, NFC PN532, pantalla táctil resistiva | 5 | Necesitan imágenes, huellas o tarjetas reales |
| MAX30102 (pulso/oxígeno), AD8232 (electrocardiograma), contador Geiger | 3 | Señales biológicas o físicas que no se pueden aproximar con un valor fijo |
| MH-Z19, PMS5003, TF-Luna, LiDAR LD06, RPLIDAR A1 | 5 | Protocolos UART propios; los LiDAR de 360° necesitan un entorno que medir |
| ZMPT101B, PZEM-004T, dimmer AC | 3 | El simulador no tiene corriente alterna |
| Chip MAX7219 suelto | 1 | Maneja la multiplexación de LEDs externos: no se puede reproducir en el cálculo de CD. **Alternativa:** los módulos MAX7219 (sí soportados) |
| TLC5940 | 1 | Depende de un reloj por hardware (GSCLK). **Alternativa:** 74HC595 o PCA9685 |

---

## (b) Pasivos y de apoyo · 146

No se controlan desde el código; siguen funcionando en el circuito como hasta ahora.

| Grupo | Cant. | Piezas |
|---|---:|---|
| Protoboards | 3 | 830, 400 y 170 puntos |
| Resistencias fijas | 12 | 1/4, 1/8, 1/2, 1 y 2 W, 5 bandas, 6 bandas, cemento 5 W, SMD 0402, 0603, 0805 y 1206 |
| Protección | 3 | Varistor, fusible reseteable, fusible de vidrio |
| Capacitores | 10 | Cerámicos 104 y 22 pF, multicapa, película, electrolíticos 10, 100 y 1000 µF, tantalio, SMD, supercapacitor |
| Inductores y osciladores pasivos | 6 | Inductor axial, bobina toroidal, ferrita, cristales 16 MHz y 32.768 kHz, resonador |
| Diodos | 6 | 1N4007, 1N4148, Schottky, Zener 5.1 V, TVS, puente rectificador |
| Transistores y tiristores | 19 | 2N2222, BC547, 2N3904, 2N2907, BC557, 2N7000, JFET 2N5457, SCR C106, TIP120, TIP122, TIP31, TIP41, IRF520, IRFZ44N, IRLZ44N, IRF9540, TRIAC BT136, IGBT, DIAC |
| Optoacopladores | 3 | PC817, 4N35, MOC3021 |
| Circuitos analógicos | 10 | NE555, NE556, LM358, LM324, LM741, LM393, LM311, TL072, NE5532, LM386 |
| Reguladores y convertidores | 12 | 7805, 7812, 7905, LM317, 78L05, AMS1117 3.3 V y 5 V, LM2596, MP1584, MT3608, XL6009, convertidor de nivel lógico |
| Baterías y fuentes | 22 | Pilas, portapilas, LiPo, Li-ion, plomo-ácido, power bank, panel solar, USB, adaptadores, fuente de laboratorio |
| Carga | 9 | TP4056 (2), BMS 1S a 4S, indicador de batería, controlador solar, entrada USB-C |
| Audio de apoyo | 2 | PAM8403, módulo LM386 |
| Control manual | 1 | Controlador PWM para motor DC (perilla) |
| Conectores y cables | 15 | Headers, JST, Molex, borneras, jacks DC y de audio, USB A/B/C/micro, bananas, caimanes, DB9 |
| Mecánica de robótica | 9 | Chasis 2WD, 4WD y oruga, ruedas, rueda loca, soporte del ultrasónico, garra, brazos de 4 y 6 ejes |
| Instrumentos | 1 | Multímetro |
| Convertidores USB-serie | 3 | CH340, FT232RL, CP2102 (conectan una computadora; en el simulador la placa ya trae su monitor serie) |

Nota: los optoacopladores, el NE555 y los amplificadores operacionales hoy solo consumen corriente (no tienen modelo
de funcionamiento). No los toco en esta etapa porque no dependen del código; quedan anotados en `TODO.md`.

---

## Pantallas: resumen

| Pantalla | Soporte | Fase |
|---|---|---|
| 7 segmentos de 1 dígito | Directo por pines; con 74HC595 + `shiftOut`; con CD4511 | 1 y 2 |
| Barra de 10 LEDs | Directo por pines | 1 |
| TM1637 de 4 dígitos | `TM1637Display` | 3 |
| MAX7219: matriz 8×8, 8 dígitos y 32×8 | `LedControl` y SPI a mano | 3 |
| LCD 16×2 / 20×4 I2C y 16×2 paralelo | `LiquidCrystal_I2C` y `LiquidCrystal`, con `createChar` (los caracteres propios se dibujan punto por punto) | 3 |
| NeoPixel (tira y anillo) | `Adafruit_NeoPixel` | 3 |
| OLED SSD1306 / SH1106 | `Adafruit_SSD1306` / `Adafruit_SH110X` + `Adafruit_GFX` | 3, al final, si es estable |
| **Otras que tiene el simulador:** LCD gráfico 12864 (ST7920) | Subconjunto de `U8g2` con el motor de la OLED | Opcional |
| **Otras:** TFT ILI9341, ST7735, ST7789 | `Adafruit_GFX` a color con el motor de la OLED | Opcional |
| **Otras:** Nextion, papel electrónico, HUB75 | No (motivos arriba) | — |

---

## Riesgos, límites y propuestas (necesito tu OK)

1. **Cambios necesarios en el catálogo y las familias** (agregados, sin tocar `programas.js` ni los programas
   predeterminados): valor de humedad en DHT; deslizadores de valores y dirección I2C editable en los sensores I2C/SPI;
   estado propio por pantalla (hoy dos LCD en la misma placa mostrarían lo mismo); dibujo dinámico de TM1637, MAX7219,
   NeoPixel y OLED; giro del motor paso a paso; salidas OUT1–OUT4 en el módulo ULN2003 y modelo eléctrico de los chips
   ULN2003/2803; lógica de los chips 74HC/CD40; teclas del teclado y giro del encoder durante la simulación; sonido de
   la bocina; modelo de luz del fotodiodo y fototransistor; valor por canal en los seguidores de línea; modelo del
   módulo MOSFET. El programa `lcd-hola` y los demás siguen funcionando igual.
2. **Leer justo después de escribir.** El simulador resuelve el circuito 20 veces por segundo. Si el código escribe un
   pin y lo lee enseguida (barrido de un teclado a mano, multiplexor 74HC4051), leería el valor viejo. **Solución:**
   recalcular el circuito en ese momento, con un límite por ciclo para no trabar el equipo.
3. **Señales muy rápidas.** PWM por software o parpadeos de milisegundos se ven como un brillo promedio (correcto a la
   vista). La multiplexación de displays por persistencia de la vista **no** se reproduce fielmente (verías todos los
   dígitos encimados). Por eso los displays de varios dígitos se soportan con su controlador (TM1637, MAX7219).
4. **Sin física.** No hay inercia, temperatura que suba ni capacitores que se carguen. Un PID se puede probar con la
   "planta" simulada dentro del propio código y viendo la salida en PWM y en el monitor serie; no hay un motor real
   que responda con retraso.
5. **Protocolos hechos a mano.** I2C, 1-Wire o el protocolo del DHT hechos bit a bit con `digitalWrite` no
   funcionarán; se usan con su librería o con `Wire`/`SPI` (para los dispositivos emulados).
6. **Funciones de cada placa:** quedan fuera como pediste (WiFi, Bluetooth, registros, ensamblador). **Ojo con el
   ESP32:** casi todos los tutoriales usan `ledcSetup`/`ledcAttach`/`ledcWrite` para PWM. Propongo aceptarlas como
   única excepción (son sencillas). Si no, el alumno usa `analogWrite`, que también funciona en ESP32.
7. **Tiempo aproximado.** `millis`, `micros`, `delay` y `delayMicroseconds` funcionan, pero el código no corre a la
   velocidad exacta de la placa y las interrupciones se atienden con una resolución de milisegundos (los sensores de
   pulsos rápidos, como el de flujo, cuentan sus pulsos de forma exacta aunque lleguen agrupados).
8. **Como en la placa real:** en Arduino AVR `sprintf` no imprime decimales (`%f` sale `?`); el simulador lo imita y
   sugiere `dtostrf`. El `int` de 16 bits se desborda en 32767.
9. **Un solo archivo.** El editor acepta un sketch (`.ino`); no pestañas ni archivos `.h` propios.
10. **Fase 4 (clases y punteros):** clases con atributos, métodos, constructores y `this`; punteros simples (`&`, `*`,
    `->`, recorrer arreglos) y parámetros por referencia (`int &x`). **Sin** herencia virtual, plantillas, `new`/`delete`
    ni punteros a funciones. Es la fase con más riesgo: si algo no queda estable, lo digo antes de seguir.
11. **Texto `const char*`** (p. ej. `const char* nombres[] = {"Ana", "Luis"};`) sí funciona desde la Fase 1, aunque
    los punteros en general sean de la Fase 4.
12. **Rendimiento.** El equipo del autor es modesto: las pantallas gráficas se redibujan a ~10 cuadros por segundo y
    cada placa tiene un límite de instrucciones por ciclo (un ciclo infinito no congela el navegador).

## Pruebas por fase

- **Fase 1:** los 11 sketches existentes · semáforo con `delay` y con `millis` · botón con antirrebote ·
  potenciómetro a PWM · motor con puente H (L298N) · máquina de estados con `enum` y `switch` · PID sencillo ·
  contador en 7 segmentos directo · monitor serie con lectura (`parseInt`, `readString`).
- **Fase 2:** sensor ultrasónico · contador en 7 segmentos con 74HC595 · interrupción con botón · EEPROM · `struct`.
- **Fase 3:** mensaje en LCD (I2C y paralelo, con `createChar`) · TM1637 · MAX7219 · NeoPixel · DHT · Servo · Stepper ·
  Keypad · los sensores I2C · OLED.
- **Fase 4:** clase sencilla (p. ej. un `Led` con métodos) y punteros.
