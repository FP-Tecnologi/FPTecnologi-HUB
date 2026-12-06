// Genera index.html y compositions/sNN.html del tutorial a partir de ESCENAS (capturas, foco, voz y subtítulo).
// Uso: node generar.mjs   (lee la duración de cada voz con ffprobe)
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const W = 1920, H = 1080, PAUSA = 0.35, COLA = 0.7;
const dur = (f) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());

// Cada toma: captura, desde qué segundo de la escena y a qué recuadro [x, y, ancho, alto] va la cámara (null = pantalla completa).
const ESCENAS = [
  { id: 's01', paso: 'Ingresar', texto: 'Entra en crm.fptecnologi.com con el mismo correo y contraseña del dashboard.', titulo: 'Cómo usar el CRM comercial',
    tomas: [{ img: '01-ingresar', t: 0, foco: null }, { img: '01-ingresar', t: 3.4, foco: [148, 410, 504, 330] }] },
  { id: 's02', paso: 'Inicio', texto: 'Inicio te muestra tu seguimiento: lo vencido, lo de hoy, los cierres cercanos y tu meta del mes.',
    tomas: [{ img: '02-inicio', t: 0, foco: [384, 440, 1507, 430] }, { img: '02-inicio', t: 4.6, foco: [384, 895, 1010, 185] }] },
  { id: 's03', paso: 'Nuevo cliente', texto: 'En Empresas y contactos toca Nueva empresa. Escribe el RUC o DNI: la razón social y la dirección se llenan solas.',
    tomas: [{ img: '03-empresas', t: 0, foco: [1726, 270, 165, 46] }, { img: '04-empresa-nueva', t: 2.8, foco: [534, 276, 418, 46] }, { img: '05-empresa-ruc', t: 5.4, foco: [534, 250, 852, 377] }] },
  { id: 's04', paso: 'Oportunidades', texto: 'Cada venta es una oportunidad: en su ficha guardas el monto, la etapa y la próxima acción con su fecha.',
    tomas: [{ img: '07-ficha', t: 0, foco: [384, 200, 1100, 230] }, { img: '07-ficha', t: 2.6, foco: [414, 367, 684, 51] }, { img: '07-ficha', t: 4.6, foco: [414, 845, 873, 85] }] },
  { id: 's05', paso: 'Actividades', texto: 'Registra cada llamada, reunión o WhatsApp. Así tú y tu jefe saben en qué va cada cliente.',
    tomas: [{ img: '07b-actividades', t: 0, foco: [384, 493, 933, 382] }, { img: '07b-actividades', t: 3.8, foco: [384, 905, 933, 175] }] },
  { id: 's06', paso: 'Embudo', texto: 'En el Embudo ves tus oportunidades por etapa. Arrastra una tarjeta para avanzarla hasta Ganado.',
    tomas: [{ img: '08-embudo', t: 0, foco: [384, 380, 1507, 130] }, { img: '08-embudo', t: 3, foco: [384, 540, 1507, 525] }] },
  { id: 's07', paso: 'Agenda', texto: 'La Agenda junta tus tareas y próximas acciones. Con «Ver en mi calendario» las llevas a Google, Outlook o tu celular.',
    tomas: [{ img: '09-agenda', t: 0, foco: [883, 500, 1007, 580] }, { img: '10-calendario', t: 3.6, foco: [1180, 243, 405, 424] }] },
  { id: 's08', paso: 'Chat de la web', texto: 'Si atiendes el chat de la web, aquí ves lo que escriben los clientes. Toca Retomar y respóndeles tú misma.',
    tomas: [{ img: '11-chat', t: 0, foco: [900, 280, 990, 500] }, { img: '11-chat', t: 4, foco: [1722, 838, 139, 46] }] },
  { id: 's09', paso: 'Reportes', texto: 'En Reportes mides lo que ganaste, tu conversión y lo que tienes en camino.',
    tomas: [{ img: '12-reportes', t: 0, foco: [384, 348, 1507, 147] }] },
  { id: 's10', paso: '¿Dudas?', texto: 'El botón Tutorial te guía en cada pantalla. ¡A vender!',
    tomas: [{ img: '02-inicio', t: 0, foco: null }, { img: '02-inicio', t: 1.4, foco: [1466, 36, 86, 37] }] },
];

