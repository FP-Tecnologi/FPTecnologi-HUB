/** @type {import('next').NextConfig} */
// App estática: `npm run build` deja todo en out/ para subirlo a crm.fptecnologi.com (sin Node). Todo el dato viene de la API
// central (NEXT_PUBLIC_API_URL) con la sesión del usuario. Cabeceras de seguridad: public/.htaccess.
const nextConfig = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  poweredByHeader: false,
};
export default nextConfig;
