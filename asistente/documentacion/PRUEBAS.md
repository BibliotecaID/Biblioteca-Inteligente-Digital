# Pruebas del asistente · 28-nov-2026

Se corren abriendo `asistente/pruebas/pruebas.html` (casos en `asistente/pruebas/casos.js`). Fuente: **banco** = banco
de preguntas base; **conocimiento** = base general; **sistema** = saludo, ayuda, seguimiento sin tema;
**ninguna** = "no tengo esa información" (se registra como sin respuesta).

## Resumen

- **Casos: 53 de 53 pasan** (segunda corrida). En la primera corrida pasaron 48: ver "Fallas encontradas y corregidas".
- **Rotación de las 3 preguntas: pasa.** 25 aperturas seguidas, 11 preguntas visibles: nunca repite una pregunta
  en la misma apertura ni las de la apertura anterior, y solo usa las de `visible_en_ventanilla: true`.
- **Validación de datos:** 0 errores, 1 aviso (la ubicación "objetivo" no tiene descripción porque la sección
  Objetivo está vacía en `data/contenido.js`).
- **Referencias fuera de la carpeta:** ninguna. Lo único externo es Google Fonts (ya estaba permitido). Los `../`
  de `asistente/pruebas/pruebas.html` apuntan a `data/` dentro de la misma carpeta.

## Tabla de casos

