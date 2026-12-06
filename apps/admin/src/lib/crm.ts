/*
 * El CRM comercial es una app aparte (crm.fptecnologi.com): el dashboard solo enlaza a él.
 * NEXT_PUBLIC_CRM_URL lo fija al compilar; sin ella, el CRM local en desarrollo y el de producción al publicar.
 */
export const CRM_URL = (process.env.NEXT_PUBLIC_CRM_URL ?? (process.env.NODE_ENV === 'development' ? 'http://localhost:3010' : 'https://crm.fptecnologi.com')).replace(/\/$/, '');

/** Roles que trabajan en el CRM (los mismos que la API acepta en /crm/*). */
export const ROLES_CRM = ['admin', 'jefe_comercial', 'comercial'];

/** Enlace a una oportunidad dentro del CRM, con su marca. */
export const enlaceOportunidad = (id: string, marcaId?: string | null) => `${CRM_URL}/oportunidades/?id=${encodeURIComponent(id)}${marcaId ? `&marca=${encodeURIComponent(marcaId)}` : ''}`;
