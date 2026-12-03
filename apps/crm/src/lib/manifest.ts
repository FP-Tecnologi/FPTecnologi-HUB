/*
 * El dashboard usa su menú (nav-manifest) para enlazar «Ver en <módulo>» desde una oportunidad que vino de una
 * solicitud web. Ese módulo vive en el dashboard, no en el CRM: aquí el índice está vacío y el enlace no se muestra.
 */
export interface NavNode { id: string; slug: string; title: string }
export const manifest = { byId: new Map<string, NavNode>() };
export const hrefForSlug = (slug: string) => `/${slug}/`;
