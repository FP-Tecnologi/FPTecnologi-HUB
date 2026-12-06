'use client';
/*
 * FPTecnologi CRM — marco de la app: el mismo menú lateral y la misma cabecera del dashboard (estructura y clases ax-* de
 * apps/admin/src/components/shell: Layout, Sidebar, Header, HeaderUtils), pero con el menú fijo del CRM y sin selector de
 * marca, porque el CRM trabaja siempre con todas las marcas asignadas.
 *
 * Igual que en el dashboard: en celular el menú es un cajón (<html data-ax-drawer="open"> + fondo oscuro hermano del
 * .ax-sidebar) y en escritorio la hamburguesa lo contrae a un riel (<html data-ax-collapsed>, guardado en ax:collapsed).
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import { Icon } from '@/components/Icon';
import { Dropdown } from '@/components/Dropdown';
import { Avatar } from '@/components/Avatar';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { Campana } from '@/components/shell/Campana';
import { BotonTutorial, BotonVideo, Tutorial } from '@/components/tutorial/Tutorial';

/** Menú del CRM. Para agregar una pantalla: su ruta aquí (con barra final) y un ícono de components/Icon.tsx. */
const MENU: { seccion: string; items: { href: string; titulo: string; icono: string; roles?: string[]; asesorChat?: true }[] }[] = [
  {
    seccion: 'Comercial',
    items: [
      { href: '/inicio/', titulo: 'Inicio', icono: 'home' },
      { href: '/perfil/', titulo: 'Mi perfil', icono: 'id' },
    ],
  },
  {
    seccion: 'Ventas',
    items: [
      { href: '/embudo/', titulo: 'Embudo', icono: 'layout-grid' },
      { href: '/oportunidades/', titulo: 'Oportunidades', icono: 'diamond' },
      { href: '/empresas/', titulo: 'Empresas y contactos', icono: 'users-group', roles: ['comercial', 'jefe_comercial', 'admin'] },
      // Los `roles` repiten los de la API (dirección solo consulta embudo, oportunidades y reportes).
      { href: '/cotizaciones/', titulo: 'Cotizaciones', icono: 'article', roles: ['comercial', 'jefe_comercial', 'admin'] },
      { href: '/presupuestos/', titulo: 'Presupuestos', icono: 'files', roles: ['comercial', 'jefe_comercial', 'admin'] },
      { href: '/agenda/', titulo: 'Agenda', icono: 'book', roles: ['comercial', 'jefe_comercial', 'admin'] },
      // Solo quien la marca asignó como asesor del chat de su web (perfil vinculado a su usuario).
      { href: '/chat/', titulo: 'Chat de la web', icono: 'messages', asesorChat: true },
      { href: '/reportes/', titulo: 'Reportes', icono: 'article' },
    ],
  },
  {
    seccion: 'Campañas',
    items: [
      { href: '/landings/', titulo: 'Landing pages', icono: 'world', roles: ['comercial', 'jefe_comercial', 'admin'] },
      { href: '/mailing/', titulo: 'Mailing', icono: 'send', roles: ['comercial', 'jefe_comercial', 'admin'] },
      // Solo quien aprueba (jefe comercial o admin en alguna marca).
      { href: '/revision/', titulo: 'Revisión', icono: 'shield-check', roles: ['jefe_comercial', 'admin'] },
    ],
  },
  {
    seccion: 'Material de venta',
    items: [
      { href: '/recursos/', titulo: 'Recursos', icono: 'folders' },
      { href: '/presentaciones/', titulo: 'Presentaciones', icono: 'files' },
      { href: '/folletos/', titulo: 'Folletos', icono: 'files', roles: ['comercial', 'jefe_comercial', 'admin'] },
      { href: '/tarjetas/', titulo: 'Mi tarjeta digital', icono: 'id' },
    ],
  },
  {
    seccion: 'Administración',
    items: [{ href: '/comerciales/', titulo: 'Comerciales', icono: 'users-group', roles: ['jefe_comercial', 'admin'] }],
  },
];

const BURGER = (
  <svg className="ax-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" width={24} height={24} aria-hidden="true"><path d="M4 6l16 0" /><path d="M4 12l16 0" /><path d="M4 18l16 0" /></svg>
);
const SOL = (
  <svg className="ax-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" width={24} height={24} aria-hidden="true"><path d="M8 12a4 4 0 1 0 8 0a4 4 0 1 0 -8 0" /><path d="M3 12h1m8 -9v1m8 8h1m-9 8v1m-6.4 -15.4l.7 .7m12.1 -.7l-.7 .7m0 11.4l.7 .7m-12.1 -.7l-.7 .7" /></svg>
);
const LUNA = (
  <svg className="ax-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" width={24} height={24} aria-hidden="true"><path d="M12 3c.132 0 .263 0 .393 0a7.5 7.5 0 0 0 7.92 12.446a9 9 0 1 1 -8.313 -12.454l0 .008" /></svg>
);

