import Link from 'next/link';
import { ArrowRight, ClipboardList, Cpu, Fan, Gauge, Handshake, HardDrive, MapPin, MemoryStick, MessageCircle, MonitorPlay, MousePointerClick, PackageCheck, PlugZap, ShieldCheck, Wrench } from 'lucide-react';
import Reveal from '@/components/Reveal';
import Faq from '@/components/Faq';
import { waUrl } from '@/lib/contacto';
import { CASOS } from '@/lib/contenido';
import { getPagina, lineas as porLinea } from '@/lib/cms';
import { CDN_PC, EQUIPOS } from '@/lib/equipos';

const DESTACADOS = ['Turing5 2° Gen Ultra', 'Turing7 14° Gen', 'Turing7 WS Ultra', 'Turing9 WS Ultra']
  .map((m) => EQUIPOS.find((e) => e.modelo.includes(m)))
  .filter((e): e is (typeof EQUIPOS)[number] => !!e);

const ICONO_PUNTO = [Wrench, Handshake, ShieldCheck];
const ICONO_PASO = [MousePointerClick, MessageCircle, PackageCheck];
// Icono por grupo de configuración (por posición; si el dashboard agrega grupos, repite el último).
const ICONO_GRUPO = [Cpu, MemoryStick, Fan, HardDrive, MonitorPlay, PlugZap];
const SELLOS_80 = [
  { t: 'Platinum', c: 'from-slate-200 to-slate-400 text-slate-900' },
  { t: 'Gold', c: 'from-amber-300 to-amber-500 text-amber-950' },
  { t: 'Bronze', c: 'from-orange-400 to-amber-800 text-orange-50' },
];

/** Recuadro de nota del brochure: icono, título y texto entre una línea vertical. */
function Nota({ titulo, texto }: { titulo: string; texto: string }) {
  if (!titulo && !texto) return null;
  return (
    <div data-r className="vidrio mt-10 flex max-w-2xl items-center gap-5 rounded-2xl p-5">
      <Gauge size={34} className="shrink-0 text-claro" aria-hidden />
      <span className="h-12 w-px shrink-0 bg-claro/40" aria-hidden />
      <p className="text-sm"><b className="block font-display text-base text-white">{titulo}</b><span className="text-slate-300">{texto}</span></p>
    </div>
  );
}

/** Título de sección con la parte de brillo (estilo brochure: cursiva y mayúsculas). */
const Titulo = ({ t, a, className = '' }: { t: string; a: string; className?: string }) => (
  <h2 data-r className={`titulo-b font-display text-3xl font-bold md:text-5xl ${className}`}>
    {t} <span className="titulo-neon">{a}</span>
  </h2>
);

