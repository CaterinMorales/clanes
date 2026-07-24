## Próxima tarea: [8.2] CRUD de enemigos con permisos diferenciados

**Descripción (de `plan_de_trabajo.md`):** endpoints `GET /enemies` (todos los roles), `POST` / `PATCH` / `DELETE /enemies` (solo admin).

**Verificación esperada:** un jugador puede ver el listado pero un intento de POST/PATCH/DELETE desde su cuenta es rechazado; un admin puede realizar las cuatro operaciones sin problema.

**Prueba unitaria:** `enemies.service.spec.ts` — CRUD básico funcionando, y guard de autorización rechazando escritura desde rol `jugador`.

**Definición de hecho de la Etapa 8** (se cierra con esta tarea): listado de enemigos operativo con permisos correctos, tests en verde.

### Estado actual del backend (después de [8.1])

- **Modelo ya existe** (`backend/prisma/schema.prisma`, `[8.1]`): `Enemy` (id, nombre, idJugador, clan, notas?, timestamps). Sin relaciones a otros modelos.
- **Patrón ya establecido 6 veces** (`UsersModule`, `ShipsModule`, `DonationsModule`, `DonationRulesModule`, `FinesModule`, `EventsModule`): nuevo `EnemiesModule` (`backend/src/enemies/`) con `Controller` delgado + `Service`. A diferencia de los módulos admin-only completos, este mezcla niveles de acceso dentro del mismo controller — mismo patrón ya usado en `DonationsController` (`[3.6]`: guards base `JwtAuthGuard`+`ApprovedGuard` a nivel de controller, y `RolesGuard`+`@Roles(Role.ADMIN)` agregado método por método en `POST`/`PATCH`/`DELETE`, dejando `GET` sin restricción de rol) y en `EventsController`/`DesignsController` (`[7.2]`/`[7.3]`) para el mismo propósito.
- **`GET /enemies`**: sin filtros mencionados en el plan — listado simple, ordenar por `createdAt` o `nombre` (usar criterio, no especificado).
- **`POST /enemies`**: body con `nombre`, `idJugador`, `clan`, `notas?` — validar que `nombre`/`idJugador`/`clan` no estén vacíos (mismo patrón manual sin `class-validator` del resto del proyecto); `notas` es opcional.
- **`PATCH /enemies/:id`**: permite editar cualquiera de los campos — validar que el `Enemy` exista (`NotFoundException` si no, mismo patrón que `ShipsService`/`DonationsService`).
- **`DELETE /enemies/:id`**: elimina el registro — validar que exista antes de intentar borrar (mismo patrón).

### Estado actual del frontend

- Nueva pantalla, ej. `EnemiesPage` (`/enemigos`) — tabla (reutilizar `DataTable`, mismo patrón que `DonationsList`/`MyDonationsPage`) con nombre, ID de jugador, clan y notas. Formulario de alta visible solo para admin (mismo patrón condicional `isAdmin` ya usado en `DonationsPage`/`EventsPage`), y acciones de editar/eliminar por fila también admin-only (evaluar si conviene una edición inline en la tabla o un modal/dialog — revisar si `ConfirmDialog` ya usado en `PendingDonationsReview` sirve para confirmar el borrado).
- Agregar el link a **ambos** `ADMIN_ITEMS` y `JUGADOR_ITEMS` en el `Sidebar` (la lectura es para todos los roles, igual que `/eventos`/`/mis-donaciones`).

### Pendientes/dudas heredadas de etapas anteriores (no bloquean esta tarea)

- **Bootstrap del primer admin:** sigue sin automatizarse (manual por `psql`/Prisma Studio).
- **Verificación visual real en navegador:** ninguna pantalla del proyecto se probó visualmente en un browser real en esta sesión (agente sin herramienta de browser). Si el usuario ya las probó y encontró algo raro, resolverlo antes de seguir sumando pantallas.
- **Regla de `agents.md` (deploy):** antes de pushear cualquier cambio de `backend/`, reconstruir la imagen Docker localmente (`--no-cache` si se tocó Dockerfile/lockfile/config de build) y confirmar arranque real contra DB. Ver `.docs/errores_constantes/` antes de re-investigar cualquier fallo de deploy ya visto.
- **Procesos `nest start --watch` duplicados / caché incremental stale / `EADDRINUSE`:** sigue siendo un riesgo recurrente en esta sesión larga. Antes de levantar el backend: matar cualquier proceso `nest.js`/`start:dev`/`dist/main` que ya esté corriendo (`Get-CimInstance Win32_Process -Filter "Name = 'node.exe'"` en PowerShell) y borrar `dist/`/`tsconfig.build.tsbuildinfo` antes de arrancar limpio. **No matar procesos que el usuario haya levantado él mismo** para su propio uso — confirmar antes si no se está seguro de quién los levantó.
- **`psql` no está en el PATH de este entorno:** usar un script `node -e` con el paquete `pg` (dependencia transitiva vía `@prisma/adapter-pg`) para queries/inserts/deletes ad-hoc de verificación manual.
- **Generar un JWT de prueba sin pasar por el login real de Google:** `node -e` con el paquete `jsonwebtoken`, firmando `{ sub: '<userId>' }` con el mismo `JWT_SECRET` del `.env` — patrón ya usado y verificado para probar endpoints protegidos manualmente.
- **Pendiente de commit/push:** `[3.3]` a `[8.1]` quedan sin commitear al cierre de esta sesión — confirmar con el usuario antes de subir (regla de `agents.md`, autorización explícita cada vez). Solo `[2.3]`, el fix de CORS, `[3.1]` y `[3.2]` ya están subidos.
