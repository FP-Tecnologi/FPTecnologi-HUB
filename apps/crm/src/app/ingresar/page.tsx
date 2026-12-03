'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { ApiError, tokenStore } from '@/lib/api';

type Paso = { tipo: 'clave' } | { tipo: 'otp' | 'totp'; email: string };

const campo = 'w-full rounded-lg border border-linea bg-white px-3 py-2.5 text-[15px] outline-none focus:border-brand';

export default function Ingresar() {
  const router = useRouter();
  const { login, verificarOtp, verificarTotp } = useAuth();
  const [paso, setPaso] = useState<Paso>({ tipo: 'clave' });
  const [email, setEmail] = useState('');
  const [clave, setClave] = useState('');
  const [codigo, setCodigo] = useState('');
  const [confiar, setConfiar] = useState(true);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (tokenStore.access()) router.replace('/inicio/');
  }, [router]);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      if (paso.tipo === 'clave') {
        const r = await login(email.trim(), clave);
        if (r.requiresOtp) { setPaso({ tipo: 'otp', email: r.email }); return; }
        if (r.requiresTotp) { setPaso({ tipo: 'totp', email: r.email }); return; }
      } else if (paso.tipo === 'otp') {
        await verificarOtp(paso.email, codigo.trim(), confiar);
      } else {
        await verificarTotp(paso.email, codigo.trim(), confiar);
      }
      router.replace('/inicio/');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo conectar con el servidor. Revisa tu internet.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center gap-3">
          <img src="/favicon.svg" alt="" className="size-10" />
          <div>
            <p className="text-lg font-semibold leading-tight">CRM comercial</p>
            <p className="text-sm text-suave">FPTecnologi & System</p>
          </div>
        </div>

        <form onSubmit={enviar} className="space-y-4 rounded-2xl border border-linea bg-white p-6 shadow-sm">
          {paso.tipo === 'clave' ? (
            <>
              <h1 className="text-xl font-semibold">Ingresa con tu cuenta</h1>
              <p className="text-sm text-suave">Es la misma cuenta del dashboard.</p>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">Correo</span>
                <input className={campo} type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">Contraseña</span>
                <input className={campo} type="password" autoComplete="current-password" required value={clave} onChange={(e) => setClave(e.target.value)} />
              </label>
            </>
          ) : (
            <>
              <h1 className="text-xl font-semibold">Código de verificación</h1>
              <p className="text-sm text-suave">
                {paso.tipo === 'otp' ? `Te enviamos un código a ${paso.email}.` : 'Escribe el código de tu app de autenticación.'}
              </p>
              <input
                className={`${campo} text-center text-lg tracking-[0.3em]`}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={8}
                required
                autoFocus
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))}
                aria-label="Código"
              />
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={confiar} onChange={(e) => setConfiar(e.target.checked)} className="size-4 accent-brand" />
                No pedir el código en este equipo
              </label>
            </>
          )}

          {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

          <button
            type="submit"
            disabled={enviando}
            className="w-full rounded-lg bg-brand px-4 py-2.5 font-medium text-white transition-colors hover:bg-brand-dark disabled:opacity-60"
          >
            {enviando ? 'Un momento…' : paso.tipo === 'clave' ? 'Ingresar' : 'Verificar'}
          </button>

          {paso.tipo !== 'clave' && (
            <button type="button" onClick={() => { setPaso({ tipo: 'clave' }); setCodigo(''); setError(''); }} className="w-full text-sm text-suave hover:text-tinta">
              Volver
            </button>
          )}
        </form>
      </div>
    </main>
  );
}
