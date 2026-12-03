/*
 * Rellena una plantilla .pptx: los marcadores {{nombre}} del texto se cambian por sus valores conservando el formato, y una
 * imagen cuyo texto alternativo sea {{foto}} se cambia por la foto. PowerPoint suele partir un marcador en varios trozos
 * de texto: por eso se busca en el párrafo completo.
 */
import JSZip from 'jszip';

const MARCADOR = /\{\{\s*([\p{L}\d_]{1,40})\s*\}\}/gu;
const HOJAS = /^ppt\/(slides|slideLayouts|slideMasters|notesSlides)\/[^/]+\.xml$/;
const TROZO = /(<a:t(?:\s[^>]*)?>)([^<]*)(<\/a:t>)/g;
const MAX_DESCOMPRIMIDO = 150 * 1024 * 1024;

const desXml = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
// eslint-disable-next-line no-control-regex
const aXml = (s: string) => s.replace(/[\u0000-\u0008\u000b-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

async function abrir(archivo: Buffer) {
  const zip = await JSZip.loadAsync(archivo);
  if (!zip.file('ppt/presentation.xml')) throw new Error('No es una presentación de PowerPoint');
  const total = Object.values(zip.files).reduce((n, f) => n + ((f as unknown as { _data?: { uncompressedSize?: number } })._data?.uncompressedSize ?? 0), 0);
  if (total > MAX_DESCOMPRIMIDO) throw new Error('La presentación es demasiado grande');
  return zip;
}
const hojas = (zip: JSZip) => Object.keys(zip.files).filter((n) => HOJAS.test(n));
const textoParrafo = (p: string) => [...p.matchAll(TROZO)].map((m) => desXml(m[2]!)).join('');

/** Marcadores que tiene la plantilla, en orden de aparición y sin repetir. `foto` aparece si hay una imagen marcada. */
export async function marcadores(archivo: Buffer): Promise<string[]> {
  const zip = await abrir(archivo);
  const vistos = new Set<string>();
  for (const nombre of hojas(zip).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))) {
    const xml = await zip.file(nombre)!.async('string');
    for (const p of xml.match(/<a:p>[\s\S]*?<\/a:p>/g) ?? []) for (const m of textoParrafo(p).matchAll(MARCADOR)) vistos.add(m[1]!.toLowerCase());
    if (/descr="[^"]*\{\{\s*foto\s*\}\}[^"]*"/i.test(xml)) vistos.add('foto');
  }
  return [...vistos];
}

function rellenarParrafo(p: string, valores: Record<string, string>): string {
  const trozos = [...p.matchAll(TROZO)].map((m) => desXml(m[2]!));
  const completo = trozos.join('');
  const cambios = [...completo.matchAll(MARCADOR)]
    .map((m) => ({ ini: m.index, fin: m.index + m[0].length, valor: valores[m[1]!.toLowerCase()] }))
    .filter((c): c is { ini: number; fin: number; valor: string } => c.valor !== undefined);
  if (!cambios.length) return p;
  let desde = 0;
  const nuevos = trozos.map((t) => {
    const a = desde;
    const b = (desde += t.length);
    let salida = '';
    let i = a;
    for (const c of cambios) {
      if (c.fin <= a || c.ini >= b) continue;
      if (c.ini > i) salida += completo.slice(i, c.ini);
      if (c.ini >= a) salida += c.valor; // el valor va donde empieza el marcador, con su formato
      i = Math.min(c.fin, b);
    }
    return salida + completo.slice(i, b);
  });
  let n = 0;
  return p.replace(TROZO, (_m, abre: string, _t, cierra: string) => abre + aXml(nuevos[n++]!) + cierra);
}

export interface Foto { datos: Buffer; ext: 'jpeg' | 'png' }

async function ponerFoto(zip: JSZip, hoja: string, xml: string, foto: Foto, n: number): Promise<string> {
  const rels = hoja.replace(/([^/]+)$/, '_rels/$1.rels');
  const archivoRels = zip.file(rels);
  if (!archivoRels) return xml;
  let relXml = await archivoRels.async('string');
  let cambiado = false;
  const nuevoId = `rIdFoto${n}`;
  const salida = xml.replace(/<p:pic>[\s\S]*?<\/p:pic>/g, (pic) => {
    if (!/descr="[^"]*\{\{\s*foto\s*\}\}[^"]*"/i.test(pic)) return pic;
    cambiado = true;
    return pic.replace(/r:embed="[^"]+"/, `r:embed="${nuevoId}"`).replace(/descr="[^"]*"/, 'descr="Foto"');
  });
  if (!cambiado) return xml;
  // Archivo y relación propios: la imagen de muestra puede usarse en otras partes de la plantilla.
  zip.file(`ppt/media/foto-persona.${foto.ext}`, foto.datos);
  relXml = relXml.replace('</Relationships>', `<Relationship Id="${nuevoId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/foto-persona.${foto.ext}"/></Relationships>`);
  zip.file(rels, relXml);
  const tipos = await zip.file('[Content_Types].xml')!.async('string');
  if (!tipos.includes(`Extension="${foto.ext}"`)) zip.file('[Content_Types].xml', tipos.replace('</Types>', `<Default Extension="${foto.ext}" ContentType="image/${foto.ext}"/></Types>`));
  return salida;
}

/** Devuelve una copia de la plantilla con los valores puestos. Un marcador sin valor se deja como está. */
export async function rellenar(archivo: Buffer, valores: Record<string, string>, foto?: Foto): Promise<Buffer> {
  const zip = await abrir(archivo);
  let n = 0;
  for (const nombre of hojas(zip)) {
    let xml = await zip.file(nombre)!.async('string');
    xml = xml.replace(/<a:p>[\s\S]*?<\/a:p>/g, (p) => rellenarParrafo(p, valores));
    if (foto) xml = await ponerFoto(zip, nombre, xml, foto, ++n);
    zip.file(nombre, xml);
  }
  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}