/** Cámara: escala y desplazamiento (origen arriba a la izquierda) que centran el recuadro sin dejar bordes vacíos. */
function camara(foco) {
  if (!foco) return { s: 1, x: 0, y: 0 };
  const [fx, fy, fw, fh] = foco;
  const s = Math.max(1, Math.min(2.2, (W * 0.62) / fw, (H * 0.55) / fh));
  const clamp = (v, min) => Math.min(0, Math.max(min, v));
  return { s: +s.toFixed(3), x: Math.round(clamp(W / 2 - (fx + fw / 2) * s, W - W * s)), y: Math.round(clamp(H / 2 - (fy + fh / 2) * s, H - H * s)) };
}

function escena(e, n, total) {
  // Las tomas con la misma captura comparten un solo plano; la cámara viaja entre sus focos.
  const planos = [];
  for (const t of e.tomas) {
    const ultimo = planos[planos.length - 1];
    if (ultimo && ultimo.img === t.img) ultimo.focos.push(t); else planos.push({ img: t.img, t: t.t, focos: [t] });
  }
  planos.forEach((p, i) => { p.fin = i + 1 < planos.length ? planos[i + 1].t : total; });
  // La deriva crece desde el centro del último foco de la toma: lo resaltado queda quieto en pantalla.
  const origen = (p) => { const f = [...p.focos].reverse().find((x) => x.foco)?.foco; return f ? `${f[0] + f[2] / 2}px ${f[1] + f[3] / 2}px` : '50% 50%'; };
  const html = planos.map((p, i) => `
    <div id="${e.id}-p${i}" class="clip plano" data-start="${p.t}" data-duration="${(p.fin - p.t + (i + 1 < planos.length ? 0.35 : 0)).toFixed(2)}" style="z-index:${i + 1}">
      <div id="${e.id}-cam${i}" class="cam"><div id="${e.id}-d${i}" class="deriva" style="transform-origin:${origen(p)}">
        <img id="${e.id}-img${i}" src="assets/capturas/${p.img}.png" alt="" />
        ${p.focos.map((f, j) => f.foco ? `<div id="${e.id}-m${i}-${j}" class="marco" style="left:${f.foco[0] - 10}px;top:${f.foco[1] - 10}px;width:${f.foco[2] + 20}px;height:${f.foco[3] + 20}px"></div>` : '').join('')}
      </div></div>
    </div>`).join('');

  const tweens = [];
  planos.forEach((p, i) => {
    const sel = `#${e.id}-cam${i}`;
    // La primera imagen del video ya está al cuadro 0 (es la miniatura); las demás entran con un fundido.
    if (n > 1 || i > 0) tweens.push(`tl.fromTo("#${e.id}-img${i}", { opacity: 0 }, { opacity: 1, duration: 0.35, ease: "power1.out" }, ${p.t});`);
    // Deriva lenta para que la pantalla nunca quede quieta mientras habla la voz.
    tweens.push(`tl.fromTo("#${e.id}-d${i}", { scale: 1 }, { scale: 1.03, duration: ${(p.fin - p.t).toFixed(2)}, ease: "none" }, ${p.t});`);
    const c0 = camara(null);
    tweens.push(`tl.set("${sel}", { scale: ${c0.s}, x: ${c0.x}, y: ${c0.y} }, ${p.t});`);
    p.focos.forEach((f, j) => {
      const c = camara(f.foco);
      const inicio = Math.max(p.t, f.t) + (j === 0 ? 0.25 : 0);
      tweens.push(`tl.to("${sel}", { scale: ${c.s}, x: ${c.x}, y: ${c.y}, duration: 1.1, ease: "power2.inOut" }, ${inicio.toFixed(2)});`);
      if (f.foco) {
        const m = `#${e.id}-m${i}-${j}`;
        const fin = j + 1 < p.focos.length ? p.focos[j + 1].t : p.fin;
        tweens.push(`tl.fromTo("${m}", { opacity: 0, scale: 1.06 }, { opacity: 1, scale: 1, duration: 0.45, ease: "back.out(2)" }, ${(inicio + 0.9).toFixed(2)});`);
        tweens.push(`tl.to("${m}", { opacity: 0, duration: 0.3 }, ${Math.max(inicio + 1.4, fin - 0.35).toFixed(2)});`);
      }
    });
  });

  const titulo = e.titulo ? `<div id="${e.id}-titulo" class="titulo"><span>Tutorial · Equipo comercial</span><h1>${e.titulo}</h1></div>` : '';
  if (e.titulo) {
    tweens.push(`tl.to("#${e.id}-titulo", { opacity: 0, y: -20, duration: 0.4, ease: "power2.in" }, 3.0);`);
  }
  if (n > 1) tweens.push(`tl.fromTo("#${e.id}-paso", { opacity: 0, x: -24 }, { opacity: 1, x: 0, duration: 0.45, ease: "power3.out" }, 0.2);`);
  tweens.push(`tl.fromTo("#${e.id}-sub", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.4, ease: "power2.out" }, ${PAUSA});`);

  return `<template>
  <style>
    #root { position: absolute; inset: 0; background: #0b1120; font-family: Montserrat, sans-serif; overflow: hidden; }
    #root .plano { position: absolute; inset: 0; overflow: hidden; }
    #root .cam { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; transform-origin: 0 0; }
    #root .cam img, #root .deriva { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; }
    #root .marco { position: absolute; border: 4px solid #3fc3ff; border-radius: 16px; box-shadow: 0 0 0 9999px rgba(5, 10, 20, 0.45), 0 0 28px rgba(63, 195, 255, 0.55); }
    #root .paso { position: absolute; left: 96px; top: 64px; z-index: 20; display: flex; align-items: center; gap: 14px; padding: 12px 24px 12px 12px; border-radius: 999px;
      background: rgba(8, 14, 28, 0.88); border: 1px solid rgba(63, 195, 255, 0.35); color: #fff; font-size: 28px; font-weight: 700; }
    #root .paso b { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; background: #008dc5; font-size: 28px; }
    #root .sub { position: absolute; left: 50%; bottom: 76px; z-index: 20; width: 1480px; margin-left: -740px; text-align: center; }
    #root .sub p { display: inline; padding: 10px 22px; line-height: 1.75; border-radius: 12px; background: rgba(8, 14, 28, 0.9); color: #fff; font-size: 38px; font-weight: 600;
      box-decoration-break: clone; -webkit-box-decoration-break: clone; }
    #root .titulo { position: absolute; left: 50%; top: 50%; z-index: 30; width: 1300px; margin: -150px 0 0 -650px; padding: 56px 64px; border-radius: 28px; text-align: center;
      background: rgba(8, 14, 28, 0.92); border: 1px solid rgba(63, 195, 255, 0.4); }
    #root .titulo span { color: #3fc3ff; font-size: 30px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; }
    #root .titulo h1 { margin-top: 18px; color: #fff; font-size: 84px; font-weight: 800; line-height: 1.1; }
  </style>
  <div id="root" data-composition-id="${e.id}" data-width="${W}" data-height="${H}">
    ${html}
    ${titulo}
    <div id="${e.id}-paso" class="paso"><b>${n}</b>${e.paso}</div>
    <div id="${e.id}-sub" class="sub"><p>${e.texto}</p></div>
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    ${tweens.join('\n    ')}
    window.__timelines["${e.id}"] = tl;
  </script>
</template>
`;
}

