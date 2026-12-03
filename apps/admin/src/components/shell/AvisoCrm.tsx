'use client';
/*
 * Quien solo tiene rol comercial (o jefe comercial) trabaja en el CRM aparte: en vez del panel ve este aviso.
 * Se activa únicamente si el dashboard se compiló con NEXT_PUBLIC_CRM_URL (ponerla cuando el CRM ya esté publicado).
 * «Mi cuenta» sigue disponible. Es orientación, no control de acceso: los permisos los valida la API.
 */
import { type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';

const CRM_URL = process.env.NEXT_PUBLIC_CRM_URL;
const ROLES = ['comercial', 'jefe_comercial'];

export function AvisoCrm({ children }: { children: ReactNode }) {
  const { marcas, esSuperAdmin } = useAuth();
  const pathname = usePathname() || '/';
  const soloComercial = !esSuperAdmin && marcas.length > 0 && marcas.every((m) => ROLES.includes(m.rol.nombre.toLowerCase()));
  if (!CRM_URL || !soloComercial || pathname.startsWith('/cuenta')) return <>{children}</>;

  return (
    <section className="ax-card" aria-labelledby="aviso-crm">
      <div className="ax-card__body" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--ax-space-4)', textAlign: 'center', paddingBlock: 'var(--ax-space-8)' }}>
        <h1 id="aviso-crm" className="ax-page-head__title">Tu trabajo está en el CRM comercial</h1>
        <p style={{ margin: 0, color: 'var(--ax-text-muted)' }}>Ingresa con la misma cuenta y contraseña que usas aquí.</p>
        <div className="ax-cluster" style={{ gap: 'var(--ax-space-3)', justifyContent: 'center', flexWrap: 'wrap' }}>
          <a className="ax-btn ax-btn--primary" href={CRM_URL}>Abrir el CRM</a>
          <Link className="ax-btn ax-btn--secondary" href="/cuenta">Mi cuenta</Link>
        </div>
      </div>
    </section>
  );
}
