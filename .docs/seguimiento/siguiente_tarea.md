## Próxima tarea: [9.2] Generación de notificaciones en los eventos definidos

**Descripción (de `plan_de_trabajo.md`):** hook/servicio que crea una `Notification` en: aprobación/rechazo de ingreso, aprobación/rechazo de solicitud de donación, creación de regla/multa que afecta al usuario, nuevo diseño disponible.

**Verificación esperada:** al rechazar una solicitud de donación de un jugador, aparece una notificación nueva asociada a ese jugador con el motivo incluido en el mensaje.

**Prueba unitaria:** `notifications.service.spec.ts` — para cada uno de los 4 disparadores, verificar que se crea exactamente una notificación con el userId y contenido esperado.

### Estado actual del backend (después de [9.1])

- **Modelo ya existe** (`backend/prisma/schema.prisma`, `[9.1]`): `Notification` (id, userId, tipo, mensaje, leida, referenciaId?, createdAt). Enum `NotificationType` ya definido con los 6 valores que cubren los 4 disparadores: `INGRESO_APROBADO`, `INGRESO_RECHAZADO`, `DONACION_APROBADA`, `DONACION_RECHAZADA`, `OBLIGACION_GENERADA`, `DISENO_DISPONIBLE`.
- Nuevo `NotificationsModule` (`backend/src/notifications/`) con un `NotificationsService` que expone un método simple de creación (ej. `create({ userId, tipo, mensaje, referenciaId? })`), inyectado en los servicios que disparan cada evento — no un "hook" automático de Prisma/NestJS (el proyecto no usa ese patrón en ningún lado), sino una llamada explícita desde el service correspondiente, mismo estilo imperativo del resto del código.
- **Los 4 disparadores y dónde viven hoy:**
  - Aprobación/rechazo de ingreso → `UsersService.approve()`/`reject()` (`[1.4]`, `backend/src/users/users.service.ts`).
  - Aprobación/rechazo de solicitud de donación → `DonationsService.approve()`/`reject()` (`[4.2]`, `backend/src/donations/donations.service.ts`) — el mensaje debe incluir el `motivoRechazo` cuando se rechaza, según pide explícitamente la verificación esperada de esta tarea.
  - Creación de regla/multa que afecta al usuario → `DonationRulesService.create()` (`[5.2]`) y `FinesService.create()` (`[5.3]`), una notificación `OBLIGACION_GENERADA` por cada destinatario al que se le generó la `Donation` correspondiente.
  - Nuevo diseño disponible → `EventsService.createDesign()` (`[7.2]`), una notificación `DISENO_DISPONIBLE` para todos los jugadores `APROBADO` (o solo jugadores, a definir con criterio si los admins también deben recibirla).
- Cada uno de esos 4 services necesita inyectar `NotificationsService` — revisar si conviene resolver una posible dependencia circular entre módulos (ninguno de los módulos existentes depende hoy de otro, así que debería ser directo: `NotificationsModule` exporta el service, los otros 4 módulos lo importan).
- Esta tarea es solo la generación (escritura) — el endpoint de lectura + polling en frontend es `[9.3]`, no adelantarlo acá salvo que sea trivial para poder probar manualmente (evaluar con criterio, igual que se hizo con `GET /events` en `[7.2]` cuando hacía falta para verificar).

### Estado actual del frontend

- No aplica a esta tarea directamente (es backend). El consumo/polling es `[9.3]`.

### Pendientes/dudas heredadas de etapas anteriores (no bloquean esta tarea)

- **Bootstrap del primer admin:** sigue sin automatizarse (manual por `psql`/Prisma Studio).
- **Verificación visual real en navegador:** ninguna pantalla del proyecto se probó visualmente en un browser real en esta sesión (agente sin herramienta de browser). Si el usuario ya las probó y encontró algo raro, resolverlo antes de seguir sumando pantallas.
- **Regla de `agents.md` (deploy):** antes de pushear cualquier cambio de `backend/`, reconstruir la imagen Docker localmente (`--no-cache` si se tocó Dockerfile/lockfile/config de build) y confirmar arranque real contra DB. Ver `.docs/errores_constantes/` antes de re-investigar cualquier fallo de deploy ya visto.
- **Procesos `nest start --watch` duplicados / caché incremental stale / `EADDRINUSE`:** sigue siendo un riesgo recurrente en esta sesión larga. Antes de levantar el backend: matar cualquier proceso `nest.js`/`start:dev`/`dist/main` que ya esté corriendo (`Get-CimInstance Win32_Process -Filter "Name = 'node.exe'"` en PowerShell) y borrar `dist/`/`tsconfig.build.tsbuildinfo` antes de arrancar limpio. **No matar procesos que el usuario haya levantado él mismo** para su propio uso — confirmar antes si no se está seguro de quién los levantó.
- **`psql` no está en el PATH de este entorno:** usar un script `node -e` con el paquete `pg` (dependencia transitiva vía `@prisma/adapter-pg`) para queries/inserts/deletes ad-hoc de verificación manual.
- **Generar un JWT de prueba sin pasar por el login real de Google:** `node -e` con el paquete `jsonwebtoken`, firmando `{ sub: '<userId>' }` con el mismo `JWT_SECRET` del `.env` — patrón ya usado y verificado para probar endpoints protegidos manualmente.
- **Evitar tildes/acentos en strings de prueba pasados por `curl` en Git Bash:** un caracter acentuado (`ú`) en un valor de test llegó corrompido al servidor (problema de codificación de la consola, no de la aplicación) — usar solo ASCII en datos de prueba ad-hoc.
- **Pendiente de commit/push:** `[3.3]` a `[9.1]` quedan sin commitear al cierre de esta sesión — confirmar con el usuario antes de subir (regla de `agents.md`, autorización explícita cada vez). Solo `[2.3]`, el fix de CORS, `[3.1]` y `[3.2]` ya están subidos.
