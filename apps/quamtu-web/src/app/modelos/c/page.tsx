// Modelo C «Ficha técnica»: titular gigante, retícula a la vista y comparativa en tabla.
import Link from 'next/link';
import Faq from '@/components/Faq';
import { Botones, DESTACADOS, Lienzo, cotizar } from '@/components/modelos/Base';
import { getPagina, lineas } from '@/lib/cms';
import { CDN_PC } from '@/lib/equipos';

const h2 = 'font-display text-3xl font-bold text-[#385cad] md:text-4xl';
const fila = 'mx-auto grid max-w-7xl gap-8 border-t-2 border-[#385cad] py-14 lg:grid-cols-[18rem_minmax(0,1fr)]';

export default async function ModeloC() {
  const c = await getPagina('inicio');
  const specs = [['Procesador', 'cpu'], ['Memoria', 'ram'], ['Almacenamiento', 'almacenamiento'], ['Sistema', 'so']] as const;
  return (
    <Lienzo actual="c">
      <section className="mx-auto max-w-7xl px-5 pt-12 md:pt-20">
        <h1 className="font-display text-[2.6rem] font-bold leading-[0.98] tracking-tight text-[#385cad] sm:text-6xl lg:text-8xl">{c.hero.titulo} <span className="text-[#238dc1]">{c.hero.acento}</span> {c.hero.cierre}</h1>
        <div className="mt-10 grid gap-8 md:grid-cols-2"><p className="text-xl">{c.hero.texto}</p><div className="md:justify-self-end"><Botones /></div></div>
        <ul className="mt-12 grid grid-cols-2 border-l border-t border-[#d5e0ea] lg:grid-cols-4">
          {DESTACADOS.map((e) => (
            <li key={e.codigo} className="border-b border-r border-[#d5e0ea]">
              <Link href={cotizar(e)} className="block h-full p-4 hover:bg-[#f2f6fa]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={CDN_PC + e.imagen} alt="" width={480} height={360} className="h-44 w-full bg-[#fff] object-contain" />
                <span className="mt-3 block font-display text-sm font-bold text-[#385cad]">{e.modelo}</span>
                <span className="block text-sm">{e.cpu}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="px-5 pt-20">
        <section className={fila}>
          <h2 className={h2}>Compara</h2>
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Comparativa de equipos">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead><tr className="border-b border-[#385cad]"><td />{DESTACADOS.map((e) => <th key={e.codigo} scope="col" className="p-3 font-display text-[#385cad]">{e.modelo.replace('Quamtu ', '')}</th>)}</tr></thead>
              <tbody>
                {specs.map(([t, k]) => (
                  <tr key={k} className="border-b border-[#d5e0ea]"><th scope="row" className="p-3">{t}</th>{DESTACADOS.map((e) => <td key={e.codigo} className="p-3 align-top">{e[k]}</td>)}</tr>
                ))}
                <tr><td />{DESTACADOS.map((e) => <td key={e.codigo} className="p-3"><Link href={cotizar(e)} className="font-bold text-[#1b79ab] underline underline-offset-4">Cotizar</Link></td>)}</tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className={fila}>
          <h2 className={h2}>{c.configuraciones.titulo} <span className="text-[#238dc1]">{c.configuraciones.acento}</span></h2>
          <dl>
            {c.configuraciones.grupos.map((g) => (
              <div key={g.t} className="grid gap-1 border-b border-[#d5e0ea] py-4 sm:grid-cols-[12rem_1fr]"><dt className="font-display font-bold text-[#385cad]">{g.t}</dt><dd>{lineas(g.d).join(' · ')}</dd></div>
            ))}
          </dl>
        </section>

        <section className={fila}>
          <h2 className={h2}>{c.enfriamiento.titulo} <span className="text-[#238dc1]">{c.enfriamiento.acento}</span></h2>
          <div className="grid gap-8 md:grid-cols-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/interior-rtx.jpg" alt="Interior de un equipo Quamtu con refrigeración líquida" width={620} height={650} loading="lazy" className="h-96 w-full object-cover" />
            <div>
              <p className="text-xl">{c.enfriamiento.texto}</p>
              {c.enfriamiento.items.map((i) => <div key={i.t} className="mt-6 border-l-4 border-[#238dc1] pl-4"><b className="font-display text-[#385cad]">{i.t}</b><p>{i.d}</p></div>)}
            </div>
          </div>
        </section>

        <section className={fila}>
          <h2 className={h2}>{c.respaldo.titulo} <span className="text-[#238dc1]">{c.respaldo.acento}</span></h2>
          <p className="max-w-3xl text-xl">{c.respaldo.texto}</p>
        </section>

        <section id="faq" className={fila}><h2 className={h2}>Preguntas</h2><Faq /></section>

        <section className={fila}>
          <h2 className={h2}>Cotiza</h2>
          <div><p className="mb-6 max-w-2xl text-xl">{c.cierre.texto}</p><Botones /></div>
        </section>
      </div>
    </Lienzo>
  );
}
