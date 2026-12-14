import JSZip from 'jszip';
import { describe, expect, it, vi } from 'vitest';
import { marcadores, rellenar } from './pptx.js';
import { PresentacionesService } from './presentaciones.service.js';

const SLIDE = `<p:sld><p:txBody><a:p><a:r><a:rPr b="1"/><a:t>Hola, soy {{nom</a:t></a:r><a:r><a:t>bre}} - {{ Cargo }}</a:t></a:r></a:p><a:p><a:r><a:t>Para {{cliente}}</a:t></a:r></a:p></p:txBody><p:pic><p:nvPicPr><p:cNvPr id="2" name="x" descr="{{foto}}"/></p:nvPicPr><a:blip r:embed="rId2"/></p:pic></p:sld>`;
async function plantilla() {
  const z = new JSZip();
  z.file('[Content_Types].xml', '<Types></Types>');
  z.file('ppt/presentation.xml', '<p:presentation/>');
  z.file('ppt/slides/slide1.xml', SLIDE);
  z.file('ppt/slides/_rels/slide1.xml.rels', '<Relationships><Relationship Id="rId2" Target="../media/muestra.png"/></Relationships>');
  return z.generateAsync({ type: 'nodebuffer' });
}
const leer = async (b: Buffer, n: string) => (await JSZip.loadAsync(b)).file(n)!.async('string');

describe('plantillas .pptx', () => {
  it('encuentra los marcadores aunque estén partidos', async () => {
    expect(await marcadores(await plantilla())).toEqual(['nombre', 'cargo', 'cliente', 'foto']);
  });

  it('rellena conservando el formato, escapa el texto y deja lo que no tiene valor', async () => {
    const salida = await rellenar(await plantilla(), { nombre: 'Ana <& Co>', cargo: 'Asesora' });
    const xml = await leer(salida, 'ppt/slides/slide1.xml');
    expect(xml).toContain('<a:rPr b="1"/><a:t>Hola, soy Ana &lt;&amp; Co&gt;</a:t>');
    expect(xml).toContain('<a:t> - Asesora</a:t>');
    expect(xml).toContain('Para {{cliente}}');
  });

  it('cambia la foto marcada sin tocar la imagen de muestra', async () => {
    const salida = await rellenar(await plantilla(), {}, { ext: 'jpeg', datos: Buffer.from('foto') });
    expect(await leer(salida, 'ppt/slides/slide1.xml')).toContain('r:embed="rIdFoto1"');
    expect(await leer(salida, 'ppt/slides/_rels/slide1.xml.rels')).toContain('foto-persona.jpeg');
    expect(await leer(salida, '[Content_Types].xml')).toContain('Extension="jpeg"');
  });
});

describe('PresentacionesService', () => {
  const res = () => ({ setHeader: vi.fn(), end: vi.fn() });
  it('el enlace público exige firma correcta y que siga compartida', async () => {
    process.env.JWT_ACCESS_SECRET = 'prueba';
    const fila = { etiquetas: ['generada'], nombreOriginal: 'a.pptx', archivo: { datos: new Uint8Array([1]) } };
    const s = new PresentacionesService({ recursoEquipo: { findUnique: vi.fn(async () => fila) } } as never);
    await expect(s.enviarPublica('abc.firmafalsa', res() as never)).rejects.toThrow('no válido');
    await expect(s.enviarPublica(s.token('abc'), res() as never)).rejects.toThrow('ya no está disponible');
    fila.etiquetas.push('compartido');
    const r = res();
    await s.enviarPublica(s.token('abc'), r as never);
    expect(r.end).toHaveBeenCalled();
  });

  it('el enlace temporal abre sin compartir, pero vence y no se puede alargar', async () => {
    process.env.JWT_ACCESS_SECRET = 'prueba';
    const fila = { etiquetas: [] as string[], subidoPorId: 'u', ext: 'pptx', mime: 'x', nombreOriginal: 'a.pptx', archivo: { datos: new Uint8Array([1]) } };
    const s = new PresentacionesService({ recursoEquipo: { findUnique: vi.fn(async () => fila) } } as never);
    const equipo = { sub: 'otro', email: 'a@b.pe', marcas: [{ marcaId: 'm', rol: 'comercial' }] } as never;
    const token = (await s.enlaceTemporal(equipo, 'abc')).enlace.split('/').pop()!;
    const r = res();
    await s.enviarPublica(token, r as never);
    expect(r.end).toHaveBeenCalled();
    const [id, vence, firma] = token.split('.');
    await expect(s.enviarPublica(`${id}.${Number(vence) + 1}.${firma}`, res() as never)).rejects.toThrow('no válido');
    vi.spyOn(Date, 'now').mockReturnValue(Number(vence) + 1);
    await expect(s.enviarPublica(token, res() as never)).rejects.toThrow('ya no está disponible');
    vi.restoreAllMocks();
    fila.etiquetas.push('privado');
    await expect(s.enlaceTemporal(equipo, 'abc')).rejects.toThrow('no encontrado');
  });

  it('no deja entrar a un cliente', async () => {
    await expect(new PresentacionesService({} as never).plantillas({ sub: 'u', email: 'a@b.pe', marcas: [{ marcaId: 'm', rol: 'cliente' }] } as never)).rejects.toThrow('solo para el equipo');
  });
});
