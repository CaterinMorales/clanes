## Próxima tarea: [6.1] Endpoint y vista de historial propio

**Descripción (de `plan_de_trabajo.md`):** `GET /donations/me` retorna todas las donaciones del usuario autenticado (cualquier estado), incluyendo comentario admin y motivo de rechazo; vista de frontend correspondiente.

**Verificación esperada:** un jugador ve su propio historial completo (aprobadas, pendientes, rechazadas con motivo visible) y no puede ver el de otros jugadores vía este endpoint.

**Prueba unitaria:** `donations.service.spec.ts` — el endpoint filtra estrictamente por el userId del token, incluye los tres estados, y expone `motivoRechazo`/`comentarioAdmin` cuando existen.

**Definición de hecho de la Etapa 6** (se cierra con esta tarea): un jugador de prueba con donaciones en los tres estados ve su historial completo y correcto; test en verde.

### Estado actual del backend

- **Patrón ya establecido**: `DonationsController`/`DonationsService` (`backend/src/donations/`) ya tienen `findAll(filters)` (admin-only, `[3.6]`) y `findPending()` (admin-only, `[4.1]`). `findMe(userId)` es análogo pero **sin guard de rol** (cualquier usuario `APROBADO` puede ver su propio historial, no solo admin) y **filtrado por `where: { userId }`** en vez de por `tipo`/`estado`. Extraer el `userId` del JWT igual que ya se hace en `POST /donations/request` (`[3.5]`) — revisar cómo ese endpoint obtiene el `userId` del request (`@Req()` + `req.user.id` o similar) y reusar el mismo patrón.
- **Debe incluir los 3 estados** (`PENDIENTE`, `APROBADA`, `RECHAZADA`), sin filtro de estado — a diferencia de `findPending()` que sí filtra.
- **Debe exponer `motivoRechazo` y `comentarioAdmin`** — repasar si `findAll()` ya los devuelve en su `select`/mapeo actual (`evidenciaUrl` se agregó en `[4.1]`, revisar si esos dos campos quedaron afuera del mapeo y hace falta agregarlos también acá).
- Guard: solo `JwtAuthGuard`+`ApprovedGuard` (sin `RolesGuard`, ya que aplica a jugador y admin por igual — cualquiera ve su propio historial).

### Estado actual del frontend

- Nueva vista, ej. `MyDonationsPage` (`/mis-donaciones` o similar) — revisar si tiene sentido reusar el componente `DonationsList` (`DataTable`, `[3.6]`) pasándole otra fuente de datos, o si conviene una tabla/lista distinta ya que acá interesa mostrar `motivoRechazo`/`comentarioAdmin` que `DonationsList` actual no muestra.
- Agregar el link a **ambos** `ADMIN_ITEMS` y `JUGADOR_ITEMS` en el `Sidebar` (a diferencia de `/reglas-donacion` y `/multas` que son admin-only, esta pantalla es para todos los roles).

### Pendientes/dudas heredadas de etapas anteriores (no bloquean esta tarea)

- **Bootstrap del primer admin:** sigue sin automatizarse (manual por `psql`/Prisma Studio).
- **Verificación visual real en navegador:** ninguna pantalla del proyecto se probó visualmente en un browser real en esta sesión (agente sin herramienta de browser). Si el usuario ya las probó y encontró algo raro, resolverlo antes de seguir sumando pantallas.
- **Regla de `agents.md` (deploy):** antes de pushear cualquier cambio de `backend/`, reconstruir la imagen Docker localmente (`--no-cache` si se tocó Dockerfile/lockfile/config de build) y confirmar arranque real contra DB. Ver `.docs/errores_constantes/` antes de re-investigar cualquier fallo de deploy ya visto.
- **Procesos `nest start --watch` duplicados / caché incremental stale / `EADDRINUSE`:** sigue siendo un riesgo recurrente en esta sesión larga. Antes de levantar el backend: matar cualquier proceso `nest.js`/`start:dev`/`dist/main` que ya esté corriendo (`Get-CimInstance Win32_Process -Filter "Name = 'node.exe'"` en PowerShell) y borrar `dist/`/`tsconfig.build.tsbuildinfo` antes de arrancar limpio. **No matar procesos que el usuario haya levantado él mismo** para su propio uso — confirmar antes si no se está seguro de quién los levantó.
- **Al probar con `curl` en Windows/Git Bash:** rutas relativas para archivos temporales, nunca `/tmp/...` (falla con `ENOENT` tanto para `node.exe` nativo como para lectura de archivos de salida de `curl`).
- **Pendiente de commit/push:** `[3.3]` a `[5.3]` quedan sin commitear al cierre de esta sesión — confirmar con el usuario antes de subir (regla de `agents.md`, autorización explícita cada vez). Solo `[2.3]`, el fix de CORS, `[3.1]` y `[3.2]` ya están subidos.
