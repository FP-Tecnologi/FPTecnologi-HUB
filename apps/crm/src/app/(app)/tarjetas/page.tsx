'use client';
import { Download, ExternalLink } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import { usePorMarca } from '@/lib/porMarca';
import { Aviso, BotonCopiar, Encabezado, Vacio, tarjeta } from '@/components/ui';

interface Tarjeta { id: string; etiqueta: string; nombre: string; cargo: string | null; slug: string; url: string; qr: string }
interface Mias { tarjetas: Tarjeta[] }

/** El QR llega como SVG generado por la API; dentro de <img> no ejecuta nada. */
const qrSrc = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

export default function Tarjetas() {
  const { marcas } = useAuth();
  const { datos, fallidas, cargando } = usePorMarca(marcas, (marcaId) => api.get<Mias>('/tarjetas/mias', { marcaId }));
  const total = datos.reduce((n, d) => n + d.valor.tarjetas.length, 0);

  return (
    <>
      <Encabezado titulo="Mis tarjetas">Tu tarjeta digital de cada marca: comparte el enlace o descarga el QR para tus presentaciones.</Encabezado>

      {fallidas.length > 0 && (
        <div><Aviso>No se pudieron cargar las tarjetas de {fallidas.map((m) => m.marca.nombre).join(', ')}.</Aviso></div>
      )}

      {cargando ? (
        <p className="text-suave">Cargando tarjetas…</p>
      ) : total === 0 ? (
        <Vacio>Todavía no tienes tarjetas digitales. Pide a marketing que te cree una en cada marca.</Vacio>
      ) : (
        <div className="flex flex-col gap-8">
          {datos.filter((d) => d.valor.tarjetas.length > 0).map(({ marca, valor }) => (
            <section key={marca.marcaId} className="flex flex-col gap-3">
              <h2 className="text-lg! font-semibold">{marca.marca.nombre}</h2>
              <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {valor.tarjetas.map((t) => (
                  <li key={t.id} className={`${tarjeta} flex gap-4`}>
                    <img src={qrSrc(t.qr)} alt={`QR de la tarjeta ${t.etiqueta}`} className="size-24 shrink-0 rounded-lg border border-linea" />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{t.etiqueta}</p>
                      <p className="truncate text-sm text-suave">{[t.nombre, t.cargo].filter(Boolean).join(' · ')}</p>
                      <div className="mt-3! flex flex-wrap gap-2">
                        <BotonCopiar texto={t.url} />
                        <a href={t.url} target="_blank" rel="noopener noreferrer" aria-label={`Ver tarjeta ${t.etiqueta}`} className="inline-flex items-center rounded-lg border border-linea px-2 py-1.5 hover:bg-fondo">
                          <ExternalLink className="size-4" aria-hidden />
                        </a>
                        <a href={qrSrc(t.qr)} download={`qr-${t.slug}.svg`} aria-label={`Descargar QR de ${t.etiqueta}`} className="inline-flex items-center rounded-lg border border-linea px-2 py-1.5 hover:bg-fondo">
                          <Download className="size-4" aria-hidden />
                        </a>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
