# Plan: Espacio Comercial (dashboard) y app CRM (después)

Decidido el 2026-12-03. Leads (`centralizacion-leads`) queda **fuera**: es otra herramienta.

## Decisión

- **Misma base de datos (Supabase ERP) y misma API.** Nada de base nueva ni sincronización: lo que falte del CRM son
  tablas nuevas con `marcaId`, como todo lo demás. La base local es solo para desarrollo.
- **Fase 1:** un espacio Comercial **cerrado** dentro del dashboard actual.
- **Fase 2 (más adelante):** sacarlo a su propia app `apps/crm` en un subdominio (p. ej. `crm.fptecnologi.com`), consumiendo
  la misma API. La fase 1 se construye para que ese paso sea solo mover pantallas.

## Lo que ya existe (no se rehace)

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

## Fase 1 — tareas

### 1. Espacio cerrado
- Si **todas** las marcas del usuario tienen rol `comercial`/`jefe_comercial` (y no es super admin): siempre en Comercial,
  sin selector de vista ni de marca; las rutas fuera de la sección `COMERCIAL` redirigen a `/comercial/inicio`.
- Quien tenga además otro rol (marketing, admin, dirección) conserva el selector como hoy.
- La API ya limita por rol (`MarcaRolGuard`); esto es solo para que no se pierdan en el menú.
- Encabezado propio «Comercial» (sin el nombre de una marca) para que se sienta como otra herramienta.

### 2. Todo multimarca por defecto
- Endpoints `/<modulo>/global` siguiendo el patrón de `crm-global.controller.ts` (marcas y roles del token, `marcaId IN (…)`,
  el filtro de la query solo recorta) para: folletos, recursos, cotizaciones, presupuestos, leads del cotizador,
  contactos web y tickets.
- En el front, esas páginas usan «Todas mis marcas» por defecto, con filtro y etiqueta de marca por fila. Crear algo nuevo
  pide la marca en el formulario (no la toma de la marca activa).

### 3. Material de venta en una sola página
- `/comercial/material`: folletos + recursos de marca + recursos del equipo juntos, con búsqueda y filtros por marca,
  fabricante y tipo; copiar enlace del folleto para enviarlo al cliente.

### 4. Inicio comercial
- Lo del día: tareas y seguimientos vencidos, oportunidades por cerrar, leads/contactos nuevos sin atender, por marca.
- Metas por mes y comparación entre marcas (pendiente ya anotado en PENDIENTES.md).

### 5. Preparar la fase 2
- Agrupar las rutas que usa Comercial bajo un prefijo estable de la API (o documentar la lista) y no meter lógica de
  negocio en el front, para que `apps/crm` solo tenga que copiar pantallas.

## Orden sugerido
1 → 2 (empezar por folletos y recursos) → 3 → 4. Cada paso se verifica (tsc + navegador) y sube a develop/main por separado.

## Abierto
- ¿Qué roles exactos entran cerrados? Propuesta: `comercial` y `jefe_comercial`; `direccion` mantiene el selector.
- ¿Qué más necesita el CRM (cotizaciones con PDF, actividades, metas)? Se define al terminar la fase 1.
