## Próxima tarea: [3.4] Alta directa de donación por admin

**Descripción (de `plan_de_trabajo.md`):** endpoint `POST /donations` para admin, que crea la donación ya en estado `aprobada` (sin evidencia obligatoria).

**Verificación esperada:** el admin registra una donación de un jugador y esta aparece inmediatamente como `aprobada` en el listado.

**Prueba unitaria:** `donations.service.spec.ts` — donación creada por admin nace `aprobada`; validación de campos obligatorios (monto > 0, moneda, motivo).

**Definición de hecho de la Etapa 3** (no se cierra con esta tarea, faltan también 3.5 y 3.6): admin puede registrar donaciones aprobadas directamente, jugador puede solicitar con evidencia, y el listado filtra correctamente. Tests en verde.

> **Ojo con la numeración:** esta tarea era `[3.3]` en el plan original. Se insertó una tarea nueva `[3.3] Layout y navegación lateral responsiva` (no contemplada originalmente, agregada a pedido del usuario) y se corrió el resto: alta directa de admin pasó a `[3.4]`, solicitud de jugador a `[3.5]`, listado con filtros a `[3.6]`. Si algo en el historial de commits o conversaciones previas menciona "[3.3] alta de donación", se refiere a esta tarea con el número viejo.

### Estado actual del backend (después de [3.1], [3.2])

- **Modelo `Donation` ya existe y migrado**: `userId`, `monto` (`Decimal @db.Decimal(12,2)`), `moneda` (`String`), `fecha`, `motivo`, `tipo` (enum `OPCIONAL`/`OBLIGATORIA`/`MULTA`), `estado` (enum `PENDIENTE`/`APROBADA`/`RECHAZADA`, default `PENDIENTE`), `evidenciaUrl`/`comentarioAdmin`/`motivoRechazo` nullable.
- **`CloudinaryService` ya existe** (`backend/src/cloudinary/`) pero **esta tarea probablemente no lo necesite** — es alta directa por admin "sin evidencia obligatoria". `CloudinaryService` se usa recién en `[3.5]` (solicitud de jugador, con evidencia obligatoria).
- **Nuevo `DonationsModule`** a crear en `backend/src/donations/` (`DonationsController` + `DonationsService`), siguiendo el patrón ya establecido: `JwtAuthGuard` + `ApprovedGuard` + `RolesGuard`/`@Roles(Role.ADMIN)` para este endpoint admin-only (mismo patrón que `UsersController`/`PlayersController`).
- Validación manual en el service (sin `class-validator`, no está instalado, se optó por ese patrón desde `UsersService`/`ShipsService`): `monto > 0`, `moneda` no vacía, `motivo` no vacío. El endpoint crea la donación directamente con `estado: 'APROBADA'`.
- Duda a resolver con criterio al implementar: ¿el admin puede elegir el `tipo` (`OPCIONAL`/`OBLIGATORIA`/`MULTA`) al hacer el alta directa, o el endpoint fuerza alguno en particular? El plan no lo aclara — razonable permitir que el admin especifique cualquier tipo, ya que la distinción real del plan es "con evidencia obligatoria" (jugador) vs "sin evidencia obligatoria" (admin), no una restricción de tipo.

### Estado actual del frontend

- **El `Sidebar`/`AppLayout` ya existen** (`[3.3]`, recién completada) — cuando se construya la pantalla de alta/listado de donaciones, agregar el link correspondiente a `ADMIN_ITEMS`/`JUGADOR_ITEMS` en `frontend/src/components/Sidebar/Sidebar.tsx`. Hasta ahora el sidebar no tiene "Donaciones" porque no hay a dónde llevarlo todavía.
- Sin decisión tomada sobre si el formulario de alta directa de admin vive en una pantalla aparte o integrado al listado de `[3.6]` (con un botón que abre un formulario/modal). Dado que `[3.6]` es la tarea que construye el listado con filtros, evaluar si conviene implementar solo el backend de `[3.4]` ahora y dejar la integración de frontend para cuando el listado exista, o si conviene adelantar una pantalla de alta simple ya mismo. Usar criterio — no hay nada que lo bloquee de una forma u otra.
- **`apiFetch` (`frontend/src/lib/api.ts`) sigue sin soportar `FormData`/multipart** — no lo necesita `[3.4]` (JSON simple), pero sí `[3.5]` (adjunto de evidencia). Dejarlo para cuando llegue esa tarea.

### Pendientes/dudas heredadas de etapas anteriores (no bloquean esta tarea)

- **Bootstrap del primer admin:** sigue sin automatizarse (manual por `psql`/Prisma Studio).
- **Verificación visual real en navegador del `Sidebar`/drawer mobile ([3.3]):** no se pudo hacer en la sesión que lo construyó (agente sin herramienta de browser) — si el usuario ya lo probó y encontró algo raro (colapso mobile, apertura del drawer, opciones por rol), resolverlo antes de seguir sumando pantallas al menú.
- **Regla de `agents.md` (deploy):** antes de pushear cualquier cambio de `backend/`, reconstruir la imagen Docker localmente (`--no-cache` si se tocó Dockerfile/lockfile/config de build) y confirmar arranque real contra DB. Ver `.docs/errores_constantes/` antes de re-investigar cualquier fallo de deploy ya visto.
- **Si se instalan paquetes nuevos con `npm install` en Windows (backend):** siempre regenerar el lockfile desde un contenedor Linux y verificar con `npm ci --omit=dev` antes de confiar en que el build de Docker va a funcionar.
- **Procesos `nest start --watch` duplicados / caché incremental stale:** sigue siendo un riesgo recurrente. Verificar que no haya uno corriendo antes de levantar el backend.
- **Pendiente de commit/push:** `[3.3]` (layout/sidebar) queda sin commitear al cierre de esta sesión — confirmar con el usuario antes de subir (regla de `agents.md`, autorización explícita cada vez). El resto (`[2.3]`, fix de CORS, `[3.1]`, `[3.2]`) ya está subido.