| # | Grupo | Pregunta | Respuesta (recortada) | Fuente | Tipo · id | Confianza | Resultado |
|---|---|---|---|---|---|---|---|
| 1 | Seguimiento | dame un ejemplo (sin tema previo) | ¿Sobre qué tema? Primero hazme una pregunta y luego te doy más detalles. | sistema | sin-tema | 1 | PASA |
| 2 | Matemáticas | ¿Qué es una derivada? | La derivada mide cómo cambia una función cuando cambia su variable… | banco | pb-que-es-derivada | 1 | PASA |
| 3 | Matemáticas | explícame los límites | El límite indica el valor al que se aproxima f(x)… | banco | pb-que-es-limite | 1 | PASA |
| 4 | Matemáticas | qué es un coeficiente | En f(x) = 6x⁵ − 4x³ + 2x − 9: la variable es… el coeficiente es el número que multiplica… | conocimiento | mat-partes-polinomio | 0.7 | PASA |
| 5 | Matemáticas | regla de la potencia | Constante: d/dx(c) = 0… Potencia: d/dx(xⁿ) = n·xⁿ⁻¹… | conocimiento | mat-reglas-derivacion | 0.79 | PASA |
| 6 | Matemáticas | cómo encuentro el máximo de una función | Los máximos y mínimos son puntos donde una función alcanza… | conocimiento | mat-maximos-minimos | 0.77 | PASA |
| 7 | Matemáticas | qué es una indeterminación | Si al sustituir aparece 0/0, no significa que el límite sea cero… | conocimiento | mat-indeterminacion | 0.8 | PASA |
| 8 | Matemáticas | qué es el seno de un ángulo | Las razones trigonométricas relacionan un ángulo agudo… | conocimiento | mat-razones-trigonometricas | 1 | PASA |
| 9 | Matemáticas | hay escape room de geometría | Pon a prueba lo que sabes de geometría analítica… | conocimiento | mat-escape-geometria | 0.82 | PASA |
| 10 | Aeronáutica | ¿Qué es el módulo de Young? | En la zona elástica… E = σ / ε, la pendiente… | banco | pb-modulo-young | 1 | PASA |
| 11 | Aeronáutica | fórmula del esfuerzo | Esfuerzo: σ = P / A₀ (en Pa = N/m²)… | banco | pb-esfuerzo-deformacion | 1 | PASA |
| 12 | Aeronáutica | qué es la estricción | La curva esfuerzo-deformación muestra cuatro zonas… | conocimiento | aero-curva | 0.7 | PASA |
| 13 | Aeronáutica | cuántos pascales es un megapascal | 1 mm² = 10⁻⁶ m²; … 1 MPa = 10⁶ Pa… → te recomiendo visitar el Hangar | conocimiento | aero-conversiones | 0.66 | PASA |
| 14 | Simulador | ¿Qué puedo hacer en el simulador de electrónica? | Laboratorio de electrónica en el navegador… | banco | pb-que-es-simulador | 1 | PASA |
| 15 | Simulador | ley de ohm | La ley de Ohm une las tres medidas básicas… V = I × R… | banco | pb-ley-ohm | 1 | PASA |
| 16 | Simulador | qué es PWM | Un potenciómetro es una resistencia con un cursor… (PWM) | conocimiento | sim-potenciometro | 0.77 | PASA |
| 17 | Simulador | cómo conecto un cable en el simulador | Agregar pieza… Tender un cable: clic en un pin u orificio… | conocimiento | sim-como-usar | 0.83 | PASA |
| 18 | Ubicación | ¿Dónde está el hangar? | Taller de aeronáutica, a la derecha de la escena final… Materias: Electrónica, Materiales Aeronáuticos. [Guía: hangar] | banco | pb-donde-hangar | 1 | PASA |
| 19 | Ubicación | donde esta el taller de aviones | (igual que 18) | banco | pb-donde-hangar | 1 | PASA |
| 20 | Ubicación | qué hay en el edificio 2 | Edificio central… Materias: Geometría Analítica, Cálculo Diferencial. [Guía: edificio-2] | conocimiento | ubic-edificio-2 | 1 | PASA |
| 21 | Ubicación | en qué edificio está cálculo integral | …Cálculo Integral (5.º semestre) está en el Edificio 3. | banco | pb-donde-matematicas | 0.78 | PASA |
| 22 | Ubicación | dónde practico derivadas | «Derivadas» se practica en Cálculo Diferencial: te recomiendo visitar el Edificio 2. | banco | seguimiento-ubicacion · pb-que-es-derivada | 1 | PASA |
| 23 | Sección | cuál es la justificación del proyecto | Las matemáticas continúan representando… | conocimiento | pag-justificacion | 1 | PASA |
| 24 | Sección | con quién se vincula el proyecto | Interna: Biblioteca Escolar, Academia de Matemáticas… | conocimiento | pag-vinculacion | 0.76 | PASA |
| 25 | Sección | qué es el reto | Diseñar e implementar una Biblioteca Inteligente Digital… | banco | pb-de-que-trata | 0.83 | PASA |
| 26 | Sección | cuál es el objetivo del proyecto | No tengo información sobre eso, y prefiero no inventar una respuesta… | ninguna | sin-respuesta | 0 | PASA |
| 27 | Ortografía | dnd esta el ancar | (igual que 18) | banco | pb-donde-hangar | 1 | PASA |
| 28 | Ortografía | que es una derivda | La derivada mide cómo cambia… | banco | pb-que-es-derivada | 0.85 | PASA |
| 29 | Ortografía | teorema de pitagoraz | Se usa únicamente en triángulos rectángulos… | banco | pb-pitagoras | 1 | PASA |
| 30 | Ortografía | q es un logaritmso | Un logaritmo responde a esta pregunta… | banco | pb-que-es-logaritmo | 1 | PASA |
| 31 | Ortografía | simulasion de circuitos | Laboratorio de electrónica en el navegador… | banco | pb-que-es-simulador | 1 | PASA |
| 32 | Ortografía | modulo de yung | En la zona elástica… módulo de Young… | banco | pb-modulo-young | 0.9 | PASA |
| 33 | Vaga | ayuda | Aquí puedes recorrer el plantel… Puedo ayudarte con: … | sistema | vaga | 1 | PASA |
| 34 | Vaga | ¿qué hay aquí? | (igual que 33) | sistema | vaga | 1 | PASA |
| 35 | Saludo | hola | ¡Hola! ¿En qué te ayudo?… | sistema | saludo | 1 | PASA |
| 36 | Saludo | hola, ¿qué es un logaritmo? | ¡Hola! Un logaritmo responde a esta pregunta… | banco | pb-que-es-logaritmo | 1 | PASA |
| 37 | Agradecimiento | muchas gracias | ¡Con gusto! Si tienes otra duda, aquí sigo. | sistema | agradecimiento | 1 | PASA |
| 38 | Despedida | adiós | ¡Hasta luego! Vuelve cuando quieras. | sistema | despedida | 1 | PASA |
| 39 | Dos temas | qué es una derivada y qué es un límite | Respondo tus dos preguntas: Derivadas: … Límites: … | banco | dos-temas · pb-que-es-derivada + pb-que-es-limite | 1 | PASA |
| 40 | Dos temas | explícame el teorema de Pitágoras y la ley de Ohm | Respondo tus dos preguntas: Teorema de Pitágoras: … Ley de Ohm: … | banco | dos-temas · pb-pitagoras + pb-ley-ohm | 1 | PASA |
| 41 | Dos temas | máximos y mínimos (no son dos temas) | Los máximos y mínimos son puntos… | conocimiento | mat-maximos-minimos | 1 | PASA |
| 42 | Fuera de tema | quién ganó el mundial de futbol | No tengo información sobre eso… Puedo ayudarte con: … | ninguna | sin-respuesta | 0 | PASA |
| 43 | Fuera de tema | cuál es la capital de Francia | (igual que 42) | ninguna | sin-respuesta | 0 | PASA |
| 44 | Fuera de tema | recomiéndame una película | (igual que 42) | ninguna | sin-respuesta | 0 | PASA |
| 45 | Seguimiento | ¿Qué es una derivada? | La derivada mide cómo cambia… | banco | pb-que-es-derivada | 1 | PASA |
| 46 | Seguimiento | explícamelo más fácil | En pocas palabras, «Derivadas»: Identifica cada término, multiplica el coeficiente por el exponente… | banco | seguimiento-facil | — | PASA |
| 47 | Seguimiento | dame un ejemplo | Ejemplo de «Derivadas»: f(x) = 5x³ − 4x² + 7x − 9… f'(x) = 15x² − 8x + 7 | banco | seguimiento-ejemplo | — | PASA |
| 48 | Seguimiento | ¿y dónde practico eso? | «Derivadas» se practica en Cálculo Diferencial: te recomiendo visitar el Edificio 2. | banco | seguimiento-ubicacion | — | PASA |
| 49 | Seguimiento | qué más puedo ver | Ya viste los temas relacionados que tengo… | banco | seguimiento-relacionado | — | PASA |
| 50 | Seguimiento | dame un ejemplo de logaritmos | Ejemplo de «Logaritmos»: Calcular log₂(8)… = 3 | banco | seguimiento-ejemplo · pb-que-es-logaritmo | 1 | PASA |
| 51 | Seguimiento | ¿Qué es un ensayo de tensión? | Un avión debe ser ligero, pero también rígido y resistente… | banco | pb-ensayo-tension | 1 | PASA |
| 52 | Seguimiento | pon un ejemplo | No tengo un ejemplo guardado para «Ensayo de tensión». → te recomiendo visitar el Hangar | banco | seguimiento-ejemplo | — | PASA |
| 53 | Seguimiento | no entendí | En pocas palabras, «Ensayo de tensión»: Se jala una pieza de prueba (probeta)… | banco | seguimiento-facil | — | PASA |

