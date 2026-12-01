import BannerPagina from '@/components/BannerPagina';
import CheckoutForm from '@/components/tienda/CheckoutForm';
import { meta } from '@/lib/seo';

export const metadata = { ...meta('Finalizar compra', 'Confirma tu pedido en la tienda de Fimav Perú.', '/finalizar-compra'), robots: { index: false } };

export default function FinalizarCompraPage() {
  return (
    <main id="contenido">
      <BannerPagina eyebrow="Compra" titulo="Finalizar" resaltado="compra" migas={[{ texto: 'Tienda', href: '/tienda' }, { texto: 'Carrito', href: '/carrito' }]} imagen="/fotos/escritorios-2.jpg" />
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6"><CheckoutForm /></section>
    </main>
  );
}
