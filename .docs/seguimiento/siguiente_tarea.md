## Próxima tarea: [11.2] Ver mis barcos ya declarados en "Mis barcos"

**Descripción (de `plan_de_trabajo.md`):** hoy `DeclareShipsPage` (`/barcos`) solo muestra el formulario de alta, sin listar los barcos que el usuario ya declaró — un jugador que vuelve a entrar puede pensar que no cargó ningún barco. Nuevo endpoint `GET /ships/me` (mismo patrón sin `RolesGuard` que `GET /donations/me` de `[6.1]` — cualquier usuario ve los suyos) que devuelve los barcos del usuario autenticado con nivel/full cañones/mástiles/cubiertas. En el frontend, la pantalla muestra primero una tabla/lista de los barcos ya declarados (solo lectura — la edición de nivel/checks sigue siendo admin-only vía `PlayersPage`) y debajo el formulario existente para agregar más.

**Verificación esperada:** un jugador con barcos ya declarados entra a "Mis barcos" y los ve listados de inmediato, sin necesidad de recargar ni de volver a declarar; uno sin barcos ve la lista vacía y el formulario de alta debajo.

**Prueba unitaria:** `ships.service.spec.ts` — `findMine(userId)` filtra estrictamente por el userId del token.

**Definición de hecho de la Etapa 11** (se cierra con esta tarea): los barcos tienen la característica "full cubiertas" (oro/perlas) editable solo por admin (`[11.1]`, ya completa), y cualquier jugador puede ver de inmediato los barcos que ya declaró.

### Estado actual del backend (después de [11.1])

- El modelo `Ship` ya tiene los 5 campos de estado (`nivelMapa`, `fullCanones`, `fullMastiles`, `fullCubiertasOro`, `fullCubiertasPerlas`) — `findMine()` debe devolver todos, mismo shape que ya usa `findPlayers()` pero filtrado por `userId` en vez de por `estado: APROBADO` global.
- Patrón exacto a replicar: `DonationsService.findMe(userId)` (`[6.1]`, `backend/src/donations/donations.service.ts`) — filtra `where: { userId }`, sin filtro de rol/estado adicional (cualquier usuario ve los suyos, incluso si su cuenta sigue `PENDIENTE` — de hecho este es el caso más importante: un jugador recién registrado, todavía sin aprobar, necesita ver que sí declaró su barco).
- **Importante**: a diferencia de `findPlayers()` (que solo trae barcos de usuarios `APROBADO`, para el listado admin), `findMine()` NO debe filtrar por estado del usuario — un jugador con cuenta `PENDIENTE` (recién declarando su primer barco, antes de ser aprobado) también necesita ver lo que ya cargó.
- Nuevo método en `ShipsController`: `@Get('me')` sin `RolesGuard`, extrae `userId` de `@Req()` (mismo patrón `RequestWithUser` ya usado en `create()` del mismo controller).
- Cuidado con el orden de rutas en `ShipsController`: `GET /ships/me` es una ruta literal, no debería chocar con nada ya que hoy no existe ningún `GET /ships/:id`.

### Estado actual del frontend

- `DeclareShipsPage.tsx` (`/barcos`) hoy solo tiene el formulario de alta (`useForm`+`useFieldArray`, ver el archivo para el patrón exacto). Agregar arriba un `useQuery(['ships-me'], fetchMyShips)` que muestra una tabla/lista de solo lectura con los barcos ya declarados (nombre, ID de cuenta, nivel, full cañones/mástiles/cubiertas) — evaluar si conviene reusar `DataTable` (aunque acá no hay edición ni admin, podría ser una lista simple tipo `<ul>` con tarjetas, más liviana) o el componente compartido por consistencia. Debajo, el formulario de alta ya existente sigue igual.
- Nueva función en `frontend/src/features/players/api.ts` (o un archivo nuevo `features/ships/api.ts` si se prefiere separar): `fetchMyShips()` → `GET /ships/me`.
- Invalidar la query `ships-me` al completar el alta de un barco nuevo (`mutation.onSuccess`), para que la lista se actualice sin recargar.
- **Recordatorio del pedido de privacidad ya resuelto en `[10.4]`**: no mostrar el nombre real del jugador en ningún lado nuevo — acá no aplica de todos modos, ya que es la propia lista de "mis barcos" del usuario, no hay otros jugadores involucrados.

### Pendientes/dudas heredadas (no bloquean esta tarea, pero son relevantes)

- **Docker Desktop / Postgres local pueden estar apagados al iniciar sesión** (pasó en `[11.1]`) — si `npx prisma migrate dev` falla con `Can't reach database server at localhost:5432`, iniciar Docker Desktop (`Start-Process 'C:\Program Files\Docker\Docker\Docker Desktop.exe'`) y esperar a que el contenedor `clanes-postgres` esté `healthy` antes de reintentar. Esta tarea no necesita migración nueva (no hay cambios de schema), pero sí necesita Postgres local corriendo para los tests/verificación manual.
- **Regla de `agents.md` (deploy):** esta tarea toca `backend/` (nuevo endpoint) — antes de pushear, `docker build --no-cache -t <temp> .` desde la raíz del repo y confirmar arranque real contra DB. Después de pushear, confirmar el deploy real en Railway (`railway status` hasta `Online` + `curl` a la URL pública) — la app ya está en producción.
- **`psql` no está en el PATH de este entorno local:** usar el script `node -e` + paquete `pg` para verificación ad-hoc contra la DB local; para producción, `DATABASE_PUBLIC_URL` (proxy externo, obtenido vía `railway variables --service Postgres --kv`).
- **Generar un JWT de prueba sin pasar por el login real de Google:** `node -e` con el paquete `jsonwebtoken`, firmando `{ sub: '<userId>' }` con el `JWT_SECRET` correspondiente (local: ver `backend/.env`; producción: `clan701jwt`).
- **Procesos `nest start --watch` duplicados / servidores de desarrollo locales:** al cierre de `[11.1]` los servidores de desarrollo locales (backend y frontend) no estaban corriendo — no se levantaron durante la verificación (se usó Docker en su lugar). Si hace falta levantarlos para esta tarea, partir de cero limpio; **no matar procesos que la usuaria haya levantado ella misma**.
- **Pendiente de commit/push:** confirmar con la usuaria antes de subir cualquier cambio (regla de `agents.md`, autorización explícita cada vez). `[11.1]` (schema + backend + frontend) sigue sin commitear al cierre de esta tarea.
