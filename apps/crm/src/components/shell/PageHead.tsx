'use client';
/*
 * FPTecnologi CRM — encabezado de página (título, subtítulo, acciones), el mismo `.ax-page-head` del dashboard pero sin
 * migas (el CRM tiene un solo nivel). Debajo va la barra de marca: las pantallas copiadas del dashboard trabajan sobre
 * una marca a la vez y así se ve y se cambia con cuál. `sinMarca` la oculta en las que juntan todas las marcas.
 */
import { type ReactNode } from 'react';
import { BarraMarca } from '../ui';

export function PageHead({
  title,
  subtitle,
  actions,
  sinMarca = false,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  sinMarca?: boolean;
}) {
  return (
    <div className="ax-page-head flex flex-col gap-3">
      <div className="ax-page-head__row">
        <div>
          <h1 className="ax-page-head__title">{title}</h1>
          {subtitle && <p className="ax-page-head__subtitle">{subtitle}</p>}
        </div>
        {actions && <div className="ax-page-head__actions">{actions}</div>}
      </div>
      {!sinMarca && <BarraMarca />}
    </div>
  );
}

export default PageHead;
