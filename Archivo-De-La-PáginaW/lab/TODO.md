# Pendientes · Laboratorio de Electrónica Virtual

## Verificar (autor)
- [ ] Pinouts de cada placa en `catalogo/piezas/placas.js` contra su hoja de datos.
- [ ] Pines y voltajes de los módulos más usados en clase (`catalogo/piezas/modulos.js`).
- [ ] Probar en tableta y celular reales (pellizco, arrastre, hojas inferiores).

## Catálogo
- [ ] Placas faltantes: Arduino Mini, Pro Mini, Micro, Due, Zero, MKR (1000, WiFi 1010, Zero), Portenta,
      ESP32-S3, ESP32-C3, STM32 Blue Pill, Teensy 4.0/4.1, micro:bit (y ESP32-CAM como placa programable).
- [ ] Perfboard y protoboards de tamaños especiales.
- [ ] Display de 7 segmentos de 2 y 4 dígitos sin controlador, matriz 8×8 sin controlador.
- [ ] Transformador, llave, interruptor rotativo, cables trenzados, control remoto IR.
- [ ] Más fichas "¿cómo funciona?" (hoy: componentes básicos y placas; el resto dice "Próximamente").

## Simulación
- [ ] Transitorios: capacitores que se cargan (RC), 555 oscilando.
- [x] Simulación de módulos: HC-SR04 (pulseIn), DHT, I2C, NeoPixel, matriz, 7 segmentos con controlador (Fase 3).
- [x] Motores paso a paso (28BYJ-48 con ULN2003, NEMA con A4988/DRV8825/TMC2209/TB6600) y brushless con ESC.
- [ ] TP4056 y BMS (carga de baterías).
- [x] Intérprete de Arduino para el código propio · Fase 1 (lenguaje, pines, tiempo, String, Serial con entrada).
- [x] Fase 2: `struct`, `attachInterrupt`/`detachInterrupt`, `pulseIn`, `shiftOut`/`shiftIn`, EEPROM; lógica de
      74HC595/165, CD4017/4060/4511, 74HC74/138/4051 y compuertas 74HC; HC-SR04, sensor de flujo, bocina con `tone`.
- [ ] Encoder óptico (LM393) como fuente de pulsos con velocidad ajustable (hoy solo da su salida digital).
- [ ] Oscilador RC propio del CD4060 y NE555 en modo astable (necesitan transitorios).
- [x] Fase 3: librerías, pantallas, sensores, motores, teclado, encoder y OLED (ver `DECISIONES.md`).
- [x] Fase 4: clases básicas, referencias (`int &x`) y punteros simples.
- [x] Revisión con /web-design-guidelines del editor y del monitor serie (22-nov-2026).
- [ ] De la lista de la Fase 3 faltan 2: OLED 0.96" por SPI (constructor con pines) y MCP23017 (registros IODIR/GPIO/
      OLAT/GPPU por Wire y `Adafruit_MCP23X17`, con salidas en sus pines GPA/GPB como el PCF8574).
- [ ] Opcionales de la Fase 3 que no se hicieron: LCD gráfica ST7920 (U8g2), TFT a color (ILI9341, ST7735, ST7789),
      sensores I2C menos comunes (CCS811, SGP30, BME680 con gas, TSL2561, VEML6070, TCS34725, APDS9960, PAJ7620, BNO055,
      MPU9250 con librería, LSM9DS1, AMG8833), TCS3200, HX710, PCA9685 (16 servos), shield L293D (AFMotor), RFID RC522,
      GPS (TinyGPSPlus), IR (IRremote), OLED por SPI y `MPU6050` de jrowberg (`getMotion6` con punteros a int).
- [ ] Clases: herencia, `virtual`, miembros `static`, sobrecarga de operadores, objetos con constructor dentro de otra
      clase, objetos de librería como campo de una clase.
- [ ] Punteros: punteros a punteros, a funciones y a objetos de librería; `uint8_t*` como puntero (hoy es texto de C).
- [ ] `Wire` como esclava (`onReceive`/`onRequest`) y comunicación entre dos placas.
- [ ] Encoder óptico (LM393) como fuente de pulsos ajustable; KY-040 girado con arrastre (hoy, un clic por paso).
- [ ] Batería que se descarga con el tiempo.

## Instrumentos
- [ ] Osciloscopio de 2 canales, analizador lógico, generador de funciones, trazador serie (gráfica),
      medidor de potencia, termómetro.

## Lecciones (11 en adelante)
- [ ] 11 Motor con transistor · 12 Motor con puente H · 13 Pantalla LCD · 14 Sensor ultrasónico · 15 Relevador ·
      16 Comunicación serie · Proyectos: semáforo, alarma, robot seguidor de línea, robot evasor, estación meteorológica.

## Código propio (ideas para después)
- [ ] Abrir y guardar archivos `.ino` desde el editor.
- [ ] MicroPython para Raspberry Pi Pico y ESP32.
- [ ] Más de un puerto serie (`Serial1`… en Mega, `SoftwareSerial`).
- [ ] Volver programables el ATmega328P y el ATtiny85 sueltos y el ESP32-CAM (ver `CLASIFICACION.md`).
- [ ] Modelo de funcionamiento para optoacopladores, NE555 y amplificadores operacionales (hoy solo consumen).

## Interfaz
- [ ] Selección por rectángulo, alinear piezas, etiquetas de texto en el lienzo.
- [ ] Mover a tokens los colores fijos que quedan en `lab.css`.
- [ ] Segundo idioma (inglés).

## Integración
- [x] Integrado a la Biblioteca el 23-nov-2026 (materia "Electrónica" del Hangar, estado `SUBJECT_MODULE`; detalle en
      `../DECISIONES.md`).
- [ ] Probarlo con doble clic (`file://`) en el equipo del autor: solo se probó con servidor temporal.
