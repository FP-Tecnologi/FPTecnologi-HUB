// App de Node (cPanel → Websites & Apps → Node.js, desplegada desde GitHub): `npm run build` y `npm run start`.
// Todo el dato viene de la API central (NEXT_PUBLIC_API_URL, se lee al compilar) con la sesión del usuario.

// El CRM nunca se muestra dentro de un iframe de otra web.
const SEGURIDAD = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), usb=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  trailingSlash: true,
  images: { unoptimized: true },
  poweredByHeader: false,
  async headers() {
    return [
      { source: '/:path*', headers: SEGURIDAD },
      // El service worker nunca se cachea, para que las versiones nuevas lleguen al instante.
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' }] },
    ];
  },
  // Menos RAM en el build: el contenedor del hosting mata el proceso («Killed») si se pasa de memoria.
  experimental: { webpackMemoryOptimizations: true, cpus: 1 },
};
export default nextConfig;