## Fallas encontradas y corregidas (primera corrida: 48 de 53)

| # | Pregunta | Qué pasó | Corrección |
|---|---|---|---|
| 13 | cuántos pascales es un megapascal | Sin respuesta: "cuántos" contaba como palabra con significado y bajaba la confianza. | "cuantos", "encuentro", "sacar"… pasaron a palabras vacías (`lexico.js`). |
| 24 | con quién se vincula el proyecto | Contestó el Reto (el banco coincidía solo por "proyecto"). | `COBERTURA_MIN` y `MARGEN_CONOCIMIENTO` en `configuracion.js`. |
| 26 | cuál es el objetivo del proyecto | Contestó el Reto. La sección Objetivo está vacía: debía decir que no tiene la información. | Misma corrección (`COBERTURA_MIN`). |
| 29 | teorema de pitagoraz | Contestó la base general en vez del banco (misma información). | Se agregó "teorema" a las palabras clave de `pb-pitagoras`. |
| 49 | qué más puedo ver | Se tomó como pregunta vaga antes de revisar si era un seguimiento. | En `responder.js` los seguimientos se revisan antes que las preguntas vagas. |

## Preguntas nuevas (no usadas para ajustar)

Para no "aprender de memoria" los casos, después se probaron 12 preguntas que no estaban en la lista:

