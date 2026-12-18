// Modelo A «Corporativo»: portada dividida, dos líneas, respaldo institucional.
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import Faq from '@/components/Faq';
import { Botones, Lienzo, cotizar, uno } from '@/components/modelos/Base';
import { getPagina } from '@/lib/cms';
import { CASOS } from '@/lib/contenido';
import { CDN_PC } from '@/lib/equipos';

const h2 = 'font-display text-2xl font-bold normal-case text-[#385cad] md:text-4xl';

export default async function ModeloA() {
  const c = await getPagina('inicio');
  const principal = uno('Turing9 WS Ultra');
  const porLinea = [uno('Turing5 2° Gen Ultra'), uno('Turing7 WS Ultra')];
  return (
    <Lienzo actual="a">
      <section className="bg-gradient-to-b from-[#f2f6fa] to-[#fff]">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-14 lg:grid-cols-[1.1fr_1fr] lg:py-24">
          <div>
            <h1 className="font-display text-4xl font-bold normal-case leading-[1.1] text-[#385cad] md:text-6xl">{c.hero.titulo} <span className="text-[#1b79ab]">{c.hero.acento}</span> {c.hero.cierre}</h1>
            <p className="mt-6 max-w-xl text-xl">{c.hero.texto}</p>
            <div className="mt-8"><Botones redondo="rounded-md" /></div>
          </div>
          <figure className="rounded-2xl border border-[#d5e0ea] bg-[#fff] p-6 shadow-[0_20px_50px_rgba(27,60,100,.12)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={CDN_PC + principal.imagen} alt={principal.modelo} width={640} height={480} className="h-80 w-full object-contain" />
            <figcaption className="border-t border-[#d5e0ea] pt-4"><b className="font-display text-[#385cad]">{principal.modelo}</b><span className="block text-sm">{principal.cpu} · {principal.ram}</span></figcaption>
          </figure>
        </div>
      </section>

      <section className="border-y border-[#d5e0ea] py-10">
        <div className="mx-auto max-w-7xl px-5">
          <h2 className="text-center font-display text-sm font-bold normal-case text-[#6b645b]">{c.respaldo.casosTitulo}</h2>
          <ul className="mt-6 flex flex-wrap justify-center gap-8">
            {CASOS.map((k) => (
              // eslint-disable-next-line @next/next/no-img-element
              <li key={k.f}><img src={`/clientes/${k.f}.webp`} alt={k.n} title={k.n} width={80} height={80} loading="lazy" className="h-20 w-20 rounded-full" /></li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20">
        <h2 className={h2}>{c.lineas.titulo} {c.lineas.acento}</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {c.lineas.items.map((x, i) => (
            <article key={x.t} className="flex flex-col rounded-2xl border border-[#d5e0ea] p-8">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={CDN_PC + porLinea[i % 2].imagen} alt="" width={480} height={360} loading="lazy" className="h-56 w-full object-contain" />
              <h3 className="mt-6 font-display text-2xl font-bold text-[#385cad]">{x.t}</h3>
              <p className="text-sm font-bold text-[#1b79ab]">{x.s}</p>
              <p className="mt-3 flex-1 text-lg">{x.d}</p>
              <Link href="/equipos" className="mt-5 inline-flex items-center gap-2 font-bold text-[#1b79ab]">Ver equipos <ArrowRight size={17} aria-hidden /></Link>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-[#f2f6fa] py-20">
        <div className="mx-auto max-w-7xl px-5">
          <h2 className={h2}>{c.organizaciones.titulo} {c.organizaciones.acento}</h2>
          <p className="mt-5 max-w-3xl text-lg">{c.organizaciones.texto}</p>
          <ul className="mt-10 grid gap-8 md:grid-cols-3">
            {c.organizaciones.items.map((p) => (
              <li key={p.t} className="border-t-4 border-[#238dc1] bg-[#fff] p-6"><h3 className="font-display text-lg font-bold normal-case text-[#385cad]">{p.t}</h3><p className="mt-2">{p.d}</p></li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20">
        <h2 className={h2}>{c.pasos.titulo} {c.pasos.acento}</h2>
        <ol className="mt-10 grid gap-8 md:grid-cols-3">
          {c.pasos.items.map((x, i) => (
            <li key={x.t}><span className="grid h-12 w-12 place-items-center rounded-full bg-[#385cad] font-display text-lg font-bold text-[#fff]">{i + 1}</span><h3 className="mt-4 font-display text-lg font-bold normal-case text-[#385cad]">{x.t}</h3><p className="mt-2">{x.d}</p></li>
          ))}
        </ol>
        <ul className="mt-10 flex flex-wrap gap-3">
          {porLinea.map((e) => <li key={e.codigo}><Link href={cotizar(e)} className="underline underline-offset-4">Cotizar {e.modelo}</Link></li>)}
        </ul>
      </section>

      <section id="faq" className="mx-auto max-w-4xl px-5 pb-20"><h2 className={`${h2} mb-8`}>Preguntas frecuentes</h2><Faq /></section>

      <section className="bg-[#385cad] py-16">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-5">
          <div><h2 className="font-display text-2xl font-bold normal-case text-[#fff] md:text-3xl">{c.cierre.titulo} {c.cierre.acento}</h2><p className="mt-2 max-w-xl text-lg text-[#fff]">{c.cierre.texto}</p></div>
          <Link href="/cotizar" className="inline-flex min-h-12 items-center rounded-md bg-[#fff] px-8 font-display text-sm font-bold text-[#385cad]">Solicitar cotización</Link>
        </div>
      </section>
    </Lienzo>
  );
}
