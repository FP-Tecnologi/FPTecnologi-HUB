// Modelo B «Catálogo»: titular corto y equipos a la vista, separados por línea.
import Link from 'next/link';
import { Cpu, Fan, HardDrive, MemoryStick, MonitorPlay, PlugZap } from 'lucide-react';
import Faq from '@/components/Faq';
import { Botones, Lienzo, cotizar } from '@/components/modelos/Base';
import { getPagina, lineas } from '@/lib/cms';
import { CDN_PC, EQUIPOS, type Equipo } from '@/lib/equipos';

const ICONOS = [Cpu, MemoryStick, Fan, HardDrive, MonitorPlay, PlugZap];
const h2 = 'font-display text-2xl font-bold normal-case text-[#385cad] md:text-3xl';
// Un equipo por nombre de modelo, para no repetir variantes casi iguales.
const distintos = (tipo: string) => [...new Map(EQUIPOS.filter((e) => e.tipo === tipo).map((e) => [e.modelo, e])).values()].slice(0, 4);

function Fila({ titulo, nota, lista }: { titulo: string; nota: string; lista: Equipo[] }) {
  return (
    <section className="mx-auto max-w-7xl px-5 pt-14">
      <div className="flex flex-wrap items-baseline justify-between gap-3 border-b-2 border-[#385cad] pb-3">
        <h2 className={h2}>{titulo}</h2>
        <p>{nota} <Link href="/equipos" className="ml-2 font-bold text-[#1b79ab] underline underline-offset-4">Ver todos</Link></p>
      </div>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {lista.map((e) => (
          <li key={e.codigo} className="flex flex-col rounded-2xl bg-[#f2f6fa] p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={CDN_PC + e.imagen} alt="" width={480} height={360} loading="lazy" className="h-48 w-full rounded-xl bg-[#fff] object-contain p-3" />
            <div className="flex flex-1 flex-col p-3">
              <h3 className="font-display font-bold normal-case text-[#385cad]">{e.modelo}</h3>
              <dl className="mt-2 flex-1 text-sm">
                {[['CPU', e.cpu], ['RAM', e.ram], ['SSD', e.almacenamiento]].map(([k, v]) => (
                  <div key={k} className="flex gap-3 border-b border-[#d5e0ea] py-1.5"><dt className="w-9 shrink-0 font-bold">{k}</dt><dd>{v}</dd></div>
                ))}
              </dl>
              <Link href={cotizar(e)} className="mt-4 grid min-h-11 place-items-center rounded-full bg-[#1b79ab] font-display text-sm font-bold text-[#fff] hover:bg-[#385cad]">Cotizar<span className="sr-only"> {e.modelo} {e.codigo}</span></Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function ModeloB() {
  const c = await getPagina('inicio');
  const [escritorio, ws] = c.lineas.items;
  return (
    <Lienzo actual="b">
      <section className="mx-auto max-w-4xl px-5 pt-16 text-center">
        <h1 className="font-display text-4xl font-bold normal-case leading-tight text-[#385cad] md:text-5xl">{c.hero.titulo} <span className="text-[#1b79ab]">{c.hero.acento}</span> {c.hero.cierre}</h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg">{c.hero.texto}</p>
        <div className="mt-7 flex justify-center"><Botones redondo="rounded-full" /></div>
      </section>

      <Fila titulo={escritorio?.t ?? 'TURING'} nota={escritorio?.d ?? ''} lista={distintos('Computadora de escritorio')} />
      <Fila titulo={ws?.t ?? 'TURING WS'} nota={ws?.d ?? ''} lista={distintos('Estación de trabajo')} />

      <section className="mx-auto max-w-7xl px-5 py-20">
        <h2 className={h2}>{c.configuraciones.titulo} {c.configuraciones.acento}</h2>
        <p className="mt-3 max-w-3xl text-lg">{c.configuraciones.texto}</p>
        <ul className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {c.configuraciones.grupos.map((g, i) => {
            const I = ICONOS[Math.min(i, ICONOS.length - 1)];
            return (
              <li key={g.t}>
                <h3 className="flex items-center gap-3 font-display font-bold normal-case text-[#385cad]"><I size={22} className="text-[#238dc1]" aria-hidden />{g.t}</h3>
                <ul className="mt-3 flex flex-wrap gap-2">{lineas(g.d).map((o) => <li key={o} className="rounded-full border border-[#d5e0ea] px-3 py-1 text-sm">{o}</li>)}</ul>
              </li>
            );
          })}
        </ul>
      </section>

      <section id="faq" className="mx-auto max-w-4xl px-5 pb-20"><h2 className={`${h2} mb-8`}>Preguntas frecuentes</h2><Faq /></section>
    </Lienzo>
  );
}
