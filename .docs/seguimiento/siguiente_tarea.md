## Próxima tarea: [15.1] Paginación en el componente DataTable compartido

**Estado:** vuelve a ser la siguiente tarea en orden numérico del plan — las dos últimas priorizaciones explícitas de la usuaria (`[11.3]`, `[18.1]`) ya están cerradas. Si la usuaria no repriorizó nada nuevo, esta es la que sigue.

**Descripción (de `plan_de_trabajo.md`):** `DataTable` (componente estandarizado para toda tabla del sistema, `desiciones.md`) hoy no pagina — cualquier tabla con muchas filas (el caso disparador es "Solicitudes pendientes de aprobación de ingreso", que puede acumularse sin límite) renderiza todas las filas de una. Agregar `getPaginationRowModel` de TanStack Table al componente compartido (controles de página anterior/siguiente + tamaño de página, ej. 20 filas por defecto), beneficiando automáticamente a todas las pantallas que ya usan `DataTable` (jugadores, donaciones, enemigos, historial personal, solicitudes pendientes), no solo a la señalada.

**Verificación esperada:** con más de 20 registros en "Solicitudes pendientes de aprobación", la tabla muestra solo la primera página y permite navegar a las siguientes sin romper el buscador global ni el ordenamiento por columna ya existentes.

**Prueba unitaria:** no aplica prueba de backend (cambio de UI); test de componente de `DataTable` (Testing Library, patrón ya establecido en `[10.1]`/`[11.3]`) verificando que con más filas que el tamaño de página, solo se renderiza la cantidad esperada y que el botón "Siguiente" avanza la página.

### Estado actual (punto de partida)

- `DataTable` vive en `frontend/src/components/DataTable/DataTable.tsx`, ya usa `useReactTable` de TanStack Table con `getCoreRowModel`, `getSortedRowModel` y `getFilteredRowModel` (ordenamiento + búsqueda global ya funcionando, `state: { sorting, globalFilter }`). Falta únicamente agregar `getPaginationRowModel` al array de row models y el `state.pagination` correspondiente (`useState<PaginationState>` o el manejo por defecto de TanStack, a definir con criterio).
- Componente usado (sin cambios de API esperados en los consumidores) por: jugadores (`PlayersPage`), donaciones (`DonationsPage`), enemigos (`EnemiesPage`), historial personal, y `PendingUsersPage` (el caso disparador mencionado en la descripción).
- Advertencia de lint ya preexistente y no relacionada en este archivo: `DataTable.tsx:32` tiene un warning de React Compiler ("Compilation Skipped: Use of incompatible library") por el uso de `useReactTable()` — no bloquea, no hace falta resolverlo como parte de esta tarea.
- Patrón de test de componente ya establecido en `[10.1]` y usado de nuevo en `[11.3]` (`DeclareShipsPage.test.tsx`, Testing Library + `vi.mock` de la API) — replicar esa estructura para el nuevo test de paginación de `DataTable`.

### Regla de deploy — esta tarea NO toca `backend/`

Es un cambio puramente de frontend (`DataTable.tsx` + su test). No aplica la regla de `docker build --no-cache` de `agents.md`.

### Pendientes/dudas heredadas (no bloquean esta tarea, pero son relevantes)

- **Bug de build local de backend:** si `npm run build` del backend "termina bien" (exit 0) pero `backend/dist/` queda vacío o sin `main.js`, es un `tsconfig.build.tsbuildinfo` incremental desactualizado — borrar `backend/tsconfig.build.tsbuildinfo` y `backend/tsconfig.tsbuildinfo` antes de reconstruir. Esta tarea es solo frontend, no debería tocar esto.
- **El bug del lockfile (`@emnapi/core`/`@emnapi/runtime`) sigue sin causa raíz confirmada** — no reapareció en `[13.1]`, `[14.1]` ni `[18.1]`. No aplica a esta tarea al no tocar `backend/`.
- **El `Dockerfile` de producción vive en la raíz del repo (`Dockerfile`), no en `backend/`** — el build correcto es `docker build --no-cache -t <nombre> -f Dockerfile .` desde la raíz (contexto `.`).
- **Limitación de entorno detectada en `[11.3]`: no hay navegador headless disponible para verificación visual real.** Se intentó instalar y correr Playwright/Chromium para probar un cambio de UI y una política de Control de aplicaciones de Windows bloqueó la ejecución del binario descargado (`ApplicationFailedException`). Para cambios de frontend, la verificación queda respaldada por tests de componente (Testing Library/jsdom) más revisión de código.
- **Docker Desktop / Postgres local**: `clanes-postgres` corriendo y healthy al cierre de `[18.1]`.
- **Servidores de desarrollo locales**: backend reconstruido y reiniciado en `node dist/main` (puerto 3000, sirviendo el schema con el enum `Moneda` ya migrado) y frontend en Vite (puerto 5173), ambos respondiendo `200` al cierre de `[18.1]`. Esta tarea (`[15.1]`) toca solo `frontend/`, Vite debería hacer HMR sin reinicios.
- **Generar un JWT de prueba sin pasar por el login real de Google:** `node -e` con el paquete `jsonwebtoken`, firmando `{ sub: '<userId>' }` con el `JWT_SECRET` (local: `backend/.env`, **sin comillas** si se pasa como variable de entorno a un contenedor Docker a mano; producción: `clan701jwt`).
- **`psql` no está en el PATH de este entorno local:** usar `node -e` + paquete `pg` para verificación ad-hoc; producción: `DATABASE_PUBLIC_URL`.
- **Después de `[15.1]`, la siguiente tarea en orden numérico del plan es `[16.1]`** (modelo y CRUD de anuncios oficiales, arranca la Etapa 16 — página de inicio), salvo que la usuaria repriorice.
- **Pendiente de commit/push:** confirmar con la usuaria antes de subir cualquier cambio (regla de `agents.md`, autorización explícita cada vez). `[11.1]`, `[11.2]`, `[11.3]`, `[12.1]`, `[12.2]`, `[12.3]`, `[13.1]`, `[14.1]` y `[18.1]` siguen sin commitear al cierre de esta sesión — es un acumulado grande, considerar con la usuaria si conviene commitear/pushear antes de seguir sumando más tareas sin subir.
