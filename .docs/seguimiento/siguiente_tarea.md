## Próxima tarea: [7.3] Marcado de ganadores y cálculo de pendientes

**Descripción (de `plan_de_trabajo.md`):** endpoint `POST /designs/:id/winners` (marca uno o varios jugadores como ganadores) y `GET /designs/:id/pending` que calcula los jugadores que faltan, ordenados por nivel de mapa.

**Verificación esperada:** al marcar 2 de 5 jugadores como ganadores de un diseño, el endpoint de pendientes retorna los 3 restantes ordenados de mayor a menor nivel de mapa.

**Prueba unitaria:** `designs.service.spec.ts` — dataset de jugadores con niveles variados, verifica que el listado de pendientes excluye ganadores y respeta el orden por nivel.

**Definición de hecho de la Etapa 7** (se cierra con esta tarea): flujo completo de crear evento → diseños → marcar ganadores → ver pendientes ordenados, verificado y con tests en verde.

### Estado actual del backend (después de [7.1], [7.2])

- **Modelos ya existen** (`backend/prisma/schema.prisma`): `Design` (id, eventId, nombre) y `DesignWinner` (id, designId, userId, createdAt, `@@unique([designId, userId])` — ya impide marcar dos veces al mismo jugador como ganador del mismo diseño, aprovechar esa constraint en vez de validarlo a mano en el service).
- Esta tarea vive en un módulo nuevo, ej. `DesignsModule` (`backend/src/designs/`, separado de `EventsModule` ya que opera sobre `Design`/`DesignWinner`, no sobre `Event`) — o evaluar si conviene extenderla dentro de `EventsModule`/`EventsController` ya que `EventsService` ya tiene acceso a `prisma.design`. Usar criterio; dado que el resto del proyecto separa por entidad principal (`ShipsModule` vs `UsersModule`, `DonationsModule` vs `DonationRulesModule`/`FinesModule`), probablemente sea más consistente un módulo `DesignsModule` aparte.
- **`POST /designs/:id/winners`** (admin-only, mismo patrón `RolesGuard`+`@Roles(Role.ADMIN)` que `POST /events`): body con `userIds: string[]` — validar que el `Design` exista (`NotFoundException` si no) y que los `userIds` correspondan a jugadores `APROBADO` existentes (mismo patrón de validación ya usado en `FinesService.resolveDestinatarios`, `[5.3]`). Crear un `DesignWinner` por cada `userId` (usar `createMany` con `skipDuplicates: true` para tolerar volver a marcar a alguien ya ganador sin romper, dado que hay constraint única — decisión a confirmar con criterio, el plan no lo aclara).
- **`GET /designs/:id/pending`** (accesible a todos los roles aprobados, como `GET /events` — es información de consulta, no de administración exclusiva): calcular los jugadores `APROBADO` que **no** están en `DesignWinner` para ese diseño, ordenados por nivel de mapa **descendente** ("ordenado por nivel de mapa para facilitar la priorización" — mayor a menor según la verificación esperada). Reusar el mismo patrón de `DonationRulesService.findJugadoresQueCumplen` (`[5.2]`) para calcular el nivel máximo por jugador entre sus barcos, ya que un jugador puede tener más de uno.
- Validar que el `Design` exista en ambos endpoints (`NotFoundException` si no).

### Estado actual del frontend

- Extender `EventDesigns` (`frontend/src/pages/EventsPage/EventDesigns.tsx`, ya existe desde `[7.2]`) con, por cada diseño: un botón/selector para marcar ganadores (multi-select de jugadores, mismo patrón dedupe-por-`userId` ya usado en `FinesPage`/`AdminDonationForm`) y una vista de "pendientes" (lista ordenada por nivel, quizás colapsable para no saturar la tarjeta del evento).
- Evaluar si conviene mostrar la lista de pendientes solo a demanda (botón "Ver pendientes") en vez de cargarla siempre, para no disparar un fetch por cada diseño de cada evento apenas se entra a la pantalla.

### Pendientes/dudas heredadas de etapas anteriores (no bloquean esta tarea)

- **Bootstrap del primer admin:** sigue sin automatizarse (manual por `psql`/Prisma Studio).
- **Verificación visual real en navegador:** ninguna pantalla del proyecto se probó visualmente en un browser real en esta sesión (agente sin herramienta de browser). Si el usuario ya las probó y encontró algo raro, resolverlo antes de seguir sumando pantallas.
- **Regla de `agents.md` (deploy):** antes de pushear cualquier cambio de `backend/`, reconstruir la imagen Docker localmente (`--no-cache` si se tocó Dockerfile/lockfile/config de build) y confirmar arranque real contra DB. Ver `.docs/errores_constantes/` antes de re-investigar cualquier fallo de deploy ya visto.
- **Procesos `nest start --watch` duplicados / caché incremental stale / `EADDRINUSE`:** sigue siendo un riesgo recurrente en esta sesión larga. Antes de levantar el backend: matar cualquier proceso `nest.js`/`start:dev`/`dist/main` que ya esté corriendo (`Get-CimInstance Win32_Process -Filter "Name = 'node.exe'"` en PowerShell) y borrar `dist/`/`tsconfig.build.tsbuildinfo` antes de arrancar limpio. **No matar procesos que el usuario haya levantado él mismo** para su propio uso — confirmar antes si no se está seguro de quién los levantó.
- **`psql` no está en el PATH de este entorno:** usar un script `node -e` con el paquete `pg` (dependencia transitiva vía `@prisma/adapter-pg`) para queries/inserts/deletes ad-hoc de verificación manual.
- **Generar un JWT de prueba sin pasar por el login real de Google:** `node -e` con el paquete `jsonwebtoken`, firmando `{ sub: '<userId>' }` con el mismo `JWT_SECRET` del `.env` — patrón ya usado y verificado para probar endpoints protegidos manualmente.
- **Pendiente de commit/push:** `[3.3]` a `[7.2]` quedan sin commitear al cierre de esta sesión — confirmar con el usuario antes de subir (regla de `agents.md`, autorización explícita cada vez). Solo `[2.3]`, el fix de CORS, `[3.1]` y `[3.2]` ya están subidos.
