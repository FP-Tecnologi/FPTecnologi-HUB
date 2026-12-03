'use client';
/*
 * FPTecnologi CRM — Mi perfil: cada quien completa sus datos y su foto (GET/PATCH /usuarios/me). El correo es el usuario
 * de ingreso: lo cambia el administrador desde «Comerciales».
 */
import { useEffect, useState, type FormEvent } from 'react';
import { PageHead } from '@/components/shell/PageHead';
import { Avatar } from '@/components/Avatar';
import { api, ApiError } from '@/lib/api';
import { useAuth, type Usuario } from '@/lib/auth';

type Perfil = Usuario & { dni?: string | null; telefono?: string | null; cargo?: string | null };

/** Recorta al centro y reduce a 320 px: la foto se guarda como texto en la cuenta, así pesa poco. */
async function reducirFoto(archivo: File): Promise<string> {
  const img = await createImageBitmap(archivo);
  const lado = Math.min(img.width, img.height);
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = 320;
  lienzo.getContext('2d')!.drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, 320, 320);
  return lienzo.toDataURL('image/jpeg', 0.85);
}

export function MiPerfil() {
  const { actualizarUsuario } = useAuth();
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [f, setF] = useState({ nombre: '', cargo: '', telefono: '', dni: '' });
  const [busy, setBusy] = useState(false);
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);

  const mostrar = (p: Perfil) => {
    setPerfil(p);
    setF({ nombre: p.nombre ?? '', cargo: p.cargo ?? '', telefono: p.telefono ?? '', dni: p.dni ?? '' });
  };
  useEffect(() => {
    api.get<Perfil>('/usuarios/me', { marcaId: null }).then(mostrar).catch((e) => setAviso({ ok: false, texto: e instanceof ApiError ? e.message : 'No se pudo cargar tu perfil.' }));
  }, []);

  async function guardar(cambios: Record<string, string>, ok: string) {
    setBusy(true); setAviso(null);
    try {
      const p = await api.patch<Perfil>('/usuarios/me', cambios, { marcaId: null });
      mostrar(p);
      actualizarUsuario(p);
      setAviso({ ok: true, texto: ok });
    } catch (e) { setAviso({ ok: false, texto: e instanceof ApiError ? e.message : 'No se pudo guardar.' }); }
    finally { setBusy(false); }
  }

  async function foto(archivo?: File) {
    if (!archivo) return;
    try { await guardar({ avatarUrl: await reducirFoto(archivo) }, 'Foto actualizada.'); }
    catch { setAviso({ ok: false, texto: 'No se pudo leer esa imagen. Prueba con un JPG o PNG.' }); }
  }

  const faltan = perfil ? [!perfil.avatarUrl && 'foto', !perfil.nombre && 'nombre', !perfil.cargo && 'cargo', !perfil.telefono && 'celular', !perfil.dni && 'DNI'].filter(Boolean) : [];
  const campos = [['nombre', 'Nombre completo', 100], ['cargo', 'Cargo', 100], ['telefono', 'Celular', 30], ['dni', 'DNI', 20]] as const;

  return (
    <>
      <PageHead title="Mi perfil" subtitle="Tus datos y tu foto. Los ve tu equipo." sinMarca />
      {aviso && (
        <div role={aviso.ok ? 'status' : 'alert'} className={`ax-alert ${aviso.ok ? 'ax-alert--success' : 'ax-alert--danger'}`}>
          <div className="ax-alert__content"><p className="ax-alert__message">{aviso.texto}</p></div>
        </div>
      )}
      {!perfil ? (!aviso && <p className="text-suave">Cargando…</p>) : (
        <>
          {faltan.length > 0 && <p role="status" className="text-suave">Te falta completar: {faltan.join(', ')}.</p>}
          <section className="ax-card" aria-label="Foto de perfil">
            <div className="ax-card__body flex flex-wrap items-center gap-4">
              <Avatar className="ax-avatar" nombre={perfil.nombre} email={perfil.email} avatarUrl={perfil.avatarUrl} size={80} />
              <label className="ax-btn ax-btn--secondary ax-btn--sm" style={{ cursor: 'pointer' }}>
                {perfil.avatarUrl ? 'Cambiar foto' : 'Subir foto'}
                <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={(e) => { void foto(e.target.files?.[0]); e.target.value = ''; }} />
              </label>
              {perfil.avatarUrl && <button type="button" className="ax-btn ax-btn--ghost ax-btn--sm" disabled={busy} onClick={() => guardar({ avatarUrl: '' }, 'Foto quitada.')}>Quitar</button>}
            </div>
          </section>
          <section className="ax-card" aria-label="Mis datos">
            <form className="ax-card__body flex flex-col gap-4" onSubmit={(e: FormEvent) => { e.preventDefault(); void guardar(f, 'Datos guardados.'); }}>
              <div className="grid gap-4 sm:grid-cols-2">
                {campos.map(([k, etiqueta, max]) => (
                  <div className="ax-field" key={k}>
                    <label className="ax-label" htmlFor={`perfil-${k}`}>{etiqueta}</label>
                    <input id={`perfil-${k}`} className="ax-input" maxLength={max} required={k === 'nombre'} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
                  </div>
                ))}
              </div>
              <p className="text-sm text-suave">Correo de ingreso: {perfil.email}. Para cambiarlo, pídelo al administrador.</p>
              <div><button type="submit" className="ax-btn ax-btn--primary" disabled={busy}>Guardar datos</button></div>
            </form>
          </section>
        </>
      )}
    </>
  );
}

export default MiPerfil;
