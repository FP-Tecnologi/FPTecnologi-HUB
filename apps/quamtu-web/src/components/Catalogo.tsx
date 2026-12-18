// Catálogo que se gestiona en Power BI («Publicar en la web»): lo que se cambie allí se ve aquí sin volver a compilar.
import Link from 'next/link';
import { ClipboardList, Maximize2 } from 'lucide-react';

const CATALOGO = 'https://app.powerbi.com/view?r=eyJrIjoiOGM4NTY2NDgtY2MwNy00MzVmLThkMTctY2ZiYjViODMyZTIzIiwidCI6IjMyMDliNTBiLWI3OWItNDNkYy05ZmM0LThkNDJjNDA2ZGQ2MSIsImMiOjR9';

export default function Catalogo() {
  return (
    <section id="catalogo" className="mx-auto max-w-7xl scroll-mt-16 px-5 py-16">
      <h2 className="titulo-b font-display text-3xl font-bold text-white md:text-4xl">Catálogo <span className="titulo-neon">disponible</span></h2>
      <p className="mt-4 text-lg"><b className="rounded-full bg-[#e7f6ec] px-3 py-1 text-sm uppercase tracking-wide text-[#176534]">Disponible</b> Busca tu equipo, copia su número de parte y pide la cotización.</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link href="/cotizar" className="btn-neon inline-flex items-center gap-2 rounded-full px-7 py-3.5 font-display text-sm"><ClipboardList size={18} aria-hidden /> COTIZAR</Link>
        <a href={CATALOGO} target="_blank" rel="noreferrer" className="btn-borde inline-flex items-center gap-2 rounded-full px-7 py-3.5 font-display text-sm"><Maximize2 size={16} aria-hidden /> VER EN PANTALLA COMPLETA</a>
      </div>
      <iframe src={CATALOGO} title="Catálogo de equipos Quamtu" allowFullScreen loading="lazy" className="mt-6 aspect-[4/3] min-h-[30rem] w-full rounded-xl border border-line bg-[#fff]" />
    </section>
  );
}
