import type { ReactNode } from 'react';

/** Pantallas de ingreso: sin menú, con el brillo de fondo del dashboard (como su grupo (bare)). */
export default function IngresarLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="ax-ambient" aria-hidden="true"><i></i></div>
      {children}
    </>
  );
}
