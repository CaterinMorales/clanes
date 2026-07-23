## Próxima tarea: [3.1] Modelo `Donation` en Prisma

**Descripción (de `plan_de_trabajo.md`):** modelo `Donation` (id, userId, monto, moneda, fecha, motivo, tipo `opcional/obligatoria/multa`, estado `pendiente/aprobada/rechazada`, evidenciaUrl, comentarioAdmin, motivoRechazo).

**Verificación esperada:** `prisma studio` refleja el modelo con la relación a `User`.

**Prueba unitaria:** no aplica (schema).

**Definición de hecho de la Etapa 3** (no se cierra con esta tarea, son 5: 3.1 a 3.5): admin puede registrar donaciones aprobadas directamente, jugador puede solicitar con evidencia, y el listado filtra correctamente. Tests en verde.

## Etapa 2 (barcos y listado de jugadores) — COMPLETA

Las 3 tareas ([2.1] modelo `Ship`, [2.2] alta de barcos, [2.3] listado y administración) están en `[x]`, verificadas end-to-end con datos reales y con el flujo de Docker/Railway confirmado. No queda nada pendiente de Etapa 2 en sí — lo que sigue abajo son notas de contexto/deuda técnica heredada, no bloqueos de [3.1].

### Contexto de negocio para Etapa 3 (`funcionalidades.md` 6-10, `objetivos.md`)

- Las donaciones tienen 3 tipos: **opcional** (el jugador la solicita voluntariamente, con evidencia), **obligatoria** (generada automáticamente por una regla de nivel de mapa — eso es Etapa 5, no esta) y **multa** (asignada por admin — también Etapa 5). En esta Etapa 3 ("núcleo") solo se construyen los cimientos: el modelo, el alta directa por admin ([3.3]) y la solicitud por jugador con evidencia ([3.4]), más el listado con filtros ([3.5]). Las reglas automáticas y multas dirigidas son Etapa 5, sobre este mismo modelo `Donation`.
- **Cloudinary** ([3.2]) es la pieza de infraestructura nueva de esta etapa — todavía no se tocó en el proyecto. Antes de implementar, revisar `desiciones.md`: "se prefiere un proveedor que bloquee el servicio al superar la cuota gratuita... antes que uno que facture automáticamente por excedente" — confirmar que la cuenta de Cloudinary a usar esté en el free tier y sin tarjeta con facturación automática habilitada, no asumirlo.
- El campo `evidenciaUrl` en el modelo: la decisión de arquitectura ya está tomada en `desiciones.md` ("Imágenes fuera de la base de datos... se suben a un storage externo y solo se persiste la URL resultante") — no hay que volver a discutir esto, solo implementarlo.

### Estado actual del backend (después de Etapa 2)

- `ShipsModule` (`backend/src/ships/`) con `ShipsController` (`POST /ships`, `PATCH /ships/:id`) y `PlayersController` (`GET /players`), ambos sobre `ShipsService`. Patrón de guards ya establecido y consistente en todo el proyecto: `JwtAuthGuard` (autenticado) → `ApprovedGuard` (estado `APROBADO`) → `RolesGuard` + `@Roles(Role.ADMIN)` (solo admin), aplicados a nivel de método cuando una misma clase mezcla endpoints con distinto nivel de acceso (ver `ShipsController`) o a nivel de clase cuando todos los endpoints comparten el mismo requisito (ver `UsersController`, `PlayersController`).
- El modelo `Donation` de [3.1] va a necesitar un enfoque similar al de `Ship`/`User`: agregar el modelo a `schema.prisma`, correr `npx prisma migrate dev --name <nombre>` (consultando la skill `prisma-cli` antes, por la regla de `agents.md`), sin necesidad de endpoint todavía (eso es [3.3]/[3.4]).
- **CORS ya está habilitado** (`backend/src/main.ts`, `app.enableCors({ origin: process.env.FRONTEND_URL ?? 'http://localhost:5173' })`) — se agregó en esta sesión al probar el login real en navegador por primera vez y encontrar que sin esto el frontend no podía consumir la API entre orígenes distintos (`localhost:5173` → `localhost:3000`). Si en el futuro se agrega otro origen de frontend (ej. producción con un dominio distinto al backend), revisar esta config.

