'use client';
import { useEffect, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Contact, FolderOpen, House, LogOut } from 'lucide-react';
import { useAuth } from '@/lib/auth';

const MENU = [
  { href: '/inicio/', label: 'Inicio', icono: House },
  { href: '/material/', label: 'Material de venta', icono: FolderOpen },
  { href: '/tarjetas/', label: 'Mis tarjetas', icono: Contact },
];

/** Marco de todas las pantallas con sesión: menú propio del CRM, sin opciones de tienda ni de web. */
export default function AppLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const ruta = usePathname();
  const { usuario, marcas, marcasListas, cargando, salir } = useAuth();

  useEffect(() => {
    if (!cargando && !usuario) router.replace('/ingresar/');
  }, [cargando, usuario, router]);

  if (cargando || !usuario) return null;

  if (marcasListas && marcas.length === 0) {
    return (
      <main className="grid min-h-dvh place-items-center px-4">
        <div className="max-w-md rounded-2xl border border-linea bg-surface p-6 text-center shadow-sm">
          <h1 className="text-lg! font-semibold">Tu cuenta no tiene acceso al CRM</h1>
          <p className="mt-2! text-sm text-suave">
            El CRM es para el equipo comercial. Pide a un administrador que te asigne el rol comercial en alguna marca.
          </p>
          <button onClick={() => void salir()} className="mt-5! rounded-lg border border-linea px-4 py-2 text-sm font-medium hover:bg-fondo">
            Cerrar sesión
          </button>
        </div>
      </main>
    );
  }

  const activo = (href: string) => ruta === href || ruta === href.slice(0, -1);

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[240px_1fr]">
      <aside className="sticky top-0 z-10 border-b border-linea bg-surface md:h-dvh md:border-r md:border-b-0">
        <div className="flex items-center gap-2.5 px-5 py-4">
          <img src="/favicon.svg" alt="" className="size-8" />
          <div className="leading-tight">
            <p className="font-semibold">CRM comercial</p>
            <p className="text-xs text-suave">FPTecnologi & System</p>
          </div>
          <button onClick={() => void salir()} aria-label="Cerrar sesión" className="ml-auto! rounded-lg p-2 text-suave hover:bg-fondo hover:text-tinta md:hidden">
            <LogOut className="size-5" aria-hidden />
          </button>
        </div>
        <nav aria-label="Menú" className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:pb-0">
          {MENU.map(({ href, label, icono: Icono }) => (
            <Link
              key={href}
              href={href}
              aria-current={activo(href) ? 'page' : undefined}
              className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                activo(href) ? 'bg-brand/10 text-brand-dark' : 'text-suave hover:bg-fondo hover:text-tinta'
              }`}
            >
              <Icono className="size-4" aria-hidden />
              {label}
            </Link>
          ))}
        </nav>
        <div className="hidden border-t border-linea px-5 py-4 md:absolute md:inset-x-0 md:bottom-0 md:block">
          <p className="truncate text-sm font-medium">{usuario.nombre || usuario.email}</p>
          <p className="truncate text-xs text-suave">{usuario.email}</p>
          <button onClick={() => void salir()} className="mt-3! flex items-center gap-2 text-sm text-suave hover:text-tinta">
            <LogOut className="size-4" aria-hidden /> Cerrar sesión
          </button>
        </div>
      </aside>
      <main className="flex min-w-0 flex-col gap-6 px-4 py-6 md:px-8 md:py-8">{children}</main>
    </div>
  );
}
