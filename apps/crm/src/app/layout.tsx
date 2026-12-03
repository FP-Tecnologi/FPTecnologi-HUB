import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { AuthProvider } from '@/lib/auth';
import { EstadoConexion } from '@/components/shell/EstadoConexion';
import './globals.css';

/*
 * Antes de pintar: tema claro/oscuro (el mismo `ax:theme` del sistema de diseño del dashboard), idioma y el estilo
 * «Separado» fijo, para que no parpadee. Versión corta del script de apps/admin/app/layout.tsx.
 */
const ANTI_FLASH = `
(function () {
  var D = document.documentElement, t = null, oscuro = false;
  try { t = window.localStorage.getItem('ax:theme'); } catch (e) {}
  try { oscuro = window.matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) {}
  D.setAttribute('data-ax-theme', (!t || t === 'system') ? (oscuro ? 'dark' : 'light') : t);
  D.setAttribute('lang', 'es');
  D.setAttribute('dir', 'ltr');
  D.setAttribute('data-ax-shell-style', 'detached');
  try { if (window.localStorage.getItem('ax:collapsed') === '1') D.setAttribute('data-ax-collapsed', ''); } catch (e) {}
})();
`;

export const metadata: Metadata = {
  title: { default: 'CRM · FPTecnologi', template: '%s · CRM FPTecnologi' },
  description: 'Herramienta del equipo comercial de FPTecnologi.',
  robots: { index: false, follow: false },
  manifest: '/manifest.webmanifest',
  icons: { icon: '/favicon.svg', apple: '/pwa/icon-192.png' },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0A0C11' },
    { media: '(prefers-color-scheme: light)', color: '#FCFBF9' },
  ],
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // El script cambia atributos de <html> antes de que React hidrate: la diferencia es a propósito.
    <html lang="es" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: ANTI_FLASH }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600&display=swap" rel="stylesheet" />
      </head>
      <body>
        <AuthProvider>{children}</AuthProvider>
        <EstadoConexion />
      </body>
    </html>
  );
}
