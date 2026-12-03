# apps/crm — CRM comercial (crm.fptecnologi.com)

Herramienta del equipo comercial, separada del dashboard. Es una exportación estática de Next 16 (`out/`, sin Node en el hosting). Todos los datos
vienen de la **API central** (`NEXT_PUBLIC_API_URL`) con la misma cuenta del dashboard. No tiene base de datos propia. Plan:
[`docs/PLAN-ESPACIO-COMERCIAL.md`](../../docs/PLAN-ESPACIO-COMERCIAL.md).

- **Quién entra:** usuarios con rol `comercial`, `jefe_comercial`, `direccion` o `admin` en alguna marca, y el super admin (`ROLES_CRM` en `src/lib/auth.tsx`).
  Los demás ven «Tu cuenta no tiene acceso». La API sigue mandando: cada endpoint valida el rol con `MarcaRolGuard`.
- **Sin marca activa:** el CRM muestra siempre todas las marcas asignadas. `usePorMarca` (`src/lib/porMarca.ts`) pide lo mismo a cada marca con
  su `x-marca-id` y junta las respuestas; si una falla, se avisa y se muestran las demás.
- **Sesión:** tokens en `localStorage` (`crm:auth:*`), renovación automática ante un 401; si no se puede renovar, vuelve a `/ingresar/`.
- **CORS:** la API acepta el origen `CRM_ORIGIN` (en local, `http://localhost:3010`).
- Pantallas: `/inicio` (marcas y enlaces), `/material` (folletos + recursos del equipo), `/tarjetas` (tarjetas digitales con su QR).

Comandos: `npm run dev` (puerto 3010) · `npm run build` (deja `out/`) · `npm run lint` (tsc).
