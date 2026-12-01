import { ViewTransition } from 'react';

// Transición de página: la que sale se desvanece hacia arriba y la nueva entra subiendo (CSS en globals.css, «.pagina»).
// El template se monta de nuevo en cada navegación, así que enter/exit se disparan en todas las páginas.
export default function Template({ children }: { children: React.ReactNode }) {
  return <ViewTransition enter="pagina" exit="pagina" default="none">{children}</ViewTransition>;
}
