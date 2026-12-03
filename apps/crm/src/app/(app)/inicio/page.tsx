'use client';
import Link from 'next/link';
import { Contact, ExternalLink, FileText, FolderOpen } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { urlWeb } from '@/lib/porMarca';
import { Alertas } from '@/components/Alertas';
import { MisMetas } from '@/components/MisMetas';
import { BotonCopiar, Encabezado, EtiquetaMarca, tarjeta } from '@/components/ui';

const ROL: Record<string, string> = { comercial: 'Comercial', jefe_comercial: 'Jefe comercial', direccion: 'Dirección', admin: 'Administrador' };

export default function Inicio() {
  const { usuario, marcas, marcasListas } = useAuth();
  const nombre = usuario?.nombre?.split(' ')[0] || '';
  // Dirección no tiene acceso a folletos en la API.
  const usaFolletos = marcas.some((m) => m.rol.nombre.toLowerCase() !== 'direccion');

  return (
    <>
      <Encabezado titulo={nombre ? `Hola, ${nombre}` : 'Inicio'}>
        Todo lo que necesitas para vender, de cada marca que tienes asignada.
      </Encabezado>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <Link href="/recursos/" className={`${tarjeta} flex items-center gap-4 transition-colors hover:border-brand`}>
          <FolderOpen className="size-6 shrink-0 text-brand" aria-hidden />
          <span>
            <span className="block font-medium">Recursos</span>
            <span className="text-sm text-suave">Presentaciones, plantillas de presupuesto, correos y logos</span>
          </span>
        </Link>
        {usaFolletos && (
          <Link href="/folletos/" className={`${tarjeta} flex items-center gap-4 transition-colors hover:border-brand`}>
            <FileText className="size-6 shrink-0 text-brand" aria-hidden />
            <span>
              <span className="block font-medium">Folletos</span>
              <span className="text-sm text-suave">Sube un PDF y comparte su enlace con el cliente</span>
            </span>
          </Link>
        )}
        <Link href="/tarjetas/" className={`${tarjeta} flex items-center gap-4 transition-colors hover:border-brand`}>
          <Contact className="size-6 shrink-0 text-brand" aria-hidden />
          <span>
            <span className="block font-medium">Mi tarjeta digital</span>
            <span className="text-sm text-suave">Crea y edita tu tarjeta y su QR en cada marca</span>
          </span>
        </Link>
      </div>

      <Alertas />

      <MisMetas />

      <section className="flex flex-col gap-3">
      <h2 className="text-lg! font-semibold">Mis marcas</h2>
      {!marcasListas ? (
        <p className="text-suave">Cargando…</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {marcas.map((m) => {
            const web = urlWeb(m.marca.dominioPrincipal);
            return (
              <li key={m.marcaId} className={tarjeta}>
                <EtiquetaMarca nombre={m.marca.nombre} color={m.marca.colorPrimario} logo={m.marca.logo} />
                <p className="text-sm text-suave">{ROL[m.rol.nombre.toLowerCase()] ?? m.rol.nombre}</p>
                {web && (
                  <div className="mt-4! flex flex-wrap items-center gap-2">
                    <a href={web} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-linea px-2.5 py-1.5 text-sm font-medium hover:bg-fondo">
                      <ExternalLink className="size-4" aria-hidden /> Ver web
                    </a>
                    <BotonCopiar texto={web} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      </section>
    </>
  );
}
