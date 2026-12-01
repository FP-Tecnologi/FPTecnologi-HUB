import Link from 'next/link';
import { ArrowRight, ClipboardList } from 'lucide-react';
import Reveal from '@/components/Reveal';
import Faq from '@/components/Faq';
import { getPagina } from '@/lib/cms';
import { Aliado, Cierre, Configuraciones, Destacados, Lineas, Pasos, Respaldo, Titulo } from '@/components/Secciones';

export default async function Home() {
  const { hero } = await getPagina('inicio');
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

      <Lineas mas={{ href: '/lineas-turing', texto: 'CONOCER LAS LÍNEAS TURING' }} />
      <Aliado mas={{ href: '/empresas', texto: 'SOLUCIONES PARA EMPRESAS' }} />
      <Configuraciones mas={{ href: '/configuraciones', texto: 'VER CONFIGURACIONES' }} />
      <Destacados />
      <Pasos />
      <Respaldo mas={{ href: '/empresas', texto: 'CASOS Y RESPALDO' }} />

      {/* PREGUNTAS FRECUENTES */}
      <section id="faq" className="mx-auto max-w-7xl px-5 py-24">
        <Reveal>
          <Titulo t="Preguntas" a="frecuentes" className="text-center" />
          <div data-r><Faq /></div>
        </Reveal>
      </section>

      <Cierre />
    </main>
  );
}