export default async function Home() {
  const c = await getPagina('inicio');
  const { hero, organizaciones: aliado, lineas, energia, enfriamiento, configuraciones, destacados, pasos, respaldo, cierre } = c;
  return (
    <main id="contenido">
      {/* PORTADA */}
      <section className="tema-oscuro relative isolate flex min-h-[100svh] items-center overflow-hidden pt-16">
        <div className="absolute inset-0 -z-20 bg-cover bg-center opacity-70" style={{ backgroundImage: 'url(/brand/fondo-red.jpg)' }} />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-bg via-bg/75 to-bg/20" />
        <div className="marco pointer-events-none absolute inset-4 -z-10 hidden md:block" aria-hidden />
        <div className="mx-auto grid w-full max-w-7xl items-center gap-10 px-5 py-12 lg:grid-cols-[1.15fr_1fr]">
          <div className="min-w-0">
            <p style={{ ['--i' as string]: 0 }} className="entra mb-5 inline-block border border-claro/40 px-4 py-1 font-display text-xs tracking-[0.3em] text-claro">{hero.etiqueta}</p>
            <h1 style={{ ['--i' as string]: 1 }} className="entra titulo-b font-display text-[2.35rem] font-bold leading-[1.05] text-white sm:text-5xl md:text-7xl">
              {hero.titulo} <span className="titulo-neon">{hero.acento}</span> {hero.cierre}
            </h1>
            <p style={{ ['--i' as string]: 2 }} className="entra mt-6 max-w-xl text-xl text-slate-300">{hero.texto}</p>
            <div style={{ ['--i' as string]: 3 }} className="entra mt-9 flex flex-wrap gap-4">
              <Link href="/equipos" className="btn-neon inline-flex items-center gap-2 rounded-full px-8 py-4 font-display text-sm">VER EQUIPOS <ArrowRight size={18} /></Link>
              <Link href="/cotizar" className="btn-borde inline-flex items-center gap-2 rounded-full px-8 py-4 font-display text-sm"><ClipboardList size={18} /> SOLICITAR COTIZACIÓN</Link>
            </div>
          </div>
          <div style={{ ['--i' as string]: 2 }} className="entra relative mx-auto w-full max-w-md">
            <div className="absolute -inset-8 -z-10 rounded-full bg-cyan/25 blur-[90px]" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/config-pc.jpg" alt="Equipo Quamtu armado, con tarjeta de video GeForce RTX y refrigeración" width={500} height={680} fetchPriority="high" className="vidrio h-auto w-full rounded-2xl p-2" />
          </div>
        </div>
      </section>

      {/* EL ALIADO TECNOLÓGICO: puntos clave */}
      <section id="organizaciones" className="tema-oscuro relative isolate scroll-mt-16 overflow-hidden py-24">
        <div className="absolute inset-0 -z-20 bg-cover bg-center opacity-45" style={{ backgroundImage: 'url(/brand/datacenter.webp)' }} />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-bg via-bg/70 to-bg" />
        <Reveal className="mx-auto max-w-6xl px-5">
          <Titulo t={aliado.titulo} a={aliado.acento} className="text-center" />
          <p data-r className="mx-auto mt-6 max-w-4xl text-center text-lg text-slate-300">{aliado.texto}</p>
          <h3 data-r className="titulo-b mt-14 text-center font-display text-2xl font-bold text-white md:text-4xl">“<span className="titulo-neon">Puntos</span> clave”</h3>
          <ul className="mx-auto mt-8 grid max-w-5xl gap-4">
            {aliado.items.map((p, i) => {
              const Icono = ICONO_PUNTO[i % ICONO_PUNTO.length];
              return (
                <li key={p.t} data-r className="punto grid py-3 md:grid-cols-[minmax(0,20rem)_1fr] md:gap-3 md:py-0">
                  <span className="vidrio flex items-center gap-3 rounded-xl px-5 py-4 font-display text-lg font-bold italic text-white"><Icono size={20} className="shrink-0 text-claro" aria-hidden />{p.t}</span>
                  <span className="vidrio flex items-center rounded-xl px-5 py-4 text-lg text-slate-200">{p.d}</span>
                </li>
              );
            })}
          </ul>
          <div className="flex justify-center"><Nota titulo={aliado.socioTitulo} texto={aliado.socioTexto} /></div>
        </Reveal>
      </section>

      {/* LÍNEAS TURING */}
      <section id="lineas" className="relative scroll-mt-16 overflow-hidden py-24">
        <Reveal className="mx-auto grid max-w-7xl items-center gap-12 px-5 lg:grid-cols-[1.2fr_1fr] lg:gap-20">
          <div>
            <Titulo t={lineas.titulo} a={lineas.acento} />
            <div className="mt-10 grid gap-5">
              {lineas.items.map((l) => (
                <article key={l.t} data-r className="hud rounded-xl p-6">
                  <h3 className="font-display text-2xl font-bold text-white"><span className="text-claro">Línea</span> {l.t} <span className="text-base font-normal normal-case text-slate-400">({l.s})</span></h3>
                  <p className="mt-3 text-lg text-slate-300">{l.d}</p>
                </article>
              ))}
            </div>
            <Nota titulo={lineas.notaTitulo} texto={lineas.notaTexto} />
          </div>
          <figure data-r className="relative mx-auto w-full max-w-sm">
            <div className="absolute -inset-10 -z-10 rounded-full bg-cyan/15 blur-[90px]" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/gabinete-turing.jpg" alt="Gabinete Quamtu de la línea Turing con frente de rejilla" width={390} height={620} loading="lazy" className="h-auto w-full rounded-xl border border-line" />
          </figure>
        </Reveal>
      </section>

      {/* 80 PLUS */}
      <section className="tema-oscuro relative isolate overflow-hidden py-24">
        <div className="absolute inset-0 -z-10 bg-gradient-to-br from-panel via-bg to-bg" />
        <Reveal className="mx-auto grid max-w-7xl items-center gap-12 px-5 lg:grid-cols-2 lg:gap-20">
          <div data-r className="relative mx-auto w-full max-w-xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/interior-rtx.jpg" alt="Interior de un equipo Quamtu con refrigeración líquida y tarjeta GeForce RTX" width={620} height={650} loading="lazy" className="vidrio h-auto w-full rounded-2xl p-2" />
          </div>
          <div>
            <h2 data-r className="titulo-b font-display text-3xl font-bold md:text-4xl">{energia.titulo} <span className="titulo-neon">{energia.acento}</span></h2>
            <ul data-r className="mt-10 flex flex-wrap gap-4" aria-label="Certificaciones 80 Plus">
              {SELLOS_80.map((s) => (
                <li key={s.t} className={`grid h-32 w-24 place-items-center rounded-2xl border-4 border-white/80 bg-gradient-to-b ${s.c} text-center shadow-[0_10px_30px_rgba(0,0,0,.45)] transition-transform duration-300 hover:-translate-y-1.5`}>
                  <span className="font-display leading-none"><b className="block text-4xl">80</b><b className="block text-lg">PLUS</b><span className="mt-1 block text-[11px] font-bold uppercase tracking-wider">{s.t}</span></span>
                </li>
              ))}
            </ul>
            <Nota titulo={energia.notaTitulo} texto={energia.notaTexto} />
          </div>
        </Reveal>
      </section>

      {/* ENFRIAMIENTO */}
      <section className="py-24">
        <Reveal className="mx-auto max-w-7xl px-5">
          <Titulo t={enfriamiento.titulo} a={enfriamiento.acento} />
          <p data-r className="mt-5 max-w-3xl text-lg text-slate-300">{enfriamiento.texto}</p>
          <div className="mt-12 grid items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
            <div data-r className="relative mx-auto w-full max-w-md">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/gabinete-fans.jpg" alt="Gabinete Quamtu con flujo de aire optimizado y tres ventiladores" width={480} height={650} loading="lazy" className="h-auto w-full rounded-2xl border border-line" />
            </div>
            <ul className="grid gap-5">
              {enfriamiento.items.map((it, i) => (
                <li key={it.t} data-r className="hud grid items-center gap-5 rounded-xl p-5 sm:grid-cols-[9rem_1fr]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={i % 2 ? '/brand/mantenimiento.webp' : '/brand/config-pc.jpg'} alt="" width={526} height={352} loading="lazy" className="h-28 w-full rounded-lg object-cover" />
                  <p><b className="block font-display text-lg text-white">{it.t}</b><span className="text-slate-300">{it.d}</span></p>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </section>

      {/* CONFIGURACIONES */}
      <section id="configuraciones" className="tema-oscuro relative isolate scroll-mt-16 overflow-hidden py-24">
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-bg via-panel to-bg" />
        <div className="marco pointer-events-none absolute inset-4 -z-10 hidden md:block" aria-hidden />
        <Reveal className="mx-auto max-w-7xl px-5">
          <Titulo t={configuraciones.titulo} a={configuraciones.acento} className="text-center" />
          <p data-r className="mx-auto mt-5 max-w-3xl text-center text-lg text-slate-300">{configuraciones.texto}</p>
          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {configuraciones.grupos.map((g, i) => {
              const Icono = ICONO_GRUPO[Math.min(i, ICONO_GRUPO.length - 1)];
              return (
                <li key={g.t} data-r className="vidrio rounded-2xl p-6">
                  <h3 className="flex items-center gap-3 font-display text-base font-bold text-white"><Icono size={20} className="text-claro" aria-hidden />{g.t}</h3>
                  <ul className="mt-3 space-y-1.5 text-slate-300">
                    {porLinea(g.d).map((o) => <li key={o} className="flex gap-2"><span className="mt-2.5 h-1 w-3 shrink-0 bg-claro/70" aria-hidden />{o}</li>)}
                  </ul>
                </li>
              );
            })}
          </ul>
          <div data-r className="mt-10 text-center">
            <Link href="/cotizar" className="btn-neon inline-flex items-center gap-2 rounded-full px-8 py-4 font-display text-sm"><ClipboardList size={18} /> COTIZAR MI CONFIGURACIÓN</Link>
          </div>
        </Reveal>
      </section>

      {/* EQUIPOS DESTACADOS (sin precio: se cotiza) */}
      <section className="py-24">
        <Reveal className="mx-auto max-w-7xl px-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <Titulo t={destacados.titulo} a={destacados.acento} />
            <Link data-r href="/equipos" className="btn-borde inline-flex items-center gap-2 rounded-full px-6 py-3 font-display text-xs">VER TODOS LOS EQUIPOS <ArrowRight size={15} /></Link>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {DESTACADOS.map((e) => (
              <Link key={e.codigo} data-r href={`/cotizar?equipo=${encodeURIComponent(e.codigo)}`} className="hud group flex flex-col overflow-hidden rounded-xl transition hover:-translate-y-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={CDN_PC + e.imagen} alt={`${e.modelo} ${e.codigo}`} loading="lazy" width={480} height={360} className="h-44 w-full bg-white object-contain p-3" />
                <div className="flex flex-1 flex-col p-5">
                  <span className="font-display text-xs tracking-[0.2em] text-claro">{e.tipo.toUpperCase()}</span>
                  <h3 className="mt-1 font-display text-base font-bold normal-case text-white">{e.modelo}</h3>
                  <p className="mt-1 flex-1 text-sm text-slate-400">{e.cpu} · {e.ram} · {e.almacenamiento}</p>
                  <p className="mt-4 font-display text-sm font-bold text-claro">COTIZAR →</p>
                </div>
              </Link>
            ))}
          </div>
        </Reveal>
      </section>

      {/* CÓMO COTIZAR */}
      <section className="bg-panel/50 py-20">
        <Reveal className="mx-auto max-w-7xl px-5">
          <Titulo t={pasos.titulo} a={pasos.acento} />
          <ol className="relative mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
            <span aria-hidden className="absolute left-[1.35rem] top-6 hidden h-px w-[calc(100%-5rem)] bg-gradient-to-r from-claro/70 via-claro/30 to-transparent md:block" />
            {pasos.items.map((p, i) => {
              const Icono = ICONO_PASO[i % ICONO_PASO.length];
              return (
                <li key={p.t} data-r className="group relative flex gap-5 md:block">
                  <span className="relative z-10 grid h-11 w-11 shrink-0 place-items-center rounded-full border border-claro bg-bg text-claro transition-all duration-300 group-hover:scale-125 group-hover:bg-claro/20"><Icono size={20} /></span>
                  <div className="md:mt-6">
                    <h3 className="font-display text-xl font-bold">{p.t}</h3>
                    <p className="mt-2 max-w-sm text-slate-300">{p.d}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </Reveal>
      </section>

      {/* RESPALDO Y CASOS DE ÉXITO */}
      <section id="respaldo" className="tema-oscuro relative isolate scroll-mt-16 overflow-hidden py-24">
        <div className="absolute inset-0 -z-20 bg-cover bg-center opacity-50" style={{ backgroundImage: 'url(/brand/respaldo.webp)' }} />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-bg via-bg/80 to-bg/60" />
        <Reveal className="mx-auto grid max-w-7xl items-center gap-12 px-5 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
          <div>
            <Titulo t={respaldo.titulo} a={respaldo.acento} />
            <p data-r className="vidrio mt-8 rounded-2xl p-6 text-lg text-slate-200">{respaldo.texto}</p>
            <a data-r href={waUrl('Hola Quamtu, necesito soporte para mi equipo.')} target="_blank" rel="noreferrer" className="btn-borde mt-8 inline-flex items-center gap-2 rounded-full px-7 py-3.5 font-display text-sm"><MessageCircle size={18} /> ESCRIBIR A SOPORTE</a>
          </div>
          <div data-r className="vidrio rounded-[2rem] p-6 sm:p-8">
            <h3 className="titulo-b text-center font-display text-2xl font-bold text-white md:text-3xl">{respaldo.casosTitulo}</h3>
            <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3">
              {CASOS.map((k) => (
                <li key={k.f} className="group flex flex-col items-center text-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/clientes/${k.f}.webp`} alt={`Logo de ${k.n}`} width={180} height={180} loading="lazy" className="h-24 w-24 rounded-full ring-2 ring-claro/30 transition-all duration-300 group-hover:scale-110 group-hover:ring-claro sm:h-28 sm:w-28" />
                  <span className="mt-3 text-xs leading-snug text-slate-300">{k.n}</span>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </section>

      {/* PREGUNTAS FRECUENTES */}
      <section id="faq" className="mx-auto max-w-7xl px-5 py-24">
        <Reveal>
          <Titulo t="Preguntas" a="frecuentes" className="text-center" />
          <div data-r><Faq /></div>
        </Reveal>
      </section>

      {/* CIERRE: contacto del brochure */}
      <section id="contacto" className="tema-oscuro relative isolate scroll-mt-16 overflow-hidden py-24">
        <div className="absolute inset-0 -z-20 bg-cover bg-center opacity-60" style={{ backgroundImage: 'url(/brand/fondo-red.jpg)' }} />
        <div className="absolute inset-0 -z-10 bg-bg/60" />
        <div className="marco pointer-events-none absolute inset-4 -z-10 hidden md:block" aria-hidden />
        <Reveal className="mx-auto grid max-w-7xl items-center gap-10 px-5 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img data-r src="/brand/logo-blanco.png" alt="Quamtu" width={280} height={74} loading="lazy" className="h-14 w-auto" />
            <p data-r className="vidrio mt-8 flex max-w-md items-start gap-3 rounded-2xl p-5 text-lg text-slate-200">
              <MapPin size={22} className="mt-1 shrink-0 text-claro" aria-hidden />
              <span><b className="block font-display text-white">Ubicación central</b>{cierre.ubicacion}<br /><b className="font-display text-white">Web:</b> www.quamtu.com</span>
            </p>
          </div>
          <div>
            <Titulo t={cierre.titulo} a={cierre.acento} />
            <p data-r className="mt-5 max-w-lg text-lg text-slate-300">{cierre.texto}</p>
            <div data-r className="mt-8 flex flex-wrap gap-3">
              <Link href="/cotizar" className="btn-neon inline-flex items-center gap-2 rounded-full px-8 py-4 font-display text-sm"><ClipboardList size={18} /> SOLICITAR COTIZACIÓN</Link>
              <a href={waUrl('Hola Quamtu, quiero una cotización personalizada.')} target="_blank" rel="noreferrer" className="btn-borde inline-flex items-center gap-2 rounded-full px-8 py-4 font-display text-sm"><MessageCircle size={18} /> WHATSAPP</a>
            </div>
          </div>
        </Reveal>
      </section>
    </main>
  );
}
