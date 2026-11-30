# Asistente de la Biblioteca (ventanilla del avión)

Ventanilla flotante en la esquina inferior derecha de `index.html` que contesta preguntas con un **buscador local**
(JavaScript puro, sin librerías, sin servidor, sin internet). Funciona con doble clic en `index.html`.

Principio: la programación resuelve lo simple, la biblioteca lo académico y la IA (todavía no conectada) solo
razonará cuando lo anterior no alcance. Todo el contenido vive en archivos de datos; el código no tiene
preguntas, respuestas ni palabras clave escritas.

## Qué contiene cada carpeta

| Carpeta / archivo | Qué es |
|---|---|
| `configuracion.js` | Ajustes: umbrales de confianza, cuántas preguntas muestra la ventanilla, modo de `guiarA`, IA (apagada) y la lista de archivos que se cargan al abrir la ventanilla. |
| `cargador.js` | Carga diferida: los datos y el buscador se piden solo la primera vez que se abre la ventanilla. Define `exportarPreguntas()`. |
| `datos/` | **Todo el contenido.** `textos.js` (textos de la interfaz y plantillas de respuesta), `lexico.js` (palabras vacías, abreviaturas, sinónimos y jerga, saludos, seguimientos, "sí/no" a la guía), `ubicaciones.js` (mapa de puntos y secciones), `conocimiento.js` (base de conocimiento general), `preguntas_base.js` (banco de preguntas), `dominios.js` (dominios, palabras ambiguas y frases de corrección). |
| `buscador/` | `texto.js` (normalizar, errores de ortografía, sinónimos), `validar.js` (revisión automática de los datos), `buscador.js` (índice y puntaje, con filtro o prioridad por dominio), `dominios.js` (detecta el dominio de una pregunta, palabras ambiguas y correcciones). |
| `memoria/` | `conversacion.js` (estado de la conversación en sessionStorage: dominio activo o fijado, últimas 5 preguntas, aviso de guía, lugares ofrecidos y rechazados), `registro.js` (preguntas frecuentes y sin respuesta en localStorage), `rotacion.js` (las 3 preguntas que rotan). |
| `respuesta/` | `responder.js` (la función única `responder(pregunta, contexto)`), `ia.js` (punto de conexión para IA por adaptadores, apagado). |
| `guia/` | `guiar.js`: `guiarA(ubicacion_id)`, reemplazable por la animación de SCAAAM. |
| `ventanilla/` | `ventanilla.js` y `ventanilla.css`: la interfaz. |
| `pruebas/` | `pruebas.html` (abrir con doble clic): corre los casos de `casos.js`, la validación y la rotación, y muestra la tabla. |
| `documentacion/` | `PRUEBAS.md`: última tabla de resultados. |

**¿Por qué `.js` y no `.json`?** Al abrir la página con doble clic (`file://`) el navegador no deja leer archivos
`.json`. Por eso cada archivo de datos es JSON estricto (comillas dobles, sin comas al final) dentro de una línea
`window.BID_DATA.asistente.… = …`. Se edita igual que un JSON.

## Cómo agregar una pregunta base

Abrir `datos/preguntas_base.js` y agregar una entrada (con coma entre entradas):

```js
{
  "id": "pb-que-es-integral",                 // único
  "pregunta_visible": "¿Qué es una integral?",
  "variantes": ["para qué sirve integrar"],
  "palabras_clave": ["integral", "integrar"],
  "sinonimos": ["antiderivada"],
  "respuesta": "…texto…",                       // o bien "respuesta_id": "id-de-conocimiento"
  "ubicacion_id": "edificio-3",                 // de datos/ubicaciones.js (null si no aplica)
  "tema": "Cálculo Integral",
  "visible_en_ventanilla": true
}
```

No hay que tocar código. Al abrir la ventanilla se valida sola: si falta un campo, si el id se repite o si
`ubicacion_id` / `respuesta_id` no existen, la entrada no se usa y aparece un aviso `[Asistente]` en la consola (F12).
También se puede abrir `pruebas/pruebas.html` para ver la validación.

## Cómo marcar cuáles aparecen en la ventanilla

Campo `"visible_en_ventanilla": true` en la pregunta. Cada vez que se abre la ventanilla se eligen 3 al azar entre
las marcadas, sin repetir las que salieron la vez anterior (si hay al menos 6 marcadas). El número 3 es
`PREGUNTAS_VENTANILLA` en `configuracion.js`.

## Cómo agregar contenido a la base general

En `datos/conocimiento.js`, una entrada con `id, origen, tema, subtema, titulo, contenido, palabras_clave,
sinonimos, ubicacion_id, fuente` (y, si existen en la fuente, `resumen` para "explícamelo más fácil" y `ejemplo`
para "dame un ejemplo"). `fuente` dice de qué archivo salió: **no se escribe nada que no esté en la página**.
Para textos que ya viven en la página (secciones de Información, edificios) se usa `"importar"` en lugar de copiar.

Reglamentos e información escolar: crear `datos/reglamentos.js` o `datos/informacion_escolar.js` con el mismo
patrón (`window.BID_DATA.asistente.conocimiento = (… || []).concat([ … ])`), `origen` `"reglamento"` o
`"escolar"` (ya aceptados), y agregar el archivo a `SCRIPTS_DIFERIDOS` en `configuracion.js` (está comentado ahí).

Jerga y sinónimos generales ("ancar" = hangar): `datos/lexico.js` → `sinonimos`.

## Cómo ajustar el umbral de confianza

En `configuracion.js`:

