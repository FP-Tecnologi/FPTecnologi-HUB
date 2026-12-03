'use client';
import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { Shell } from '@/components/shell/Shell';
import { MarcaPantallaProvider } from '@/lib/marcaPantalla';

/** Todas las pantallas con sesión: el marco del dashboard (menú lateral + cabecera) con el menú del CRM. */
export default function AppLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { usuario, marcas, marcasListas, cargando, salir } = useAuth();

  useEffect(() => {
    if (!cargando && !usuario) router.replace('/ingresar/');
  }, [cargando, usuario, router]);

  if (cargando || !usuario) return null;

  if (marcasListas && marcas.length === 0) {
    return (
      <main className="ax-center" style={{ minBlockSize: '100dvh', padding: 'var(--ax-space-4)' }}>
        <section className="ax-card" style={{ maxInlineSize: 440, textAlign: 'center' }}>
          <div className="ax-card__body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--ax-space-3)', alignItems: 'center' }}>
            <h1 style={{ fontSize: 'var(--ax-text-xl)' }}>Tu cuenta no tiene acceso al CRM</h1>
            <p style={{ color: 'var(--ax-text-muted)' }}>
              El CRM es para el equipo comercial. Pide a un administrador que te asigne el rol comercial en alguna marca.
            </p>
            <button type="button" className="ax-btn ax-btn--secondary" onClick={() => void salir()}>Cerrar sesión</button>
          </div>
        </section>
      </main>
    );
  }

  return <MarcaPantallaProvider><Shell>{children}</Shell></MarcaPantallaProvider>;
}