/** Tema claro/oscuro y riel contraído, con las mismas claves `ax:*` que el dashboard. */
function useApariencia() {
  const [oscuro, setOscuro] = useState(false);
  const [contraido, setContraido] = useState(false);
  useEffect(() => {
    const D = document.documentElement;
    setOscuro(D.getAttribute('data-ax-theme') === 'dark');
    setContraido(D.hasAttribute('data-ax-collapsed'));
  }, []);
  const guardar = (k: string, v: string | null) => {
    try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* sin almacenamiento */ }
  };
  return {
    oscuro,
    contraido,
    alternarTema() {
      const sig = !oscuro;
      document.documentElement.setAttribute('data-ax-theme', sig ? 'dark' : 'light');
      guardar('ax:theme', sig ? 'dark' : 'light');
      setOscuro(sig);
    },
    alternarRiel() {
      const sig = !contraido;
      if (sig) document.documentElement.setAttribute('data-ax-collapsed', '');
      else document.documentElement.removeAttribute('data-ax-collapsed');
      guardar('ax:collapsed', sig ? '1' : null);
      setContraido(sig);
    },
  };
}

const ROL: Record<string, string> = { comercial: 'Comercial', jefe_comercial: 'Jefe comercial', direccion: 'Dirección', admin: 'Administrador' };

