// Mete cada motor dentro de su pagina de prueba. Correr despues de cambiar un motor: node armar.mjs
import { readFileSync, writeFileSync } from "node:fs";

const ruta = (f) => new URL(f, import.meta.url);
for (const [js, html] of [["fepi.js", "animado.html"], ["robot.js", "robot.html"]]) {
  const motor = readFileSync(ruta(js), "utf8");
  const pagina = readFileSync(ruta(html), "utf8");
  writeFileSync(ruta(html), pagina.replace(/<script id="motor">[\s\S]*?<\/script>/, () => `<script id="motor">
${motor}</script>`));
}
