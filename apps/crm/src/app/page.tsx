'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { tokenStore } from '@/lib/api';

/** La raíz solo reparte: con sesión al inicio, sin ella al ingreso. */
export default function Raiz() {
  const router = useRouter();
  useEffect(() => {
    router.replace(tokenStore.access() ? '/inicio/' : '/ingresar/');
  }, [router]);
  return null;
}