### Estado actual del frontend (después de Etapa 2)

- Páginas existentes: `LoginPage`, `AuthCallbackPage`, `PendingUsersPage` (admin, `/admin/pendientes`), `DeclareShipsPage` (jugador, `/barcos`), `PlayersPage` (ambos roles, `/jugadores`, primera tabla con edición inline). `RoleRedirect` decide destino post-login según rol, sin persistencia de "a dónde ya fue" — sigue siendo landing pages fijas, no hay layout/nav compartido todavía.
- **React Hook Form + Zod** ya instalados y en uso (`DeclareShipsPage`) — reutilizar para los formularios de esta etapa (alta de donación por admin, solicitud de donación por jugador con adjunto de archivo).
- **Falta manejo de subida de archivos en el frontend** — ninguna pantalla hasta ahora sube un archivo (todas son formularios de texto/checkbox). [3.4] va a ser la primera vez que se necesita un `<input type="file">` + `FormData` en vez de JSON — `apiFetch` actual (`frontend/src/lib/api.ts`) siempre setea `Content-Type: application/json` y hace `JSON.stringify` implícito en las llamadas; para multipart hay que evitar ese header fijo (dejar que el browser lo setee con el boundary correcto) — revisar/ajustar `apiFetch` o agregar una función aparte para requests con `FormData`.

### Pendientes/dudas heredadas de etapas anteriores (no bloquean [3.1], pero siguen abiertas)

- **Bootstrap del primer admin:** sigue sin automatizarse (manual por `psql`/Prisma Studio). No aplica a esta tarea.
- **Layout/navegación real:** no hay menú ni navegación persistente entre pantallas — cada página tiene sus propios links sueltos en el header (ver `PendingUsersPage`/`PlayersPage`). Con Etapa 3 sumando más pantallas (listado de donaciones, solicitud, revisión), esto se va a sentir cada vez más — evaluar si conviene resolverlo antes de seguir sumando pantallas nuevas o si se puede seguir pateando hasta Etapa 10 (que es donde el plan pone theming/responsive/pulido final, pero no dice nada de navegación estructurada — podría ser un ítem a agregar al plan si se vuelve un problema real).
- **Verificación visual real en navegador:** a partir de esta sesión SÍ se hizo una verificación real en navegador (el usuario probó el login con Google en vivo, lo cual permitió encontrar el bug de CORS que ninguna prueba por `curl` iba a detectar nunca). Para Etapa 3, si hay oportunidad, seguir haciendo esa verificación manual real con el usuario en vez de confiar solo en `curl`/tests — CORS ya está resuelto, pero otras cosas específicas del navegador (inputs de archivo, FormData, etc.) podrían tener sorpresas similares.
- **Regla de `agents.md` (deploy):** antes de pushear cualquier cambio de `backend/`, reconstruir la imagen Docker localmente y confirmar arranque real contra DB antes de dar la tarea por cerrada. Ver `.docs/errores_constantes/` antes de re-investigar cualquier fallo de deploy ya visto.
- **Procesos `nest start --watch` duplicados:** sigue siendo un riesgo real en sesiones largas (pasó de nuevo en esta sesión, con procesos del propio usuario en distintas terminales). Antes de levantar el backend, verificar que no haya ya uno corriendo (`netstat -ano` sobre el puerto 3000, o `Get-CimInstance Win32_Process -Filter "Name = 'node.exe'"` en PowerShell filtrando por `nest.js`/`start:dev`).
- **Pendiente de commit/push al cierre de esta sesión:** el fix de CORS (`backend/src/main.ts`) y todo el trabajo de [2.3] están hechos y verificados en el working tree, pero no commiteados — el agente no tiene autorización para hacer `git commit`/`push` sin pedirla explícitamente en la conversación (regla de `agents.md`). Confirmar con el usuario antes de subir.
