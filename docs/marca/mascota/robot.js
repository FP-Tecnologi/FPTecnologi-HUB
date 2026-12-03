// Motor de Fepi robot (FPTecnologi). Sin dependencias: es la unica fuente del dibujo animado.
// Uso: cargar este archivo y poner <fepi-robot estado="saludo" version="cuerpo" tamano="320" juego></fepi-robot>
// Desde codigo: FepiRobot.montar(el, opciones) o FepiRobot.pose(version, estado) para un SVG fijo.
(() => {
  const AZUL = "#0b57d0", AZUL_OSC = "#08327f", TINTA = "#0b1230", CIAN = "#27e0ff", BORDE = "#8a9cc4", AMARILLO = "#ffc21a";
  const FP = "M159.96,192.44h-22.59l17.17-67.36c2.11-8.26,6.73-15.34,13.88-21.26,7.14-5.91,14.76-8.87,22.85-8.87h58.09l-5.87,23.02h-58.09c-1.72,0-3.4.68-5.03,2.03s-2.71,3.05-3.23,5.08l-17.17,67.36ZM178.55,132.19h61.32l-5.87,23.02h-61.32l5.87-23.02Z M271.39,231.93h-33.89l-8.65,33.85h-22.59l14.52-56.86h56.48c2.15,0,4.25-.85,6.29-2.54,2.04-1.69,3.39-3.78,4.03-6.26.22-.86.32-1.65.32-2.37,0-1.49-.39-2.8-1.16-3.93-1.2-1.67-2.88-2.5-5.03-2.5h-56.48l5.87-23.02h56.48c8.52,0,14.97,3.11,19.36,9.34,2.88,4.2,4.32,8.91,4.32,14.15,0,2.62-.37,5.39-1.1,8.33-2.24,8.71-7.13,16.19-14.68,22.44-7.55,6.25-15.59,9.38-24.11,9.38Z";

  const VERSIONES = { cuerpo: "Cuerpo completo", cabeza: "Solo cabeza" };
  const ESTILOS_OJOS = { brillante: "Brillante", led: "LED", anillo: "Anillo", pixel: "Pixel" };
  // Tamaño de la pupila segun el estado (1 = normal)
  const PUPILA = { sorpresa: 0.66, escuchando: 1.2, curioso: 1.18, presentando: 1.1, concentrado: 0.8, molesto: 0.75, triste: 1.15 };
  const LIENZO = { cuerpo: [10, -30, 590, 670], cabeza: [75, 0, 465, 360] };

  // Brazos: [codoX, codoY, manoX, manoY, giro]. Piernas: [rodillaX, rodillaY, pieX, pieY, giro]
  const BI = [188, 410, 192, 468, 190], BD = [412, 410, 408, 468, 170];
  const PI = [254, 530, 240, 585, 0], PD = [346, 530, 360, 585, 0];
  // boca: [ancho medio, curva superior, curva inferior]
  const SONRISA = [30, 4, 44], LINEA = [22, 16, 18], O = [13, -18, 30], PUCHERO = [20, -18, -18], RECTA = [18, 0, 0], GRANDE = [38, 4, 56];

  const base = { ojos: ["normal", "normal"], boca: LINEA, bi: BI, bd: BD, mi: "puno", md: "puno", pi: PI, pd: PD, mira: [0, 0], cabeza: 0, alto: 0, cuerpo: 0, capa: 0.3, rapidez: 1 };
  const E = (nombre, cat, d, extra) => ({ ...base, nombre, cat, d, ...extra });

  const ESTADOS = {
    reposo: E("Reposo", "Base", "Respira, parpadea y mira alrededor.", { vivo: 1 }),
    brazosCruzados: E("Brazos cruzados", "Base", "Seguro de sí mismo.", { ojos: ["normal", "feliz"], bi: [196, 425, 350, 398, 80], bd: [404, 430, 250, 418, 280], frente: "id" }),
    saludo: E("Saludo", "Base", "Saluda con la mano.", { ojos: ["feliz", "feliz"], boca: SONRISA, bd: [452, 390, 497, 292, 14], md: "abierta", onda: { bd: [0, 0, 14, 0, 16, 9] }, cabeza: -4, fx: "destellos" }),
    pulgar: E("Pulgar arriba", "Base", "Aprueba.", { ojos: ["feliz", "feliz"], boca: SONRISA, bi: [160, 405, 135, 345, 0], mi: "pulgar", onda: { bi: [0, 0, 0, 6, 0, 8] }, cabeza: 4, fx: "destellos" }),
    senalando: E("Señalando", "Base", "Señala hacia un lado.", { ojos: ["normal", "feliz"], boca: SONRISA, bd: [445, 372, 510, 336, 78], md: "punta", onda: { bd: [0, 0, 7, 0, 0, 5] }, mira: [10, 0] }),
    hablando: E("Hablando", "Base", "La boca se mueve y gesticula.", { habla: 1, bd: [440, 405, 478, 370, 40], md: "abierta", onda: { bd: [0, 0, 6, 9, 8, 4.5] } }),

    innovando: E("Innovando juntos", "Base", "La pose principal: pulgar arriba, laptop, foco y mensaje.", { ojos: ["feliz", "feliz"], boca: GRANDE, bi: [160, 405, 138, 345, 0], mi: "pulgar", bd: [425, 450, 452, 452, 285], md: "palma", prop: "laptopLado", pi: [235, 528, 208, 583, 8], fx: "innovar", cabeza: -4, capa: 0.6 }),
    presentando: E("Presentando", "Trabajo", "Muestra un gráfico.", { boca: SONRISA, bd: [440, 395, 495, 352, 90], md: "palma", fx: "grafico", mira: [9, -4] }),
    laptop: E("Con laptop", "Trabajo", "Trabaja de pie.", { bi: [188, 428, 244, 462, 80], bd: [412, 428, 392, 462, 285], frente: "id", prop: "laptop", mira: [0, 7] }),
    sentado: E("Sentado", "Trabajo", "Escribe sentado.", { ojos: ["feliz", "feliz"], alto: 70, bi: [196, 430, 255, 455, 100], bd: [404, 430, 345, 455, 260], frente: "id", prop: "laptopFrente", pi: [175, 525, 275, 535, 70], pd: [425, 525, 325, 535, -70], tecleo: 1, capa: 0 }),
    pensando: E("Pensando", "Trabajo", "Mano en la barbilla.", { boca: RECTA, bi: [205, 428, 330, 418, 80], bd: [395, 430, 350, 340, 320], md: "punta", frente: "id", mira: [8, -9], cabeza: 8, fx: "pregunta" }),
    idea: E("Idea", "Trabajo", "Se le prende el foco.", { ojos: ["feliz", "feliz"], boca: SONRISA, bd: [450, 385, 492, 302, 40], md: "palma", fx: "foco", cabeza: -5, brinco: 200 }),
    concentrado: E("Concentrado", "Trabajo", "Revisa la tableta con atención.", { ojos: ["enojado", "enojado"], boca: LINEA, bi: [195, 420, 245, 425, 90], bd: [405, 420, 355, 425, 270], frente: "id", prop: "tableta", mira: [0, 4] }),
    anunciando: E("Anunciando", "Trabajo", "Usa el megáfono.", { boca: GRANDE, bd: [448, 400, 462, 335, 0], frente: "d", prop: "megafono", cabeza: -4, onda: { bd: [0, 0, 0, 5, 3, 7] }, fx: "destellos" }),
    creciendo: E("Creciendo", "Trabajo", "Sube escalones de resultados.", { ojos: ["normal", "feliz"], boca: SONRISA, bd: [450, 375, 480, 290, 20], pd: [385, 495, 390, 532, 0], fondo: "barras", fx: "destellos" }),

    celebrando: E("Celebrando", "Ánimo", "Salta con los puños arriba.", { ojos: ["feliz", "feliz"], boca: GRANDE, bi: [150, 355, 112, 280, 340], bd: [450, 355, 495, 275, 20], pi: [215, 520, 240, 560, 25], pd: [385, 515, 400, 545, -35], salto: { cada: 1.3, v: 330 }, fx: "destellos", capa: 0.8 }),
    corriendo: E("Corriendo", "Ánimo", "Va a toda velocidad.", { ojos: ["normal", "feliz"], bi: [185, 400, 150, 350, 320], bd: [425, 395, 468, 410, 100], pi: [230, 520, 175, 545, 55], pd: [370, 505, 365, 580, -5], cuerpo: 10, corre: 1, capa: 1, fx: "velocidad", mira: [8, 0] }),
    volando: E("Volando", "Ánimo", "Vuela con el puño al frente.", { ojos: ["normal", "feliz"], boca: SONRISA, bd: [440, 325, 478, 250, 40], bi: [180, 410, 170, 465, 200], pi: [238, 520, 190, 560, 50], pd: [320, 530, 262, 575, 45], cuerpo: 18, alto: -45, flota: 1, capa: 1, fx: "propulsor" }),
    guino: E("Guiño", "Ánimo", "Guiña un ojo.", { ojos: ["normal", "feliz"], boca: SONRISA, bd: [445, 395, 470, 335, 12], md: "pulgar", cabeza: 8, brinco: 170 }),
    amor: E("Amor", "Ánimo", "Ojos de corazón.", { ojos: ["corazon", "corazon"], boca: GRANDE, bi: [200, 435, 280, 400, 50], bd: [400, 435, 320, 400, 310], mi: "abierta", md: "abierta", frente: "id", fx: "corazones", salto: { cada: 1.8, v: 160 } }),
    sorpresa: E("Sorpresa", "Ánimo", "Se asusta y brinca.", { ojos: ["grande", "grande"], boca: O, bi: [165, 390, 112, 350, 305], bd: [435, 390, 488, 350, 55], mi: "abierta", md: "abierta", brinco: 380, fx: "exclamacion" }),
    triste: E("Triste", "Ánimo", "Cabizbajo.", { ojos: ["triste", "triste"], boca: PUCHERO, mira: [0, 8], alto: 14, cabeza: -7, capa: 0.05, rapidez: 0.5, fx: "lagrima" }),
    molesto: E("Molesto", "Ánimo", "Cuando lo molestan con clics.", { ojos: ["enojado", "enojado"], boca: PUCHERO, bi: [150, 420, 225, 455, 90], bd: [450, 420, 375, 455, 270], sacude: 1, fx: "enojo" }),
    mareado: E("Mareado", "Ánimo", "Da vueltas.", { ojos: ["espiral", "espiral"], boca: [17, -6, 14], balanceo: [9, 6], fx: "mareo" }),

    cargando: E("Cargando", "Sistema", "Espera mientras procesa.", { boca: LINEA, balanceo: [3, 3], fx: "anillo" }),
    exito: E("Éxito", "Sistema", "Todo salió bien.", { ojos: ["feliz", "feliz"], boca: GRANDE, bi: [150, 355, 118, 285, 345], bd: [445, 395, 470, 335, 12], md: "pulgar", salto: { cada: 1.8, v: 340 }, fx: "check" }),
    error: E("Error", "Sistema", "Algo falló.", { ojos: ["equis", "equis"], boca: PUCHERO, sacude: 1, alto: 8, fx: "equis" }),
    tapandose: E("Tapándose los ojos", "Sistema", "Para campos de contraseña.", { ojos: ["cerrado", "cerrado"], boca: RECTA, bi: [175, 345, 250, 205, 35], bd: [425, 345, 350, 205, 325], mi: "abierta", md: "abierta", frente: "id" }),
    durmiendo: E("Durmiendo", "Sistema", "Descansa.", { ojos: ["cerrado", "cerrado"], boca: [9, -4, 13], cabeza: -12, alto: 12, rapidez: 0.4, capa: 0.05, fx: "zzz" }),
  };

  Object.assign(ESTADOS, {
    risa: E("Risa", "Cara", "Se ríe con ganas.", { ojos: ["feliz", "feliz"], boca: [40, 2, 62], rie: 1, fx: "destellos" }),
    timido: E("Caricia", "Cara", "Se sonroja cuando lo acarician.", { ojos: ["feliz", "feliz"], boca: [16, 12, 14], cabeza: 9, balanceo: [3, 3], fx: "corazones" }),
    curioso: E("Curioso", "Cara", "Ladea la cabeza y abre un ojo.", { ojos: ["normal", "grande"], boca: [11, -6, 14], cabeza: 13, mira: [8, -3] }),
    bostezo: E("Bostezo", "Cara", "Le entra sueño.", { ojos: ["entrecerrado", "entrecerrado"], boca: [18, -20, 40], cabeza: -6, bi: [160, 380, 150, 320, 20], mi: "abierta", rapidez: 0.6 }),
    escuchando: E("Escuchando", "Cara", "Atento a lo que le dices.", { ojos: ["grande", "grande"], boca: [17, 12, 14], cabeza: 6, fx: "ondas" }),
  });

  // Ojos: [medio ancho, alto interior, alto exterior, parte baja]. Se transforman de uno a otro.
  const OJOS = { normal: [25, 32, 32, 32], grande: [28, 38, 38, 38], feliz: [28, 22, 22, -11], cerrado: [23, -5, -5, 13], enojado: [25, 3, 27, 23], triste: [23, 26, 4, 21], entrecerrado: [24, 6, 6, 17], equis: [21, 27, 27, 27], corazon: [21, 27, 27, 27], espiral: [21, 27, 27, 27] };
  // Cejas: [visibles, alto izq, giro izq, alto der, giro der] (giro positivo baja la punta interior)
  const CEJAS = { enojado: [1, 8, 20, 8, 20], molesto: [1, 9, 22, 9, 22], concentrado: [1, 8, 14, 8, 14], triste: [1, 2, -18, 2, -18], sorpresa: [1, -12, -4, -12, -4], pensando: [1, 2, 6, -12, -10], curioso: [1, 2, 0, -14, -12], error: [1, 4, -14, 4, -14], escuchando: [1, -8, -3, -8, -3], bostezo: [1, -6, -10, -6, -10] };
  const RUBOR = { timido: 1, amor: 0.9, risa: 0.55, saludo: 0.35, exito: 0.4, celebrando: 0.4, guino: 0.35, innovando: 0.3 };

  const n = (v) => Math.round(v * 10) / 10;
  const P = (d, f, extra = "") => `<path d="${d}" fill="${f}" ${extra}/>`;
  const L = (d, c, w, extra = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  const C = (x, y, r, f, extra = "") => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${f}" ${extra}/>`;
  const R = (x, y, w, h, r, f, extra = "") => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${r}" fill="${f}" ${extra}/>`;
  const en = (x, y, e, s, giro = 0) => `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(giro)}) scale(${n(e)})">${s}</g>`;
  const emblema = (x, y, e, color) => en(x, y, e, L("M0 -26L26 0L0 26L-26 0Z", color, 5) + `<g transform="scale(.19) translate(-216 -180)"><path d="${FP}" fill="${color}"/></g>`);
  const CORAZON = "M0 14C-22 -2 -12 -20 0 -8C12 -20 22 -2 0 14Z";
  const CHISPA = "M0 -14Q2.5 -2.5 14 0Q2.5 2.5 0 14Q-2.5 2.5 -14 0Q-2.5 -2.5 0 -14Z";

  const defs = (id) => `<defs>
<radialGradient id="${id}b" cx=".38" cy=".28" r=".85"><stop offset="0" stop-color="#fff"/><stop offset=".62" stop-color="#eef2fb"/><stop offset="1" stop-color="#aebcda"/></radialGradient>
<linearGradient id="${id}a" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#2f86ff"/><stop offset=".55" stop-color="${AZUL}"/><stop offset="1" stop-color="${AZUL_OSC}"/></linearGradient>
<linearGradient id="${id}i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a79d8"/><stop offset=".5" stop-color="#17c4f5"/><stop offset="1" stop-color="#a6fbff"/></linearGradient>
<linearGradient id="${id}v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d2a55"/><stop offset=".6" stop-color="${TINTA}"/><stop offset="1" stop-color="#050818"/></linearGradient></defs>`;

  // v = [medio ancho, alto interior, alto exterior, parte baja]; lado 1 = ojo izquierdo de la pantalla
  // o = { id, estilo, gx, gy (mirada), pupila }
  function ojo(tipo, v, x, y, sy, t, lado, o) {
    const aspa = `M${x - 17} ${y - 17}L${x + 17} ${y + 17}M${x + 17} ${y - 17}L${x - 17} ${y + 17}`;
    if (tipo === "equis") return L(aspa, CIAN, 20, 'opacity=".22"') + L(aspa, CIAN, 12);
    if (tipo === "corazon") return en(x, y, 2.2 + 0.25 * Math.max(0, Math.sin(t * 7)), P(CORAZON, "#ff4f86") + C(-6, -6, 3.2, "#fff") + C(5, -2, 1.5, "#ffd0de"));
    if (tipo === "espiral") return en(x, y, 3, L("M0 0A2 2 0 0 1 4 0A4 4 0 0 1 -4 0A6 6 0 0 1 8 0A8 8 0 0 1 -8 0", CIAN, 2.6), t * 360 * lado);
    let [w, ti, te, b] = v;
    // El parpadeo solo aplasta los ojos abiertos
    if (b > 0 && ti > 0 && te > 0) { const k = Math.max(0.04, sy); ti *= k; te *= k; b *= k; }
    const izq = lado === 1 ? te : ti, der = lado === 1 ? ti : te;
    const forma = `M${n(-w)} 0C${n(-w)} ${n(-1.33 * izq)} ${n(w)} ${n(-1.33 * der)} ${n(w)} 0C${n(w)} ${n(1.33 * b)} ${n(-w)} ${n(1.33 * b)} ${n(-w)} 0Z`;
    // Cuanto de abierto esta: los detalles se desvanecen al cerrarse
    const abierto = Math.max(0, Math.min(1, ((ti + te) / 2 + b - 24) / 18));
    const clip = `${o.id}o${lado > 0 ? 1 : 2}`;
    const halo = L(forma, CIAN, 19, 'opacity=".12"') + L(forma, CIAN, 13, 'opacity=".2"');
    const solido = P(forma, CIAN, `stroke="${CIAN}" stroke-width="7" stroke-linejoin="round"`);
    // El iris se adelanta a la mirada, como si hubiera profundidad
    const ix = o.gx * 0.3, iy = o.gy * 0.3 + 1 + (b - (ti + te) / 2) * 0.35, k = o.pupila;
    const reflejos = `<ellipse cx="${n(ix * 0.4 + 8)}" cy="${n(iy * 0.4 - 12)}" rx="7.5" ry="9.5" fill="#fff" transform="rotate(18 ${n(ix * 0.4 + 8)} ${n(iy * 0.4 - 12)})"/>${C(ix * 0.4 - 9, iy * 0.4 + 11, 3.8, "#fff")}${C(ix * 0.4 + 11, iy * 0.4 + 4, 1.8, "#fff")}`;
    let dentro = "", base = solido;
    if (o.estilo === "brillante") {
      base = solido + P(forma, `url(#${o.id}i)`, `opacity="${n(abierto)}"`);
      dentro = `<ellipse cx="${n(ix)}" cy="${n(iy)}" rx="${n(15 * k)}" ry="${n(19 * k)}" fill="#0753a8"/><ellipse cx="${n(ix)}" cy="${n(iy)}" rx="${n(9 * k)}" ry="${n(12 * k)}" fill="#04132f"/>`
        + L(`M${n(ix - 12)} ${n(iy + 17)}Q${n(ix)} ${n(iy + 27)} ${n(ix + 12)} ${n(iy + 17)}`, "#d6feff", 4, 'opacity=".85"') + reflejos;
    } else if (o.estilo === "anillo") {
      base = P(forma, abierto > 0.5 ? "#06214a" : CIAN, `stroke="${CIAN}" stroke-width="8" stroke-linejoin="round"`);
      dentro = `<ellipse cx="${n(ix)}" cy="${n(iy)}" rx="${n(10 * k)}" ry="${n(13 * k)}" fill="${CIAN}"/>` + C(ix + 4, iy - 5, 3.6, "#fff") + C(ix - 4, iy + 5, 1.6, "#fff");
    } else if (o.estilo === "pixel") {
      let rejilla = "";
      for (let i = -42; i <= 42; i += 9) rejilla += `M${i} -48V48M-34 ${i}H34`;
      dentro = reflejos + L(rejilla, TINTA, 2.2, 'opacity=".75"');
    } else dentro = reflejos;
    return `<g transform="translate(${n(x)} ${n(y)})">${halo}${base}`
      + (abierto > 0.02 ? `<clipPath id="${clip}"><path d="${forma}"/></clipPath><g clip-path="url(#${clip})" opacity="${n(abierto)}">${dentro}</g>` : "") + "</g>";
  }

  function mano(forma, x, y, giro, lado, id) {
    // Dibujada con la muñeca hacia abajo (+y)
    const guante = (d, w) => L(d, AZUL_OSC, w + 4) + L(d, AZUL, w);
    let dedos = "";
    if (forma === "abierta") dedos = guante("M-16 -8L-26 -34", 15) + guante("M-4 -14L-6 -44", 15) + guante("M11 -13L16 -41", 15) + guante("M20 0L38 -16", 14);
    else if (forma === "punta") dedos = guante("M-6 -10V-50", 17);
    else if (forma === "pulgar") dedos = guante("M10 -12L14 -46", 20);
    else if (forma === "palma") dedos = guante("M-14 -10L-20 -30", 15) + guante("M2 -14V-36", 15) + guante("M17 -10L24 -28", 15);
    const nudillos = forma === "puno" || forma === "pulgar" || forma === "punta" ? L("M-18 -4H2M-19 9H1", "#6ea8ff", 3.5) : "";
    const cuff = R(-20, 18, 40, 17, 8, `url(#${id}b)`, `stroke="${BORDE}" stroke-width="2"`);
    return `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(giro)}) scale(${lado} 1)">${cuff}${dedos}${C(0, 0, 27, `url(#${id}a)`, `stroke="${AZUL_OSC}" stroke-width="2"`)}${nudillos}</g>`;
  }

  // Segmento con volumen: contorno, relleno y reflejo
  const hueso = (a, b, w, color, borde, brillo) => {
    const d = `M${n(a[0])} ${n(a[1])}L${n(b[0])} ${n(b[1])}`;
    return L(d, borde, w + 4) + L(d, color, w) + (brillo ? L(d, "#fff", w * 0.22, `opacity="${brillo}" transform="translate(${-w * 0.2} ${-w * 0.08})"`) : "");
  };
  const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

  function brazo(s, v, id) {
    const codo = [v[0], v[1]], muneca = [v[2] - Math.sin((v[4] * Math.PI) / 180) * 26, v[3] + Math.cos((v[4] * Math.PI) / 180) * 26];
    return hueso(s, lerp(s, codo, 0.88), 31, "#eef2fb", BORDE, 0.8) + C(codo[0], codo[1], 15, TINTA) + hueso(lerp(codo, muneca, 0.14), muneca, 39, "#f4f6fd", BORDE, 0.8) + C(s[0], s[1], 25, `url(#${id}a)`);
  }

  function pierna(h, v, id) {
    const rod = [v[0], v[1]], pie = [v[2], v[3]];
    const bota = R(-35, -26, 70, 48, 24, `url(#${id}b)`, `stroke="${BORDE}" stroke-width="2"`) + P("M-39 12Q-39 4 -28 6H28Q39 4 39 12Q39 28 24 28H-24Q-39 28 -39 12Z", `url(#${id}a)`);
    return hueso(h, lerp(h, rod, 0.86), 37, "#eef2fb", BORDE, 0.8) + hueso(lerp(rod, pie, 0.1), lerp(rod, pie, 0.86), 49, "#f4f6fd", BORDE, 0.8) + C(rod[0], rod[1], 22, `url(#${id}a)`) + en(pie[0], pie[1], 1, bota, v[4]);
  }

  function capa(vuelo, t, id) {
    const o = Math.sin(t * (3 + vuelo * 7)) * (6 + vuelo * 16), ancho = vuelo * 110;
    const d = `M244 348C200 380 ${n(170 - ancho)} ${n(430 - vuelo * 40)} ${n(135 - ancho + o)} ${n(545 - vuelo * 110)}Q${n(190 - ancho * 0.7)} ${n(520 - vuelo * 60 - o)} ${n(225 - ancho * 0.45)} ${n(552 - vuelo * 70)}Q${n(265 - ancho * 0.2)} ${n(525 + o)} 320 ${n(540 - vuelo * 40)}Q380 470 356 348Z`;
    return P(d, `url(#${id}a)`) + L(`M244 358C215 410 ${n(185 - ancho * 0.7)} ${n(460 - vuelo * 40)} ${n(170 - ancho * 0.8 + o)} ${n(520 - vuelo * 90)}`, AZUL_OSC, 7, 'opacity=".55"') + emblema(212 - ancho * 0.55 + o * 0.5, 478 - vuelo * 60, 1.05, "#fff");
  }

  function torso(id) {
    return R(272, 308, 56, 44, 12, TINTA) + L("M276 326H324M276 337H324", "#2b3a6b", 3)
      + P("M262 450H338Q352 478 330 492Q312 482 300 482Q288 482 270 492Q248 478 262 450Z", `url(#${id}a)`)
      + P("M236 350Q252 336 300 336Q348 336 364 350Q376 400 346 456Q324 466 300 466Q276 466 254 456Q224 400 236 350Z", `url(#${id}b)`, `stroke="${BORDE}" stroke-width="2"`)
      + L("M258 458Q300 470 342 458", TINTA, 7)
      + P("M234 352Q252 334 300 336Q348 334 366 352Q340 372 300 372Q260 372 234 352Z", `url(#${id}a)`)
      + emblema(300, 395, 0.8, AZUL)
      + `<g font-family="'Segoe UI',Arial,sans-serif" font-weight="800" font-style="italic" fill="${AZUL}" text-anchor="middle"><text x="300" y="434" font-size="13.5">TECNOLOGI</text><text x="300" y="447" font-size="11">&amp; SYSTEM</text></g>`;
  }

  function cabeza(id, cara) {
    const copa = (x, lado) => en(x, 205, 1, R(-30, -56, 60, 112, 28, `url(#${id}a)`) + `<ellipse cx="${lado * 9}" rx="17" ry="40" fill="${AZUL_OSC}"/><ellipse cx="${lado * 10}" rx="13" ry="32" fill="none" stroke="${CIAN}" stroke-width="5"/>`);
    return L("M150 190C140 20 460 20 450 190", AZUL_OSC, 27) + copa(446, 1) + copa(154, -1)
      + P("M300 70C410 70 452 128 452 202C452 288 392 326 300 326C208 326 148 288 148 202C148 128 190 70 300 70Z", `url(#${id}b)`, `stroke="${BORDE}" stroke-width="2"`)
      + L("M243 78Q300 63 357 78", "#c3cee6", 3) + R(262, 72, 76, 20, 10, "#e3e9f6") + L("M172 150Q195 105 245 92", "#fff", 11, 'opacity=".9"')
      + P("M300 114C385 114 425 142 425 202C425 266 385 292 300 292C215 292 175 266 175 202C175 142 215 114 300 114Z", `url(#${id}v)`, 'stroke="#3a4a7d" stroke-width="5"')
      + L("M196 170Q206 136 250 129", "#fff", 8, 'opacity=".16"')
      + cara
      + L("M155 240C165 292 200 302 236 299", AZUL_OSC, 11) + R(228, 287, 36, 23, 11, `url(#${id}a)`);
  }

  const globo = (x, y, s) => en(x, y, 1, s);
  const efectos = {
    destellos: (t) => { const o = 0.65 + 0.35 * Math.sin(t * 8); return `<g opacity="${n(o)}">${L("M490 120L508 96M505 145L535 134M470 108L476 80", AMARILLO, 9)}</g>`; },
    innovar: (t) => globo(92, 78 + Math.sin(t * 2.4) * 5, C(0, 0, 40, AMARILLO, `opacity="${n(0.2 + 0.1 * Math.sin(t * 6))}"`) + C(0, -4, 25, AMARILLO) + R(-13, 18, 26, 16, 5, AZUL_OSC) + L("M0 -44V-56M30 -32L40 -41M-30 -32L-40 -41M39 -2H52M-39 -2H-52", AMARILLO, 6))
      + globo(512, 36 + Math.sin(t * 2) * 3, R(-80, -48, 160, 82, 30, AZUL) + P("M-46 26L-62 54L-14 32Z", AZUL) + `<g font-family="'Segoe UI',Arial,sans-serif" font-weight="800" font-size="19" text-anchor="middle"><text y="-13" fill="#fff">¡Sigamos</text><text y="13" fill="#7fe9ff" font-size="16">innovando juntos!</text></g>`),
    ondas: (t) => [0, 1, 2].map((i) => { const p = (t * 0.9 + i / 3) % 1; return L(`M${n(482 + p * 45)} ${n(178 - p * 26)}Q${n(500 + p * 58)} 205 ${n(482 + p * 45)} ${n(232 + p * 26)}`, "#12b5ff", 7, `opacity="${n(1 - p)}"`); }).join(""),
    grafico: (t) => globo(522, 255 + Math.sin(t * 2) * 5, R(-52, -48, 104, 84, 14, "#12b5ff", 'opacity=".92"') + P("M-16 36L-26 52L4 36Z", "#12b5ff") + R(-34, 6, 14, 18, 3, "#fff") + R(-12, -4, 14, 28, 3, "#fff") + R(10, -16, 14, 40, 3, "#fff") + L("M-36 -8L-10 -24L4 -18L32 -34M19 -35H33V-22", "#fff", 5)),
    foco: (t) => globo(505, 205 + Math.sin(t * 2.4) * 6, C(0, 0, 44, AMARILLO, `opacity="${n(0.2 + 0.1 * Math.sin(t * 6))}"`) + C(0, -4, 27, AMARILLO) + L("M-9 -6Q0 6 9 -6M-5 2V16M5 2V16", "#fff8d6", 3.5) + R(-14, 20, 28, 17, 5, AZUL_OSC) + L("M0 -48V-62M32 -34L44 -44M-32 -34L-44 -44M42 -2H57M-42 -2H-57", AMARILLO, 6)),
    pregunta: (t) => en(486, 100 + Math.sin(t * 3) * 6, 1.3, L("M-18 -18Q-16 -38 4 -38Q24 -36 20 -18Q17 -8 4 -2V10", "#12b5ff", 13) + C(4, 33, 8, "#12b5ff"), 8),
    corazones: (t) => [0, 1, 2].map((i) => { const p = (t * 0.55 + i / 3) % 1; return `<g opacity="${n(1 - p)}">${en(450 + i * 24 + Math.sin(p * 7) * 10, 160 - p * 140, 1 + p * 0.7, P(CORAZON, "#ff4f86"))}</g>`; }).join(""),
    exclamacion: (t) => en(490, 95, 1 + 0.08 * Math.sin(t * 12), L("M0 -36V4", "#12b5ff", 16) + C(0, 31, 9, "#12b5ff"), 14),
    lagrima: (t) => { const p = (t * 0.5) % 1; return `<g opacity="${n(Math.min(1, (1 - p) * 2))}">${en(368, 235 + p * 70, 1.8, P("M0 -9Q8 2 0 7Q-8 2 0 -9Z", CIAN))}</g>`; },
    enojo: (t) => en(465, 105, 1.3 + 0.15 * Math.sin(t * 12), L("M-18 -6Q-6 -6 -6 -18M6 -18Q6 -6 18 -6M18 6Q6 6 6 18M-6 18Q-6 6 -18 6", "#ff4a4a", 7)),
    mareo: (t) => [0, 1, 2].map((i) => { const a = t * 3.4 + (i * Math.PI * 2) / 3; return en(300 + Math.cos(a) * 130, 62 + Math.sin(a) * 28, 1.1 + Math.sin(a) * 0.25, P(CHISPA, AMARILLO), a * 40); }).join(""),
    anillo: (t) => en(490, 90, 1, `<circle r="30" fill="none" stroke="#cfdcf5" stroke-width="11"/><circle r="30" fill="none" stroke="${AZUL}" stroke-width="11" stroke-linecap="round" stroke-dasharray="62 190"/>`, t * 300),
    check: (t) => { const p = (t % 1.8) / 1.8; return en(488, 92, Math.min(1, p * 6 + 0.4), C(0, 0, 36, "#16b673") + L("M-17 1L-4 14L19 -12", "#fff", 10, `stroke-dasharray="60" stroke-dashoffset="${n(Math.max(0, 60 - p * 220))}"`)); },
    equis: (t) => en(488, 92, 1 + 0.07 * Math.sin(t * 14), C(0, 0, 34, "#e23b4e") + L("M-12 -12L12 12M12 -12L-12 12", "#fff", 10)),
    zzz: (t) => [0, 1, 2].map((i) => { const p = (t * 0.32 + i / 3) % 1; return `<g opacity="${n(Math.sin(p * Math.PI))}">${en(440 + p * 80, 140 - p * 120, 0.8 + p, L("M-11 -12H11L-11 12H11", "#12b5ff", 6))}</g>`; }).join(""),
    velocidad: (t) => [260, 330, 405, 480].map((y, i) => { const p = (t * 1.8 + i * 0.27) % 1; return L(`M${n(150 - p * 90)} ${y}h${60 + (i % 2) * 35}`, "#12b5ff", 8, `opacity="${n(Math.sin(p * Math.PI))}"`); }).join(""),
    propulsor: (t) => { const k = 1 + 0.18 * Math.sin(t * 30); return en(205, 600, k, P("M-4 -22Q-70 6 -118 48Q-52 44 22 -2Z", "#12b5ff", 'opacity=".75"') + P("M0 -16Q-36 2 -62 24Q-26 22 14 -4Z", "#d9fbff")); },
  };

  const props = {
    laptop: (id) => en(318, 428, 1, P("M-62 -66H78L66 18H-54Z", "#9aa3b8", 'stroke="#727c94" stroke-width="3"') + emblema(10, -26, 0.62, "#fff") + P("M-92 20H66L74 30H-84Q-94 28 -92 20Z", "#7d879e")),
    laptopFrente: (id) => en(300, 458, 1, R(-70, -52, 140, 92, 10, "#9aa3b8", 'stroke="#727c94" stroke-width="3"') + emblema(0, -8, 0.7, "#fff") + R(-82, 38, 164, 12, 6, "#7d879e")),
    laptopLado: () => en(448, 402, 1, P("M-46 -70H76L62 16H-56Z", "#9aa3b8", 'stroke="#727c94" stroke-width="3"') + emblema(10, -28, 0.7, "#fff") + P("M-100 14H64L70 25H-92Q-102 22 -100 14Z", "#7d879e")),
    tableta: () => en(300, 418, 1, R(-56, -42, 112, 80, 11, "#9aa3b8", 'stroke="#727c94" stroke-width="3"') + emblema(0, -2, 0.55, "#fff"), -5),
    megafono: (id, v) => en(v[2] + 8, v[3] - 22, 1, P("M-8 -14L66 -48V48L-8 16Z", `url(#${id}a)`) + `<ellipse cx="66" rx="15" ry="49" fill="#f4f6fd" stroke="${AZUL}" stroke-width="6"/>` + R(-30, -15, 26, 32, 9, "#f4f6fd") + L("M96 -42L112 -54M102 0H122M96 42L112 54", AMARILLO, 8), -14),
  };

  const barras = (id) => [[372, 596, 44], [420, 574, 66], [468, 540, 100], [516, 496, 144]].map(([x, y, h]) => R(x, y, 44, h, 4, `url(#${id}a)`) + R(x, y, 44, 9, 3, "#4aa0ff")).join("");

  let instancias = 0;

  class Motor {
    constructor(version = "cuerpo", { semilla = 7 } = {}) {
      this.version = VERSIONES[version] ? version : "cuerpo";
      this.id = "fr" + ++instancias;
      this.semilla = semilla;
      this.t = 0; this.v = {}; this.y = 0; this.vy = 0; this.sq = 0; this.sqv = 0;
      this.parpadeo = 2.2; this.gesto = 3; this.vistazo = [0, 0];
      this.objetivo = null; this.voz = null; this.estilo = "brillante"; this.micro = null; this.proximoMicro = 3;
      this.setEstado("reposo");
    }
    azar() { this.semilla = (this.semilla * 16807) % 2147483647; return this.semilla / 2147483647; }
    setEstado(nombre) {
      if (!ESTADOS[nombre]) nombre = "reposo";
      if (this.nombre === nombre) return;
      this.nombre = nombre; this.e = ESTADOS[nombre]; this.desde = this.t;
      this.proximoSalto = this.t + 0.15; this.sqv += 1;
      this.micro = null; this.proximoMicro = this.t + 2.5;
      if (this.e.brinco) this.vy = this.e.brinco;
    }
    mirar(x, y) { this.objetivo = x == null ? null : [x, y]; }
    resorte(clave, meta, dt, k = 150, d = 19) {
      const r = this.v[clave] || (this.v[clave] = [meta, 0]);
      r[1] += (k * (meta - r[0]) - d * r[1]) * dt;
      r[0] += r[1] * dt;
      return r[0];
    }
    paso(dt) {
      this.t += dt;
      const e = this.e, t = this.t;
      if (e.salto && t > this.proximoSalto && this.y <= 0) { this.vy = e.salto.v; this.proximoSalto = t + e.salto.cada; }
      if (this.y > 0 || this.vy > 0) {
        this.vy -= 1500 * dt; this.y += this.vy * dt;
        if (this.y <= 0) { this.sqv += Math.min(1.6, -this.vy / 300); this.y = 0; this.vy = 0; }
      }
      this.sqv += (-230 * this.sq - 15 * this.sqv) * dt; this.sq += this.sqv * dt;

      this.parpadeo -= dt;
      if (this.parpadeo < -0.15) this.parpadeo = this.azar() < 0.2 ? 0.2 : 2 + this.azar() * 3;
      this.gesto -= dt;
      if (this.gesto <= 0) { this.gesto = 1.6 + this.azar() * 2.6; this.vistazo = this.azar() < 0.45 ? [0, 0] : [(this.azar() - 0.5) * 22, (this.azar() - 0.5) * 10]; }
      let [mx, my] = e.vivo ? this.vistazo : e.mira;
      if (this.objetivo) {
        mx = Math.max(-17, Math.min(17, (this.objetivo[0] - 300) / 18));
        my = Math.max(-12, Math.min(12, (this.objetivo[1] - 200) / 22));
      }
      this.resorte("mx", mx, dt, 120, 17); this.resorte("my", my, dt, 120, 17);

      // Microgestos en reposo: guiño, risita, curiosidad, doble parpadeo
      if (e.vivo && t > this.proximoMicro) {
        const tipos = ["guino", "risita", "curioso", "parpadeos", "mirada"];
        const tipo = tipos[Math.floor(this.azar() * tipos.length)];
        this.micro = { tipo, hasta: t + (tipo === "parpadeos" ? 0.5 : 1.1) };
        this.proximoMicro = t + 3.5 + this.azar() * 3.5;
        if (tipo === "risita") this.sqv += 0.9;
        if (tipo === "mirada") this.vistazo = [this.azar() < 0.5 ? -17 : 17, 0];
      }
      if (this.micro && t > this.micro.hasta) this.micro = null;
      const micro = this.micro?.tipo;
      if (micro === "parpadeos") this.parpadeo = Math.sin((this.micro.hasta - t) * 25) > 0 ? -0.075 : 1;

      let nombres = e.ojos, bocaMeta = e.boca, cejas = CEJAS[this.nombre] || [0, 0, 0, 0, 0];
      if (micro === "guino") { nombres = ["normal", "feliz"]; bocaMeta = SONRISA; }
      if (micro === "risita") { nombres = ["feliz", "feliz"]; bocaMeta = SONRISA; }
      if (micro === "curioso") { nombres = ["normal", "grande"]; bocaMeta = [11, -6, 14]; cejas = CEJAS.curioso; }
      this.tipos = nombres;
      nombres.forEach((nombre, i) => OJOS[nombre].forEach((v, j) => this.resorte(`o${i}${j}`, v, dt, 380, 27)));
      cejas.forEach((v, i) => this.resorte("cj" + i, v, dt, 260, 22));
      this.resorte("rubor", RUBOR[this.nombre] || 0, dt, 60, 15);
      this.resorte("pupila", (PUPILA[this.nombre] || 1) + (micro === "curioso" ? 0.15 : 0), dt, 120, 14);

      const boca = [...bocaMeta];
      if (e.rie) boca[2] += Math.sin(t * 17) * 12;
      if (e.habla) boca[2] = boca[1] + 4 + (this.voz ?? Math.max(0, 0.55 + 0.45 * Math.sin(t * 13) * Math.sin(t * 5.3))) * 36;
      boca.forEach((v, i) => this.resorte("b" + i, v, dt, 300, 26));

      for (const k of ["bi", "bd", "pi", "pd"]) {
        const meta = [...e[k]];
        const o = e.onda?.[k]; // [codoX, codoY, manoX, manoY, giro, frecuencia]
        if (o) { const s = Math.sin(t * o[5]); for (let i = 0; i < 5; i++) meta[i] += s * o[i]; }
        if (e.tecleo && k[0] === "b") meta[3] += Math.max(0, Math.sin(t * 15 + (k === "bi" ? 0 : Math.PI))) * -10;
        if (e.corre) { const s = Math.sin(t * 13 + (k === "bi" || k === "pd" ? 0 : Math.PI)); meta[2] += s * 20; meta[3] -= Math.abs(s) * 14; }
        meta.forEach((v, i) => this.resorte(k + i, v, dt));
      }

      const r = e.rapidez;
      let giro = e.cuerpo, dx = 0, cab = e.cabeza + (e.vivo ? this.vistazo[0] * 0.15 : 0) + (micro === "curioso" ? 10 : 0);
      if (e.rie) cab += Math.sin(t * 17) * 2.5;
      if (e.balanceo) { giro += Math.sin(t * e.balanceo[1]) * e.balanceo[0] * 0.5; cab += Math.sin(t * e.balanceo[1] + 1) * e.balanceo[0]; }
      if (e.sacude) { const dur = (t - this.desde) % 2.2; if (dur < 1) cab += Math.sin(dur * 26) * 11 * (1 - dur); }
      if (this.objetivo) cab += (this.objetivo[0] - 300) / 70;
      this.resorte("giro", giro, dt, 80, 13);
      this.resorte("cab", Math.max(-16, Math.min(16, cab)), dt, 100, 12);
      this.resorte("dx", dx, dt, 200, 22);
      this.resorte("alto", e.alto + Math.sin(t * 2.2 * r) * (e.flota ? 12 : 3.5), dt, 60, 13);
      this.resorte("capa", e.capa, dt, 40, 10);
    }

    svg({ ancho, sombra = true, titulo, decorativo = false } = {}) {
      const e = this.e, t = this.t - this.desde, id = this.id, v = (k) => this.v[k]?.[0] ?? 0;
      const soloCabeza = this.version === "cabeza";
      const vec = (k) => [0, 1, 2, 3, 4].map((i) => v(k + i));
      const bi = vec("bi"), bd = vec("bd"), pi = vec("pi"), pd = vec("pd");
      const alto = v("alto"), giro = v("giro");
      const sq = Math.max(-0.1, Math.min(0.1, this.sq * 0.25));

      const mx = v("mx"), my = v("my");
      const sy = this.parpadeo < 0 ? Math.min(1, Math.abs(this.parpadeo + 0.075) / 0.075) : 1;
      const [w, arriba, abajo] = [v("b0"), v("b1"), v("b2")], bx = 300 + mx, by = 238 + my;
      const dBoca = `M${n(bx - w)} ${n(by)}C${n(bx - w * 0.5)} ${n(by + arriba)} ${n(bx + w * 0.5)} ${n(by + arriba)} ${n(bx + w)} ${n(by)}C${n(bx + w * 0.7)} ${n(by + abajo)} ${n(bx - w * 0.7)} ${n(by + abajo)} ${n(bx - w)} ${n(by)}Z`;
      const tipos = this.tipos || e.ojos;
      const ojoN = (i) => ojo(tipos[i], [0, 1, 2, 3].map((j) => v(`o${i}${j}`)), (i ? 356 : 244) + mx, 192 + my, sy, t, i ? -1 : 1, { id, estilo: this.estilo, gx: mx, gy: my, pupila: v("pupila") || 1 });
      const op = Math.max(0, Math.min(1, v("cj0")));
      const ceja = (i) => { const x = (i ? 356 : 244) + mx, y = 141 + my + v("cj" + (1 + i * 2)), g = v("cj" + (2 + i * 2)) * (i ? -1 : 1); return `<g transform="rotate(${n(g)} ${n(x)} ${n(y)})">${L(`M${n(x - 19)} ${n(y + 3)}Q${n(x)} ${n(y - 6)} ${n(x + 19)} ${n(y + 3)}`, CIAN, 8)}</g>`; };
      const rubor = Math.max(0, v("rubor"));
      const mejilla = (x) => [[27, 14, 0.14], [19, 10, 0.2], [11, 6, 0.34]].map(([rx, ry, a]) => `<ellipse cx="${n(x + mx)}" cy="${n(235 + my)}" rx="${rx}" ry="${ry}" fill="#ff5c9a" opacity="${n(a * rubor)}"/>`).join("");
      const lengua = abajo - arriba > 24 ? P(`M${n(bx - w * 0.5)} ${n(by + abajo * 0.62)}Q${n(bx)} ${n(by + abajo * 0.3)} ${n(bx + w * 0.5)} ${n(by + abajo * 0.62)}Q${n(bx)} ${n(by + abajo * 0.85)} ${n(bx - w * 0.5)} ${n(by + abajo * 0.62)}Z`, "#0b8fc4") : "";
      const cara = (rubor > 0.02 ? mejilla(208) + mejilla(392) : "")
        + (op > 0.02 ? `<g opacity="${n(op)}">${ceja(0)}${ceja(1)}</g>` : "")
        + ojoN(0) + ojoN(1)
        + L(dBoca, CIAN, 15, 'opacity=".2"') + P(dBoca, CIAN, `stroke="${CIAN}" stroke-width="7" stroke-linejoin="round"`) + lengua;

      const fx = soloCabeza && e.fx === "innovar" ? "destellos" : e.fx;
      const cab = `<g transform="rotate(${n(v("cab"))} 300 310)">${cabeza(id, cara)}</g>`;
      let escena, suelo = "";
      if (soloCabeza) {
        const dy = alto - e.alto + Math.min(14, e.alto) - this.y * 0.22;
        escena = `<g transform="translate(${n(300 + v("dx"))} ${n(200 + dy)}) scale(${n(1 + sq)} ${n(1 - sq)}) translate(-300 -200)">${cab}</g>`;
        if (sombra) suelo = `<ellipse cx="300" cy="347" rx="${n(110 - this.y * 0.12)}" ry="9" fill="${TINTA}" opacity=".12"/>`;
      } else {
        const baja = alto - this.y * 0.45;
        // Los pies se quedan en el suelo; la cadera sube y baja con el cuerpo
        const pies = (p) => [p[0], p[1] + baja * 0.4 - (this.y * 0.2), p[2], p[3] - this.y * 0.45 + (e.flota ? baja : 0), p[4]];
        const arr = `translate(0 ${n(baja)})`;
        const enfrente = (k) => e.frente?.includes(k);
        const manoI = mano(e.mi, bi[2], bi[3], bi[4], 1, id), manoD = mano(e.md, bd[2], bd[3], bd[4], -1, id);
        const brazoI = brazo([240, 365], bi, id), brazoD = brazo([360, 365], bd, id);
        const prop = e.prop ? props[e.prop](id, bd) : "";
        const piernas = pierna([270, 478 + baja], pies(pi), id) + pierna([330, 478 + baja], pies(pd), id);
        escena = (e.fondo === "barras" ? barras(id) : "")
          + `<g transform="rotate(${n(giro)} 300 440)"><g transform="${arr}">${capa(v("capa"), this.t, id)}</g>`
          + piernas
          + `<g transform="${arr}">${enfrente("i") ? "" : brazoI}${enfrente("d") ? "" : brazoD}${torso(id)}${cab}`
          + `${enfrente("i") ? brazoI : ""}${enfrente("d") ? brazoD : ""}${prop}${manoI}${manoD}</g></g>`;
        if (sombra) suelo = `<ellipse cx="300" cy="618" rx="${n(150 * Math.max(0.5, 1 - this.y / 300))}" ry="11" fill="${TINTA}" opacity=".12"/>`;
      }

      const [vx, vyb, vw, vh] = LIENZO[this.version];
      const tam = ancho ? ` width="${ancho}" height="${n((ancho * vh) / vw)}"` : "";
      const acc = decorativo ? 'aria-hidden="true"' : `role="img" aria-label="${titulo || `Fepi: ${e.nombre}`}"`;
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vyb} ${vw} ${vh}"${tam} ${acc} style="display:block;max-width:100%;height:auto">${defs(id)}${suelo}${escena}${fx ? (soloCabeza && (fx === "grafico" || fx === "foco") ? `<g transform="translate(-46 -125)">${efectos[fx](t)}</g>` : efectos[fx](t)) : ""}</svg>`;
    }
  }

  function pose(version, estado, opciones = {}) {
    const m = new Motor(version);
    if (opciones.estilo) m.estilo = opciones.estilo;
    m.setEstado(estado);
    m.e = { ...m.e, salto: null };
    m.vy = 0;
    for (let i = 0; i < 90; i++) { m.paso(1 / 60); m.parpadeo = 2; }
    return m.svg(opciones);
  }

  const POR_DEFECTO = { version: "cuerpo", estado: "reposo", tamano: 320, sombra: true, juego: false, voz: null };
  const ahora = () => performance.now() / 1000;

  /** Anima a Fepi dentro de un elemento. Con `juego`, sigue el cursor y reacciona a clics. */
  function montar(el, inicial = {}) {
    let op = { ...POR_DEFECTO, ...inicial };
    let motor, raf = 0, ultimo = 0, visible = true, observador;
    const r = { reaccion: null, encima: 0, clics: [], puntero: null, movido: ahora(), roce: 0, antes: null, fijo: null };
    const quieto = matchMedia("(prefers-reduced-motion: reduce)");
    const opSvg = () => ({ ancho: op.tamano, sombra: op.sombra, estilo: op.estilo });

    function bucle(ms) {
      raf = requestAnimationFrame(bucle);
      const t = ms / 1000;
      if (!visible || t - ultimo < 1 / 32) return;
      const dt = Math.min(1 / 15, t - ultimo || 1 / 30);
      ultimo = t;
      let estado = op.estado;
      if (r.reaccion && ahora() < r.reaccion.hasta) estado = r.reaccion.n;
      else if (op.juego && op.estado === "reposo") {
        if (r.encima) estado = ahora() - r.encima > 1.8 ? "amor" : "saludo";
        else if (ahora() - r.movido > 14) estado = "durmiendo";
        else if (ahora() - r.movido > 11) estado = "bostezo";
      }
      motor.setEstado(estado);
      r.roce *= 0.93;
      const mira = r.fijo && ahora() < r.fijo.hasta ? r.fijo : null;
      if (mira) {
        const c = el.getBoundingClientRect(), [vx, vy, vw, vh] = LIENZO[motor.version];
        motor.mirar(vx + ((mira.x - c.left) / c.width) * vw, vy + ((mira.y - c.top) / c.height) * vh);
      } else if (op.juego && r.puntero && ahora() - r.movido < 4 && ["reposo", "saludo", "hablando", "sorpresa", "escuchando", "timido"].includes(estado)) {
        const c = el.getBoundingClientRect(), [vx, vy, vw, vh] = LIENZO[motor.version];
        motor.mirar(vx + ((r.puntero.x - c.left) / c.width) * vw, vy + ((r.puntero.y - c.top) / c.height) * vh);
      } else motor.mirar(null);
      motor.voz = op.voz;
      motor.estilo = op.estilo || "brillante";
      motor.paso(dt / 2); motor.paso(dt / 2);
      el.innerHTML = motor.svg(opSvg());
    }
    function arrancar() {
      cancelAnimationFrame(raf);
      if (quieto.matches) { el.innerHTML = pose(op.version, op.estado, opSvg()); return; }
      motor = new Motor(op.version, { semilla: 1 + Math.floor(Math.random() * 1e6) });
      motor.setEstado(op.estado);
      ultimo = 0;
      el.innerHTML = motor.svg(opSvg());
      raf = requestAnimationFrame(bucle);
    }

    const limpiar = [];
    const oir = (obj, ev, f) => { obj.addEventListener(ev, f); limpiar.push(() => obj.removeEventListener(ev, f)); };
    oir(window, "pointermove", (ev) => {
      if (!op.juego) return;
      if (motor?.nombre === "durmiendo" && op.estado === "reposo") r.reaccion = { n: "sorpresa", hasta: ahora() + 0.9 };
      r.puntero = { x: ev.clientX, y: ev.clientY };
      r.movido = ahora();
    });
    oir(el, "pointerenter", () => { if (op.juego) r.encima = ahora(); });
    oir(el, "pointerleave", () => { r.encima = 0; r.antes = null; });
    // Caricia: ir y venir con el cursor encima
    oir(el, "pointermove", (ev) => {
      if (!op.juego) return;
      if (r.antes) r.roce += Math.hypot(ev.clientX - r.antes[0], ev.clientY - r.antes[1]);
      r.antes = [ev.clientX, ev.clientY];
      if (r.roce > 900) { r.reaccion = { n: "timido", hasta: ahora() + 1.8 }; r.roce = 450; }
    });
    oir(el, "pointerdown", () => { if (op.juego && motor) motor.sqv += 2.6; });
    oir(el, "pointerup", () => {
      if (!op.juego || (r.reaccion?.n === "mareado" && ahora() < r.reaccion.hasta)) return;
      const t = ahora();
      r.movido = t;
      r.clics = [...r.clics.filter((c) => t - c < 1.7), t];
      // un clic sorprende, dos lo molestan, tres lo marean
      const [nombre, dura] = r.clics.length >= 3 ? ["mareado", 3.2] : r.clics.length === 2 ? ["molesto", 1.8] : ["sorpresa", 0.9];
      if (r.clics.length >= 3) r.clics = [];
      r.reaccion = { n: nombre, hasta: t + dura };
    });
    if (typeof IntersectionObserver === "function") {
      observador = new IntersectionObserver(([x]) => { visible = !!x?.isIntersecting; });
      observador.observe(el);
    }
    quieto.addEventListener("change", arrancar);
    limpiar.push(() => quieto.removeEventListener("change", arrancar));
    arrancar();

    return {
      /** Mira un punto de la ventana durante un momento (por ejemplo, donde se escribe). */
      mirar(x, y, ms = 1500) { r.fijo = { x, y, hasta: ahora() + ms / 1000 }; r.movido = ahora(); },
      actualizar(nuevo) {
        const rehacer = ["version", "tamano", "sombra"].some((k) => k in nuevo && nuevo[k] !== op[k]);
        op = { ...op, ...nuevo };
        if ("estado" in nuevo) r.reaccion = null;
        if (rehacer || quieto.matches) arrancar();
      },
      destruir() { cancelAnimationFrame(raf); observador?.disconnect(); limpiar.forEach((f) => f()); },
    };
  }

  globalThis.FepiRobot = { ESTADOS, VERSIONES, ESTILOS_OJOS, Motor, pose, montar };

  if (globalThis.customElements && !customElements.get("fepi-robot")) {
    customElements.define("fepi-robot", class extends HTMLElement {
      static observedAttributes = ["version", "estado", "tamano", "juego", "ojos"];
      opciones() {
        return { version: this.getAttribute("version") || "cuerpo", estado: this.getAttribute("estado") || "reposo", tamano: Number(this.getAttribute("tamano")) || 320, juego: this.hasAttribute("juego"), estilo: this.getAttribute("ojos") || "brillante" };
      }
      connectedCallback() { this.style.display = "inline-block"; this.control = montar(this, this.opciones()); }
      disconnectedCallback() { this.control?.destruir(); this.control = null; }
      attributeChangedCallback() { this.control?.actualizar(this.opciones()); }
    });
  }
})();
