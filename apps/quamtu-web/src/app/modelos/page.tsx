import Link from 'next/link';
import { Lienzo, MODELOS } from '@/components/modelos/Base';

export default function Modelos() {
  return (
    <Lienzo actual="">
      <div className="mx-auto max-w-5xl px-5 py-20">
        <h1 className="font-display text-3xl font-bold text-[#385cad] md:text-4xl">Elige la portada</h1>
        <ul className="mt-10 grid gap-5 md:grid-cols-3">
          {MODELOS.map((m) => (
            <li key={m.id}>
              <Link href={`/modelos/${m.id}`} className="block h-full border border-[#d5e0ea] p-6 transition-colors hover:border-[#1b79ab] hover:bg-[#f2f6fa]">
                <span className="font-display text-5xl font-bold text-[#238dc1]">{m.id.toUpperCase()}</span>
                <b className="mt-4 block font-display text-lg text-[#385cad]">{m.nombre}</b>
                <span className="mt-2 block">{m.nota}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </Lienzo>
  );
}
