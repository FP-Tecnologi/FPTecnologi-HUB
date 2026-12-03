# Plan: CRM comercial (`apps/crm`, crm.fptecnologi.com)

Decidido el 2026-12-03. Leads (`centralizacion-leads`) queda **fuera**: es otra herramienta.

## Decisión (actualizada el mismo día)

- **App aparte desde ya:** `apps/crm`, en el subdominio `crm.fptecnologi.com`. El comercial solo ve esa herramienta, sin opciones de tienda ni
  de web (eso queda para marketing en el dashboard). El admin la maneja desde el dashboard (usuarios, roles, marcas asignadas, material).
- **Misma base de datos (Supabase ERP) y misma API, con la misma cuenta.** No hay base nueva ni sincronización: lo que falte se agrega como
  tablas con `marcaId` y endpoints de la API. La base local es solo para desarrollo.
- **Ve solo sus marcas:** las que tiene asignadas con rol comercial. Si el admin le asigna una marca nueva, aparece sola en el CRM.
- **Rol comercial = solo CRM.** En el dashboard la vista Comercial sigue existiendo para quien tiene varios roles.
- Estática (como Quamtu): no ocupa una app de Node en cPanel.

## Hecho (2026-12-03)

- `apps/crm` con ingreso (contraseña + código por correo o app), menú propio y tres pantallas: **Inicio** (marcas asignadas con enlace a
  su web), **Material de venta** (folletos de todas sus marcas con enlace para el cliente + recursos del equipo de sus marcas y generales,
  con búsqueda y filtros) y **Mis tarjetas** (tarjeta digital de cada marca, enlace y QR).
- API: CORS para `CRM_ORIGIN`. Despliegue en `docs/DESPLIEGUE-CPANEL.md` → «CRM comercial».

## Siguiente (en este orden)

1. **Desplegar** en `crm.fptecnologi.com` y probar con una cuenta comercial real.
2. **Llevar el CRM del dashboard** (embudo, oportunidades, empresas, agenda, reportes) a la app, usando `/crm/global/*`.
3. **Enlaces y presentaciones por marca:** un apartado donde marketing/admin carga enlaces útiles (web, catálogos, formularios, redes) y
   presentaciones por marca, y el comercial los copia en un clic. Necesita un modelo nuevo (p. ej. `EnlaceComercial` con `marcaId`).
4. **Cotizaciones y presupuestos** de sus marcas (los endpoints ya existen por marca).
5. **Leads del cotizador y contactos web** asignados a él.
6. **Editar su tarjeta** desde el CRM (hoy solo la ve y comparte).
7. Si algo pide muchas llamadas por marca, crear su endpoint `/<modulo>/global` como `crm-global.controller.ts`.
8. En el dashboard, quien solo tiene rol comercial deja de ver el panel y se le muestra el enlace al CRM.

---

## Contexto: lo que ya había en el dashboard

- Vista Comercial como **tercer modo del selector** (AGENTS.md → «Vista Comercial»): sección `COMERCIAL` del
  `nav-manifest.json` con Inicio comercial, CRM, Captación, Cotizaciones, Campañas y mailing, Material de venta (folletos,
  recursos). Las páginas de otros grupos entran por nodos `alias`.
- Quien solo tiene `comercial`/`jefe_comercial` entra a Comercial por defecto (`ROLES_SOLO_COMERCIAL` en `AuthContext`),
  **pero puede salir** con el selector a la vista de cada marca.
- Multimarca real solo en el CRM (`/crm/global/*`, `useAlcanceMarcas`). Folletos, recursos, cotizaciones, presupuestos,
  leads del cotizador, contactos y tickets siguen siendo **por marca activa**.

## Qué falta (el problema que ve el usuario)

1. El comercial puede cambiar de vista y ver opciones que no son suyas (tienda, web).
2. Para ver el material o las cotizaciones de otra marca tiene que cambiar la marca activa: se confunde.
3. El material está repartido (Folletos, Recursos de la marca, Recursos del equipo).