mkdirSync('compositions', { recursive: true });
let t = 0;
const hosts = [], voces = [];
ESCENAS.forEach((e, i) => {
  const voz = dur(`assets/voz/${e.id}.mp3`);
  const total = +(PAUSA + voz + COLA).toFixed(2);
  writeFileSync(`compositions/${e.id}.html`, escena(e, i + 1, total));
  hosts.push(`      <div id="${e.id}" data-composition-id="${e.id}" data-composition-src="compositions/${e.id}.html" data-start="${t.toFixed(2)}" data-duration="${total}" data-track-index="1" data-track-kind="graphics" data-width="${W}" data-height="${H}" style="z-index:${i + 1}"></div>`);
  voces.push(`      <audio id="voz-${e.id}" class="clip" src="assets/voz/${e.id}.mp3" data-start="${(t + PAUSA).toFixed(2)}" data-duration="${voz.toFixed(2)}" data-track-index="2" data-volume="1"></audio>`);
  t += total;
});
const total = +t.toFixed(2);
writeFileSync('index.html', `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${W}, height=${H}" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: ${W}px; height: ${H}px; overflow: hidden; background: #0b1120; }
      #root { position: relative; width: 100%; height: 100%; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${total}" data-width="${W}" data-height="${H}">
${hosts.join('\n')}
${voces.join('\n')}
    </div>
    <script>
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`);
console.log('duración total', total, 's');