- `UMBRAL_BANCO` (0.62) y `UMBRAL_CONOCIMIENTO` (0.5): de 0 a 1. Más alto = responde menos pero se equivoca menos.
- `COBERTURA_MIN` (0.55): parte de la pregunta que una entrada debe reconocer. Evita contestar "¿cuál es el
  objetivo del proyecto?" con el Reto solo porque dice "proyecto".
- `BANCO_SEGURO` y `MARGEN_CONOCIMIENTO`: cuándo una coincidencia de la base general le gana a una débil del banco.

Después de cambiarlos, abrir `pruebas/pruebas.html` y revisar que los casos sigan pasando.

## Contexto de la conversación (dominios y palabras ambiguas)

Cada entrada del banco y de la base general dice a qué **dominio** pertenece (`"dominio": "electronica"`). Los
dominios están en `datos/dominios.js`: `matematicas`, `electronica` (incluye el simulador),
`materiales-aeronauticos`, `proyecto` y `plantel`.

- **Dominio activo**: el de la última respuesta clara. Sus entradas tienen prioridad (no filtra).
- **Dominio fijado**: el que el alumno elige en "¿te refieres a…?" o corrige ("no, me refería a electrónica").
  Solo se busca dentro de él; si nada pasa el umbral: "No tengo esa información sobre «X» en electrónica", 2-3 temas
  del mismo dominio y el aviso de la IA. Se sale de él con un cambio claro de tema (la pregunta nombra otro dominio
  o coincide muy fuerte con otro).
- **Palabra ambigua** (`dominios.js → ambiguos`): se resuelve con el dominio nombrado en la pregunta ("resistencia
  eléctrica"), con su vocabulario ("regla de la potencia"), con el dominio de la conversación o, si no hay nada,
  preguntando con botones.

**Qué se edita sin tocar código:**

| Qué | Dónde |
|---|---|
| Agregar un dominio, sus nombres ("electrónica", "eléctrico") y su vocabulario ("ohm", "probeta") | `datos/dominios.js → lista` |
| Agregar o activar una palabra ambigua y sus opciones (o su propia pregunta de aclaración) | `datos/dominios.js → ambiguos` (`activo: true`) |
| Frases de corrección ("me refería a", "la de…") | `datos/dominios.js → correcciones` |
| Verbos que se saltan en «X» de "No tengo esa información sobre «X»" | `datos/dominios.js → omitirEnTema` |
| Prioridad del dominio activo, umbral de cambio de tema, cuándo caduca, cuántos temas sugerir | `configuracion.js` (`BONO_DOMINIO_ACTIVO`, `UMBRAL_CAMBIO_DOMINIO`, `DOMINIO_CADUCA_TRAS`, `SUGERENCIAS_SIN_RESPUESTA`, `SEGUIMIENTO_CORTO_PALABRAS`) |
| Puntaje mínimo de coincidencia (también dentro de un dominio) | `configuracion.js` (`UMBRAL_BANCO`, `UMBRAL_CONOCIMIENTO`) |
| Aviso de la guía, pregunta de aclaración, "No tengo esa información sobre…", aviso de la IA | `datos/textos.js → respuestas` (`avisoGuia`, `aclaracion`, `sinInformacionDominio`, `temasDelDominio`, `avisoIA`…) |
| En qué mensaje sale a más tardar el aviso de la guía | `configuracion.js → GUIA_AVISO_MENSAJE_MAX` |
| "Sí" / "no" escritos a la oferta de guía; "explícame más" | `datos/lexico.js → respuestasGuia`, `seguimientos.mas` |

**Oferta de guía:** el aviso "Si en algún momento quieres que te guíe…" sale una sola vez por visita. Después,
"¿Quieres que te guíe hasta ahí?" solo aparece si se pregunta por un lugar ("¿dónde está…?", "¿cómo llego…?") o si
la respuesta lleva a un lugar que todavía no se ofreció. Si se contestó "No" a un lugar, no se vuelve a ofrecer salvo
que se pregunte dónde está.

**Antes de activar una palabra ambigua**, comprobar que los dos dominios tengan contenido con esa palabra: si no,
el alumno elegiría una opción para recibir "no tengo esa información". La validación avisa en la consola cuando
falta.

## Funciones disponibles

| Función | Qué hace |
|---|---|
| `BID.asistente.responder(pregunta, contexto)` | Única puerta para contestar. Orden: banco → base general → "no tengo esa información" (sin inventar). Promise. |
| `guiarA(ubicacion_id)` | Baja al punto de la escena final y lo resalta (o lo abre con `GUIA_MODO: 'abrir'`), o baja a la sección. Promise (`true` si llegó). |
| `BID.asistente.guia.reemplazar(fn)` | Para SCAAAM: cambia cómo se guía sin tocar nada más. `fn(ubicacion)` devuelve una Promise. |
| `exportarPreguntas()` | Descarga `preguntas-asistente-AAAA-MM-DD.json` con las preguntas hechas (conteo) y las que no tuvieron respuesta. Escribirla en la consola (F12). |
| `BID.asistente.ia.registrar(nombre, adaptador)` | Punto de conexión para una IA (ver `respuesta/ia.js`). Hoy apagado. |

## Lo que se guarda en el navegador

- **Memoria de la visita** (`sessionStorage`): tema actual, temas vistos, últimas 5 preguntas con su dominio, dominio
  activo o fijado, aclaración pendiente, si ya se dio el aviso de la guía y qué lugares se ofrecieron o rechazaron.
  Se borra al cerrar la pestaña.
- **Registro de preguntas** (`localStorage`): solo de **este** navegador. Sin servidor no hay forma de juntar las
  preguntas de todos los visitantes: `exportarPreguntas()` solo descarga lo que se preguntó en esta computadora.
- Preguntas mostradas la última vez (para que roten entre visitas).

Sin cuentas, sin nombres, sin datos personales.
