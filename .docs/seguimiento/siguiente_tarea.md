## Próxima tarea: [4.2] Aprobar / rechazar solicitud

**Descripción (de `plan_de_trabajo.md`):** `PATCH /donations/:id/approve` y `/reject` (este último exige `motivoRechazo` en el body).

**Verificación esperada:** aprobar cambia el estado a `aprobada`; intentar rechazar sin motivo devuelve error de validación; rechazar con motivo persiste el texto y cambia el estado.

**Prueba unitaria:** `donations.service.spec.ts` — aprobar cambia estado correctamente; rechazar sin motivo lanza excepción de validación; rechazar con motivo persiste `motivoRechazo`; solo admin puede ejecutar ambas acciones.

**Definición de hecho de la Etapa 4** (se cierra con esta tarea): ciclo completo solicitud → revisión → aprobación/rechazo con motivo, verificado manualmente y con tests en verde.

### Estado actual del backend (después de [4.1], Etapa 4 casi completa)

- **`DonationsController` ya tiene rutas `GET`/`POST` sobre `/donations`** — esta tarea agrega `PATCH /donations/:id/approve` y `PATCH /donations/:id/reject`, admin-only (mismo patrón `RolesGuard`+`@Roles(Role.ADMIN)` ya usado en el resto del controller).
- **Ojo con el orden de rutas:** ahora sí va a existir una ruta con parámetro dinámico (`:id`) en `DonationsController` por primera vez. Ya está `@Get('pending')` declarado antes que `@Get()` (sin conflicto real entre esas dos), pero confirmar que el nuevo `@Patch(':id/approve')`/`@Patch(':id/reject')` no colisione con nada — no debería, ya que son verbos HTTP (`PATCH`) y paths distintos (`GET`/`POST` existentes), Nest resuelve por método+path combinados, no solo por path.
- **Patrón de validación a seguir:** mismo que `ShipsService.updateShip`/`UsersService.approve`/`reject` — verificar que la donación exista (404 si no) y que esté en estado `PENDIENTE` antes de aprobar/rechazar (evitar re-aprobar una ya aprobada, o rechazar una ya rechazada — el plan no lo pide explícitamente pero es la validación de negocio obvia; usar criterio, capturar con `BadRequestException` si el estado actual no es `PENDIENTE`).
- **Aprobar:** `PATCH /donations/:id/approve`, sin body necesario (o con `comentarioAdmin` opcional — el modelo ya tiene ese campo, revisar si esta tarea debería permitir agregarlo al aprobar; el plan no lo menciona para aprobar, solo lo asocia a rechazo indirectamente vía `motivoRechazo` — usar criterio, probablemente alcance con cambiar `estado` a `APROBADA` sin pedir comentario).
- **Rechazar:** `PATCH /donations/:id/reject`, body `{ motivoRechazo: string }` **obligatorio** — validar que no esté vacío (`BadRequestException` si falta), persistir en el campo `motivoRechazo` ya existente en el modelo, cambiar `estado` a `RECHAZADA`.
- **Consistencia con [1.4]:** este es el mismo patrón exacto que `UsersController`/`UsersService` (`PATCH /users/:id/approve`/`/reject`) — revisar ese código como referencia directa antes de implementar, ya que la forma es casi idéntica (solo cambia el modelo y que rechazar acá pide un motivo obligatorio, cosa que el rechazo de ingreso de usuarios no pedía).

### Estado actual del frontend

- **`PendingDonationsReview` ya existe** (`frontend/src/pages/DonationsPage/PendingDonationsReview.tsx`, `[4.1]`) mostrando las tarjetas con imagen — esta tarea le agrega los botones de acción (aprobar/rechazar) a cada tarjeta. Reutilizar `ConfirmDialog` (`frontend/src/components/ConfirmDialog/`) para la confirmación, mismo patrón que `PendingUsersPage` (aprobar con confirmación simple, rechazar con un input de motivo dentro del flujo de confirmación — `ConfirmDialog` actual no tiene un campo de texto embebido, revisar si alcanza con pedir el motivo en un `prompt()`-like propio antes de abrir el diálogo, o si hay que extender `ConfirmDialog` para aceptar contenido adicional entre el título y los botones; usar criterio, preferir no over-engineering si un `<input>` simple dentro de la tarjeta alcanza).
- Tras aprobar/rechazar, invalidar tanto `['donations-pending']` como `['donations']` (ambos queries de TanStack Query) para que la tarjeta desaparezca de pendientes y el listado general se actualice, mismo patrón de `invalidateQueries` ya usado en `PendingUsersPage`/`PlayersPage`.

### Pendientes/dudas heredadas de etapas anteriores (no bloquean esta tarea)

- **Bootstrap del primer admin:** sigue sin automatizarse (manual por `psql`/Prisma Studio).
- **Verificación visual real en navegador:** ninguna pantalla de donaciones (`[3.4]`-`[4.1]`) ni el `Sidebar`/drawer mobile (`[3.3]`) se probó visualmente en un browser real en esta sesión (agente sin herramienta de browser). Si el usuario ya las probó y encontró algo raro, resolverlo antes de seguir sumando pantallas.
- **Regla de `agents.md` (deploy):** antes de pushear cualquier cambio de `backend/`, reconstruir la imagen Docker localmente (`--no-cache` si se tocó Dockerfile/lockfile/config de build) y confirmar arranque real contra DB. Ver `.docs/errores_constantes/` antes de re-investigar cualquier fallo de deploy ya visto.
- **Procesos `nest start --watch` duplicados / caché incremental stale / `EADDRINUSE`:** sigue siendo un riesgo recurrente en esta sesión larga. Antes de levantar el backend: matar cualquier proceso `nest.js`/`start:dev`/`dist/main` que ya esté corriendo (`Get-CimInstance Win32_Process -Filter "Name = 'node.exe'"` en PowerShell) y borrar `dist/`/`tsconfig.build.tsbuildinfo` antes de arrancar limpio.
- **Pendiente de commit/push:** `[3.3]` a `[4.1]` quedan sin commitear al cierre de esta sesión — confirmar con el usuario antes de subir (regla de `agents.md`, autorización explícita cada vez). Solo `[2.3]`, el fix de CORS, `[3.1]` y `[3.2]` ya están subidos.