function Sidebar({ cajonAbierto, onMenu }: { cajonAbierto: boolean; onMenu: () => void }) {
  const ruta = usePathname() || '/';
  const { marcas } = useAuth();
  const ref = useRef<HTMLElement>(null);
  const [asesorChat, setAsesorChat] = useState(false);
  useEffect(() => {
    api.get<unknown[]>('/crm/chat/marcas', { marcaId: null }).then((m) => setAsesorChat(m.length > 0)).catch(() => setAsesorChat(false));
  }, []);
  useFocusTrap(ref, cajonAbierto, '.ax-sidebar__nav a');
  const activo = (href: string) => ruta === href || ruta === href.slice(0, -1);

  return (
    <aside className="ax-sidebar" role="navigation" aria-label="Menú principal" ref={ref}>
      <div className="ax-sidebar__brand">
        <Link className="ax-sidebar__logo" href="/inicio/" aria-label="CRM FPTecnologi, inicio">
          {/* Contraído se ve solo el rombo: las dos imágenes conviven y el CSS del sistema decide cuál mostrar. */}
          <img className="ax-sidebar__logo-full" src="/logo-fptecnologi.svg" alt="FPTecnologi" width={150} style={{ height: 'auto', maxWidth: '100%' }} />
          <img className="ax-sidebar__logo-icon" src="/logo-fptecnologi-icon.svg" alt="FPTecnologi" width={32} height={32} />
        </Link>
        <button type="button" className="ax-nav-toggle ax-icon-btn" onClick={onMenu} aria-label="Mostrar u ocultar el menú">{BURGER}</button>
      </div>

      {/* En lugar del selector de marca del dashboard: el CRM trabaja con todas las marcas asignadas a la vez. */}
      <div className="ax-marcaswitch" style={{ padding: 'var(--ax-space-3) var(--ax-space-4)', borderBottom: '1px solid var(--ax-border)' }}>
        <div className="ax-cluster" style={{ gap: 'var(--ax-space-2)', alignItems: 'center' }}>
          <span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--ax-accent)' }} />
          <b style={{ fontSize: 'var(--ax-text-sm)', color: 'var(--ax-text-strong)' }}>CRM comercial</b>
        </div>
        {marcas.length > 0 && (
          <p style={{ margin: 'var(--ax-space-1) 0 0', fontSize: 'var(--ax-text-xs)', color: 'var(--ax-text-muted)' }}>
            {marcas.map((m) => m.marca.nombre).join(' · ')}
          </p>
        )}
      </div>

      <nav className="ax-sidebar__nav" role="tree" aria-label="Menú">
        {/* Cada quien ve solo lo que su rol permite en alguna marca; una sección sin nada no se muestra. */}
        {MENU.map((s) => ({ ...s, items: s.items.filter((it) => (!it.asesorChat || asesorChat) && (!it.roles || marcas.some((m) => it.roles!.includes(m.rol.nombre.toLowerCase())))) })).filter((s) => s.items.length).map((s) => (
          <div key={s.seccion}>
            <p className="ax-sidebar__section" role="presentation">{s.seccion}</p>
            {s.items.map((it) => {
              const esActivo = activo(it.href);
              const cls = ['ax-nav__item'];
              if (esActivo) cls.push('ax-nav__item--active', 'is-active');
              return (
                <Link key={it.href} className={cls.join(' ')} role="treeitem" aria-level={1} aria-current={esActivo ? 'page' : undefined} href={it.href}>
                  <span className="ax-nav__bar" aria-hidden="true"></span>
                  <Icon name={it.icono} className="ax-nav__icon" />
                  <span className="ax-nav__label">{it.titulo}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
    </aside>
  );
}

function Header({ onMenu, apariencia }: { onMenu: () => void; apariencia: ReturnType<typeof useApariencia> }) {
  const { usuario, marcas, salir } = useAuth();
  const roles = [...new Set(marcas.map((m) => ROL[m.rol.nombre.toLowerCase()] ?? m.rol.nombre))];
  const detalle = `${roles.join(' / ') || 'Comercial'} · ${marcas.length} ${marcas.length === 1 ? 'marca' : 'marcas'}`;

  return (
    <header className="ax-header" role="banner">
      <button type="button" className="ax-nav-toggle ax-icon-btn" onClick={onMenu} aria-label="Mostrar u ocultar el menú" aria-expanded={!apariencia.contraido}>
        {BURGER}
      </button>
      <span className="ax-header__spacer"></span>
      <BotonTutorial />
      <BotonVideo />
      <Campana />
      <button type="button" className="ax-theme-toggle ax-icon-btn" onClick={apariencia.alternarTema} aria-pressed={apariencia.oscuro} aria-label="Modo oscuro">
        {apariencia.oscuro ? SOL : LUNA}
      </button>
      <Dropdown
        className="ax-profile"
        panelClassName="ax-dropdown ax-profile__menu"
        trigger={({ open, triggerProps }) => (
          <button type="button" className="ax-profile__trigger has-meta" aria-label="Menú de la cuenta" {...triggerProps} aria-expanded={open}>
            <span className="ax-profile__meta" style={{ textAlign: 'right' }}>
              <b>{usuario?.nombre || usuario?.email || 'Cuenta'}</b>
              <small>{detalle}</small>
            </span>
            <Avatar className="ax-avatar ax-profile__avatar" nombre={usuario?.nombre} email={usuario?.email} avatarUrl={usuario?.avatarUrl} size={32} />
          </button>
        )}
      >
        <div className="ax-profile__card">
          <Avatar className="ax-avatar" nombre={usuario?.nombre} email={usuario?.email} avatarUrl={usuario?.avatarUrl} size={40} />
          <span className="ax-profile__card-meta"><b>{usuario?.nombre || 'Cuenta'}</b><small>{usuario?.email || ''}</small></span>
        </div>
        <div className="ax-dropdown__divider" role="separator"></div>
        <Link className="ax-dropdown__item" role="menuitem" href="/perfil/">Mi perfil</Link>
        <button type="button" className="ax-dropdown__item ax-dropdown__item--danger" role="menuitem" onClick={() => void salir()} style={{ width: '100%', textAlign: 'start', background: 'none', border: 'none', cursor: 'pointer' }}>
          Cerrar sesión
        </button>
      </Dropdown>
    </header>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const ruta = usePathname();
  const apariencia = useApariencia();
  const [cajon, setCajon] = useState(false);
  const esCelular = useMediaQuery('(max-width: 767.98px)');

  // Al pasar a escritorio o cambiar de página, el cajón se cierra.
  useEffect(() => { if (!esCelular) setCajon(false); }, [esCelular]);
  useEffect(() => setCajon(false), [ruta]);

  useEffect(() => {
    const D = document.documentElement;
    if (cajon) { D.setAttribute('data-ax-drawer', 'open'); document.body.style.overflow = 'hidden'; }
    else { D.removeAttribute('data-ax-drawer'); document.body.style.overflow = ''; }
    if (!cajon) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setCajon(false); };
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('keydown', esc); D.removeAttribute('data-ax-drawer'); document.body.style.overflow = ''; };
  }, [cajon]);

  const onMenu = () => (esCelular ? setCajon((v) => !v) : apariencia.alternarRiel());

  return (
    <>
      <div className="ax-ambient" aria-hidden="true"><i></i></div>
      <div className="ax-layout">
        <Sidebar cajonAbierto={cajon} onMenu={onMenu} />
        <div className={`ax-backdrop${cajon ? ' is-visible' : ''}`} data-ax-drawer-scrim aria-hidden="true" onClick={() => setCajon(false)}></div>
        <div className="ax-shell">
          <Header onMenu={onMenu} apariencia={apariencia} />
          <main className="ax-main" id="ax-main">
            <div className="flex flex-col gap-6">{children}</div>
          </main>
        </div>
      </div>
      <Tutorial />
    </>
  );
}
