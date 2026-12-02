import { readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { ImageResponse } from 'next/og';
import { fechaLarga, getArticulo, getArticulos, PORTADA_DEFECTO } from '@/lib/blog';
import { SITIO } from '@/lib/seo';

/*
 * Tarjeta que se ve al compartir un artículo (WhatsApp, LinkedIn, Facebook, X):
 * portada de fondo, categoría, título, resumen, autor y fecha, con el logo. Sale del propio dominio,
 * así LinkedIn y Facebook no dependen del servidor de imágenes de la API.
 */
const MARCA = {
  nombre: 'Quamtu',
  logo: 'brand/logo-blanco.png',
  fondo: '6,11,23',
  acento: '#1b79ab',
  acentoClaro: '#6cc3ee',
  fuente: 'Play',
  negrita: 'fonts/Play-Bold.woff',
  normal: 'fonts/Play-Regular.woff',
};

/** Exportación estática: una tarjeta por artículo, generada al compilar. */
export async function generateStaticParams() {
  return (await getArticulos()).map((a) => ({ slug: a.slug }));
}

export const alt = `Artículo del blog de ${MARCA.nombre}`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/jpeg';

const PUBLIC = path.join(process.cwd(), 'public');

/** La portada pasa por sharp: el generador no lee WebP y así pesa poco. Si falla, va la foto por defecto. */
async function portada(url: string | null): Promise<string> {
  const comoDataUri = async (buf: Buffer) =>
    `data:image/jpeg;base64,${(await sharp(buf).resize(1200, 630, { fit: 'cover' }).jpeg({ quality: 78 }).toBuffer()).toString('base64')}`;
  const leer = async (u: string) => {
    if (u.startsWith('/')) return readFile(path.join(PUBLIC, decodeURIComponent(u)));
    const res = await fetch(new URL(u, SITIO), { signal: AbortSignal.timeout(6000) });
    if (!res.ok) throw new Error(`portada ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  };
  for (const u of [url, PORTADA_DEFECTO]) {
    if (!u) continue;
    try {
      return await comoDataUri(await leer(u));
    } catch {
      /* prueba la siguiente */
    }
  }
  return ''; // sin foto: queda el fondo de marca
}

/** Logo blanco en PNG con su proporción real (el generador lo dibuja nítido y sin adivinar medidas). */
async function logo() {
  const png = await sharp(await readFile(path.join(PUBLIC, MARCA.logo)), { density: 300 }).resize({ height: 140 }).png().toBuffer();
  const { width = 1, height = 1 } = await sharp(png).metadata();
  return { src: `data:image/png;base64,${png.toString('base64')}`, ancho: Math.round((70 * width) / height) };
}

const recortar = (t: string, max: number) => (t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t);

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const a = await getArticulo(slug);
  const [fondo, marca, negrita, normal] = await Promise.all([
    portada(a?.portadaUrl ?? null),
    logo(),
    readFile(path.join(PUBLIC, MARCA.negrita)),
    readFile(path.join(PUBLIC, MARCA.normal)),
  ]);

  const titulo = recortar(a?.titulo ?? `Blog de ${MARCA.nombre}`, 95);
  const largo = titulo.length > 60;
  const resumen = a?.resumen ? recortar(a.resumen, 150) : '';
  const pie = [a?.autorNombre, a ? fechaLarga(a.publicadoEn) : ''].filter(Boolean).join('  ·  ');
  const oscuro = (o: number) => `rgba(${MARCA.fondo},${o})`;

  const png = new ImageResponse(
    (
      <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', fontFamily: MARCA.fuente, color: 'white', background: oscuro(1) }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        {fondo && <img src={fondo} width={1200} height={630} style={{ position: 'absolute', top: 0, left: 0, objectFit: 'cover' }} />}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: 1200,
            height: 630,
            display: 'flex',
            backgroundImage: `linear-gradient(100deg, ${oscuro(0.96)} 0%, ${oscuro(0.86)} 52%, ${oscuro(0.4)} 100%)`,
          }}
        />
        <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 14, display: 'flex', background: MARCA.acento }} />

        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: '100%', padding: '54px 72px 50px 80px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
            <img src={marca.src} width={marca.ancho} height={70} />
            <div style={{ display: 'flex', fontSize: 24, fontWeight: 500, letterSpacing: 4, color: MARCA.acentoClaro }}>BLOG</div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 960 }}>
            {a?.categoria && (
              <div style={{ display: 'flex' }}>
                <div style={{ display: 'flex', background: MARCA.acento, borderRadius: 10, padding: '8px 18px', fontSize: 22, fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase' }}>
                  {a.categoria}
                </div>
              </div>
            )}
            <div style={{ display: 'flex', marginTop: 22, fontSize: largo ? 52 : 64, fontWeight: 700, lineHeight: 1.1 }}>{titulo}</div>
            {resumen && <div style={{ display: 'flex', marginTop: 20, fontSize: 26, fontWeight: 500, lineHeight: 1.35, color: 'rgba(255,255,255,0.8)' }}>{resumen}</div>}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 24, fontWeight: 500, color: 'rgba(255,255,255,0.85)' }}>
            <div style={{ display: 'flex' }}>{pie}</div>
            <div style={{ display: 'flex', fontWeight: 700, color: 'white' }}>{new URL(SITIO).host.replace(/^www\./, '')}</div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: MARCA.fuente, data: negrita, weight: 700, style: 'normal' },
        { name: MARCA.fuente, data: normal, weight: 500, style: 'normal' },
      ],
    },
  );
  // El PNG con foto pesa más de 1 MB y WhatsApp descarta las vistas previas pesadas: se entrega en JPEG (~150 KB).
  const jpeg = await sharp(Buffer.from(await png.arrayBuffer())).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(jpeg), {
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400' },
  });
}