| Pregunta | Resultado | ¿Bien? |
|---|---|---|
| como saco la hipotenusa de un triangulo | Teorema de Pitágoras (conocimiento) | Sí |
| que es una funcion cuadratica | Grado de una función (habla de cuadrática) | Aceptable |
| para que sirve un potenciometro | Potenciómetro, entrada analógica y PWM | Sí |
| donde esta el edificio 3 | Edificio 3 con sus materias + guía | Sí |
| que es la fluencia | Curva esfuerzo-deformación | Sí |
| **cual es la derivada de x al cuadrado** | **Sin respuesta** (el dato f(x) = x² → 2x sí está en la guía, pero no se reconoce así) | **FALLA** |
| que materias hay en el hangar | Hangar con sus materias | Sí |
| limites laterales | Límites por izquierda y derecha | Sí |
| **qué es un led** | **Lista de lecciones del simulador** (menciona el LED, pero no lo explica) | **Débil** |
| tengo hambre | Sin respuesta | Sí |
| quien hizo la pagina | Sin respuesta (la sección existe pero está vacía) | Sí |
| dónde está el simulador | Primero describía el simulador; **corregido**: ahora dice dónde está y ofrece guiar | Sí (tras corregir) |

## Pruebas en la página real (navegador integrado, servidor local temporal)

- La ventanilla abre y cierra con el avión; al abrir carga los datos, enfoca la caja de texto y muestra 3 preguntas
  distintas en cada apertura.
- Tocar una pregunta la envía; escribir "dnd esta el ancar" responde con el Hangar y "¿Quieres que te guíe hasta ahí?".
- **Sí** cierra la ventanilla, baja a la escena final y resalta y enfoca el punto del Hangar. **No** deja seguir preguntando.
- `guiarA` desde la intro, desde un edificio abierto (lo cierra y va al otro) y hacia una sección (Vinculación);
  "objetivo" (vacía) lleva a Información; un id que no existe devuelve `false`.
- Con un edificio abierto, el avión y la ventanilla se recorren a la izquierda del panel (no lo tapan). Esc cierra
  solo la ventanilla (el edificio sigue abierto).
- **Corregido durante la prueba:** en la escena final el avión tapaba la tarjeta "Hangar" de la fila de edificios;
  ahora se sube sobre esa fila. En celular (375 px) la ventanilla quedaba debajo del encabezado; ahora empieza
  bajo él. La caja de texto usa 17 px (el celular no hace zoom).
- Registro: las preguntas se cuentan, las fuera de tema quedan en "sin respuesta"; `exportarPreguntas()` existe.
- Sin errores en la consola (solo los 404 de los videos, que el servidor de prueba no envía a propósito).
- No probado: la descarga real del archivo de `exportarPreguntas()` y un lector de pantalla real.

## 29-nov-2026 · Ajustes de la ventanilla
- Avión en la esquina inferior derecha en todo momento (inicio del recorrido, a la mitad, escena final, sección de
  Información y edificio abierto): siempre a la misma distancia del borde. La fila de edificios y el panel ya no
  quedan debajo de él.
- Al tocar una pregunta sugerida, las 3 desaparecen y el foco pasa a la caja de texto.
- Ventanilla de 512 × 578 px en una ventana de 1024 × 768 (antes 384 px de ancho).
- No probado en esta vuelta: vista de celular.

## 29-nov-2026 · Contexto de la conversación (dominios, palabras ambiguas, oferta de guía)

**Resultado: 86 de 86 casos pasan** (los 53 anteriores siguen pasando + 33 nuevos). Rotación: pasa. Validación:
0 errores, 1 aviso (el mismo de siempre: ubicación "objetivo" sin descripción). La tabla de la página de pruebas
tiene ahora la columna "Dominio después" (lo que queda en la memoria tras cada respuesta).

### Las 7 pruebas obligatorias

| # | Pregunta | Respuesta (recortada) | Contexto después | Resultado |
|---|---|---|---|---|
| 54 | ¿Dónde está el simulador de electrónica? (sesión nueva) | «Laboratorio de electrónica virtual» se practica en Electrónica: te recomiendo visitar el Hangar… + ¿Quieres que te guíe? + **aviso único de la guía** | electrónica | PASA |
| 55 | ¿Cómo se usa el simulador? | Agregar pieza: arrastrarla… **sin** "¿Quieres que te guíe?" y sin repetir el aviso | electrónica | PASA |
| 56 | ¿Qué es una resistencia? | Una resistencia se opone al paso de la corriente… ohms (Ω)… (sin preguntar) | electrónica | PASA |
| 57 | ¿Qué es una resistencia? (sesión nueva) | ¿Te refieres a resistencia en electrónica o en materiales aeronáuticos? [Electrónica] [Materiales aeronáuticos] | — | PASA |
| 58 | Electrónica (botón) | Entendido: en electrónica. Una resistencia se opone al paso de la corriente… | electrónica (fijado) | PASA |
| 59–60 | ¿Qué es un capacitor? / ¿Cómo funciona un transistor? | No tengo esa información sobre «capacitor» («transistor») en electrónica. Más adelante se conectará una IA… Sugiere: Ley de Ohm / Potenciómetro… / Laboratorio de electrónica virtual | electrónica (fijado) | PASA |
| 61 | ¿Qué es una derivada? | La derivada mide cómo cambia una función… (cambio claro de tema) | matemáticas | PASA |

