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
- **Diseño = el del dashboard.** `src/styles/` es copia de `apps/admin/src/styles` (clases `ax-*`, tokens, modo claro/oscuro con `ax:theme`).
  Las pantallas de ingreso (`src/screens/auth/`: ingreso, código por correo, código de app, restablecer) son copia de las del dashboard con
  rutas `/ingresar/*` y textos del CRM; `src/lib/auth.tsx` usa los mismos nombres que su `AuthContext` para no tocarlas. Si cambia el diseño
  del dashboard, copiar de nuevo esas carpetas.
- **Menú y cabecera = los del dashboard** (`src/components/shell/Shell.tsx`): misma estructura y clases que su `Layout`/`Sidebar`/`Header`
  (cajón en celular, riel contraído en escritorio con `ax:collapsed`, tema, menú de la cuenta), pero con el menú fijo `MENU` del CRM y sin
  selector de marca. Para una pantalla nueva: agregar su ruta e ícono (`src/components/Icon.tsx`) a `MENU`. `Icon`, `Dropdown`, `Avatar` y
  los hooks de `src/hooks/` son copia del dashboard.
- **Ojo con los márgenes:** `base.css` del sistema tiene `* { margin: 0 }` sin capa, que gana a las clases `m*-` de Tailwind. Separar bloques con
  `flex` + `gap`; si hace falta un margen o tamaño de título, usar la variante con `!` (`mt-4!`, `text-lg!`).

Comandos: `npm run dev` (puerto 3010) · `npm run build` (deja `out/`) · `npm run lint` (tsc).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
