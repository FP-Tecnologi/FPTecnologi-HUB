import { describe, expect, it, vi } from 'vitest';
import { ConsultaDocumentoService, rucValido } from './consulta-documento.service.js';

const respuesta = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

function servicio(...respuestas: Response[]) {
  process.env.DECOLECTA_TOKEN = 'token-de-prueba';
  const s = new ConsultaDocumentoService();
  const fetcher = vi.fn(async () => respuestas.shift()!);
  s.fetcher = fetcher as never;
  return { s, fetcher };
}

describe('rucValido', () => {
  it('acepta RUC con dígito verificador correcto y rechaza los demás', () => {
    expect(rucValido('20601030013')).toBe(true);
    expect(rucValido('20601030014')).toBe(false);
    expect(rucValido('30601030013')).toBe(false);
    expect(rucValido('2060103001')).toBe(false);
  });
});

describe('ConsultaDocumentoService', () => {
  it('RUC: arma la dirección con distrito y provincia y no vuelve a consultar el mismo número', async () => {
    const { s, fetcher } = servicio(respuesta(200, { razon_social: 'REXTIE S.A.C.', estado: 'ACTIVO', condicion: 'HABIDO', direccion: 'AV. JOSE LARCO NRO. 1232', distrito: 'MIRAFLORES', provincia: 'LIMA', departamento: 'LIMA' }));
    const r = await s.ruc('20601030013');
    expect(r).toEqual({ ruc: '20601030013', razonSocial: 'REXTIE S.A.C.', estado: 'ACTIVO', condicion: 'HABIDO', direccion: 'AV. JOSE LARCO NRO. 1232, MIRAFLORES, LIMA, LIMA' });
    await s.ruc('20601030013');
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher).toHaveBeenCalledWith('https://api.decolecta.com/v1/sunat/ruc?numero=20601030013', expect.objectContaining({ headers: expect.objectContaining({ Authorization: 'Bearer token-de-prueba' }) }));
  });

  it('DNI: separa nombres y apellidos', async () => {
    const { s } = servicio(respuesta(200, { first_name: 'MARIA ELENA', first_last_name: 'QUISPE', second_last_name: 'ROJAS', document_number: '12345678' }));
    expect(await s.dni('12345678')).toEqual({ dni: '12345678', nombres: 'MARIA ELENA', apellidos: 'QUISPE ROJAS', nombreCompleto: 'MARIA ELENA QUISPE ROJAS' });
  });

  it('número inválido no gasta consulta; sin datos es 404; cuota agotada es 503', async () => {
    const { s, fetcher } = servicio(respuesta(422, { message: 'ruc no valido' }), respuesta(429, {}));
    await expect(s.ruc('12345678901')).rejects.toMatchObject({ status: 400 });
    expect(fetcher).not.toHaveBeenCalled();
    await expect(s.ruc('20601030013')).rejects.toMatchObject({ status: 404 });
    await expect(s.dni('12345678')).rejects.toMatchObject({ status: 503 });
  });

  it('sin token responde 503 sin llamar al proveedor', async () => {
    const { s, fetcher } = servicio();
    delete process.env.DECOLECTA_TOKEN;
    await expect(s.dni('12345678')).rejects.toMatchObject({ status: 503 });
    expect(fetcher).not.toHaveBeenCalled();
  });
});