### Casos extra

| # | Pregunta | Qué hizo | Resultado |
|---|---|---|---|
| 62 | ¿y qué es la pendiente? (tras matemáticas) | Derivadas (pendiente de la recta tangente), sin preguntar | PASA |
| 63 | no, me refería a materiales aeronáuticos | Entendido: en materiales aeronáuticos. Módulo de Young (la pendiente de esa recta); dominio fijado | PASA |
| 64–65 | ¿Qué es una pendiente? → "la de matemáticas" | Pregunta de aclaración → Derivadas, matemáticas fijado | PASA |
| 66–69 | resistencia → "me refiero a la de los materiales" → ¿Qué es un capacitor? → "no, de electrónica" | Ensayo de tensión → "no tengo… en materiales aeronáuticos" (sugiere solo temas de ese dominio) → "no tengo… «capacitor» en electrónica" | PASA |
| 70 | ¿Qué es la resistencia eléctrica? (sesión nueva) | La propia pregunta nombra el dominio: responde sin preguntar | PASA |
| 71 | regla de la potencia (sesión nueva) | "regla de la potencia" es señal de matemáticas: responde sin preguntar | PASA |
| 72–73 | ¿Dónde está el laboratorio? → "Laboratorio Verde" | Pregunta propia del diccionario (simulador o escape room) → escape room, Edificio 2 | PASA |
| 74 | ¿Dónde está el hangar? (con matemáticas fijado) | Cambio claro de tema: responde el Hangar | PASA |
| 75–77 | simulador → ¿y cómo se usa? → explícame más | Cómo se usa el simulador → "Más sobre «Cómo se usa el simulador»: …" | PASA |
| 78–84 | ¿Dónde está el hangar? → no → ensayo de tensión → ¿Cómo llego al hangar? → sí → derivada → límite | Ofrece guía + aviso → "Muy bien…" → **no** vuelve a ofrecer el Hangar → sí lo ofrece porque preguntó cómo llegar → "Te llevo al Hangar." → ofrece el Edificio 2 (lugar nuevo) → ya no lo repite | PASA |
| 85–86 | hola → gracias | El aviso sale a más tardar en el 2.º mensaje | PASA |

### Conversaciones nuevas (no usadas para ajustar)

| Conversación | Resultado | ¿Bien? |
|---|---|---|
| ley de Ohm → ¿y qué es una resistencia? → dame un ejemplo → ¿qué es la potencia? | Resistencia eléctrica → su ejemplo (bandas de color, 220 Ω) → la potencia de la resistencia | Sí |
| (electrónica activo) ¿qué es la tensión? | **Esfuerzo y deformación** (materiales): en `lexico.js` "tensión" es sinónimo de esfuerzo y la base no tiene "tensión = voltaje" | **Débil** (ver TODO) |
| "resistensia" (con error) | Pregunta de aclaración | Sí |
| resistencia → "electronica" → logaritmo → ¿y la ley de ohm? | Electrónica fijado → cambia a matemáticas → vuelve a electrónica | Sí |
| resistencia → "circuitos" | Se entiende como electrónica (vocabulario del dominio) | Sí |
| "no, de electrónica" tras una pregunta sin respuesta | **Corregido**: antes corregía la penúltima pregunta (la que sí tuvo respuesta); ahora la última que se buscó | Sí (tras corregir) |
| ¿Cómo funciona un transistor? | **Corregido**: decía «funciona un transistor»; ahora «transistor» (`omitirEnTema`) | Sí (tras corregir) |
| "sí" a la guía | **Corregido** (venía de antes, también en el botón): "Te llevo a el Hangar" → "Te llevo al Hangar" | Sí (tras corregir) |

### En la página real (servidor local temporal)
- La ventanilla pinta los botones de aclaración, los desactiva al tocar uno y contesta solo en ese dominio.
- El aviso único sale como nota pequeña debajo de la primera respuesta; la segunda pregunta sobre el simulador ya
  no trae Sí/No.
- No probado: doble clic (`file://`) y lector de pantalla.
