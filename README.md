# Mi Cuadra

Juego en línea de Economía sobre la base común. Solo se juega en una sala abierta por el docente. Mecánica pedida a partir de un video de «Crypto Hack» (Blooket); nombre, negocios, dibujos y textos son propios.

- **Ciclo:** pregunta → acierto → vendes y abres una de tres cajas cerradas → siguiente pregunta. Fallar no vende y enseña la correcta.
- **Competir** es una de las cajas: se elige un rival, se lee una pista verdadera y se deduce su estrategia entre tres. Acertar pasa el 25 % de su dinero. Hay 30 s de calma tras cada golpe.
- **Fin:** reloj de 5 a 20 minutos. Acabadas las preguntas de la evaluación siguen preguntas extra que no cambian la nota.
- **Nota:** solo aciertos. Si el reloj acaba antes, cuenta sobre lo respondido cuando fue al menos la mitad; con menos, decide el docente.
- **Archivos:** `juego/reglas.js` (reglas puras), `juego/juego.js` (pantallas y red), `juego/negocios.js` (dibujos SVG), `base/` (no tocar aquí).
- **Pruebas:** `node qa/reglas-test.mjs`, `node qa/simular.mjs`, `node qa/logica-test.mjs` y, en `base-juegos-economia/qa/multijugador`, `P=8861 V=<carpeta> node mc.mjs partida|panel|cierre|reloj|recarga|muchos|largo|solo`.

Sin publicar. Publicar solo con permiso.
