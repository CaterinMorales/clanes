## Próxima tarea: [7.2] Alta de eventos y diseños

**Descripción (de `plan_de_trabajo.md`):** endpoints admin `POST /events` y `POST /events/:id/designs` para crear evento y sus diseños asociados.

**Verificación esperada:** crear un evento con 3 diseños los muestra correctamente agrupados bajo ese evento en el listado.

**Prueba unitaria:** `events.service.spec.ts` — creación de evento, alta de diseños asociados, validación de que el evento exista antes de agregar diseños.

### Estado actual del backend (después de [7.1])

- **Modelos ya existen** (`backend/prisma/schema.prisma`, `[7.1]`): `Event` (id, nombre, fechaInicio, fechaFin?, timestamps), `Design` (id, eventId, nombre, timestamps), `DesignWinner` (id, designId, userId, createdAt, `@@unique([designId, userId])`). `User` ya tiene la contraparte `designWinners DesignWinner[]`.
- **Patrón ya establecido 5 veces** (`UsersModule`, `ShipsModule`, `DonationsModule`, `DonationRulesModule`, `FinesModule`): nuevo `EventsModule` (`backend/src/events/`) con `Controller` delgado + `Service`, guards `JwtAuthGuard`+`ApprovedGuard`+`RolesGuard`/`@Roles(Role.ADMIN)` (admin-only, ya que la creación de eventos/diseños es exclusiva de administración según `funcionalidades.md` #11 — "los administradores pueden crear eventos").
- **`POST /events`**: body con `nombre`, `fechaInicio`, `fechaFin?` — validar que `nombre` no esté vacío, que `fechaInicio` sea una fecha válida, y (usar criterio) si `fechaFin` viene informada, que sea posterior a `fechaInicio`.
- **`POST /events/:id/designs`**: body con `nombre` del diseño — validar que `nombre` no esté vacío y que el `Event` referenciado por `:id` exista (`NotFoundException` si no, mismo patrón que `createDirect` de `[3.4]` valida que el `userId` destinatario exista).
- Esta tarea es solo alta (crear), no incluye listado agrupado — revisar si el plan espera también un `GET /events` (con sus diseños anidados vía `include`) para que la verificación ("los muestra correctamente agrupados bajo ese evento en el listado") tenga sentido, ya que sin un endpoint de lectura no hay forma de verificar el agrupamiento. Probablemente haga falta agregar `GET /events` aunque no esté explícitamente nombrado en la descripción de la tarea — mismo criterio ya aplicado en sesiones anteriores cuando el plan da por sentado un endpoint de lectura sin nombrarlo.

### Estado actual del frontend

- Nueva pantalla de administración para crear eventos y, dentro de cada evento, agregar diseños — evaluar si conviene una sola pantalla (`EventsPage`, `/eventos`) con un formulario de alta de evento + una lista de eventos existentes donde cada uno se expande para agregar/ver sus diseños, siguiendo el patrón ya usado en `DonationRulesPage`/`FinesPage` (formulario simple + feedback de resultado).
- Agregar el link a `ADMIN_ITEMS` en el `Sidebar` (no a `JUGADOR_ITEMS` — el alta es admin-only; la vista de solo-lectura para jugadores, si el plan la pide, sería parte de `[7.3]` o una tarea futura, revisar cuando se llegue).

### Pendientes/dudas heredadas de etapas anteriores (no bloquean esta tarea)

- **Bootstrap del primer admin:** sigue sin automatizarse (manual por `psql`/Prisma Studio).
- **Verificación visual real en navegador:** ninguna pantalla del proyecto se probó visualmente en un browser real en esta sesión (agente sin herramienta de browser). Si el usuario ya las probó y encontró algo raro, resolverlo antes de seguir sumando pantallas.
- **Regla de `agents.md` (deploy):** antes de pushear cualquier cambio de `backend/`, reconstruir la imagen Docker localmente (`--no-cache` si se tocó Dockerfile/lockfile/config de build) y confirmar arranque real contra DB. Ver `.docs/errores_constantes/` antes de re-investigar cualquier fallo de deploy ya visto.
- **Procesos `nest start --watch` duplicados / caché incremental stale / `EADDRINUSE`:** sigue siendo un riesgo recurrente en esta sesión larga. Antes de levantar el backend: matar cualquier proceso `nest.js`/`start:dev`/`dist/main` que ya esté corriendo (`Get-CimInstance Win32_Process -Filter "Name = 'node.exe'"` en PowerShell) y borrar `dist/`/`tsconfig.build.tsbuildinfo` antes de arrancar limpio. **No matar procesos que el usuario haya levantado él mismo** para su propio uso — confirmar antes si no se está seguro de quién los levantó.
- **`psql` no está en el PATH de este entorno:** usar un script `node -e` con el paquete `pg` (dependencia transitiva vía `@prisma/adapter-pg`) para queries/inserts/deletes ad-hoc de verificación manual.
- **Generar un JWT de prueba sin pasar por el login real de Google:** `node -e` con el paquete `jsonwebtoken`, firmando `{ sub: '<userId>' }` con el mismo `JWT_SECRET` del `.env` — patrón ya usado y verificado para probar endpoints protegidos manualmente.
- **Pendiente de commit/push:** `[3.3]` a `[7.1]` quedan sin commitear al cierre de esta sesión — confirmar con el usuario antes de subir (regla de `agents.md`, autorización explícita cada vez). Solo `[2.3]`, el fix de CORS, `[3.1]` y `[3.2]` ya están subidos.
