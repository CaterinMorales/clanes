## Próxima tarea: [3.3] Alta directa de donación por admin

**Descripción (de `plan_de_trabajo.md`):** endpoint `POST /donations` para admin, que crea la donación ya en estado `aprobada` (sin evidencia obligatoria).

**Verificación esperada:** el admin registra una donación de un jugador y esta aparece inmediatamente como `aprobada` en el listado.

**Prueba unitaria:** `donations.service.spec.ts` — donación creada por admin nace `aprobada`; validación de campos obligatorios (monto > 0, moneda, motivo).

**Definición de hecho de la Etapa 3** (no se cierra con esta tarea, faltan también 3.4, 3.5): admin puede registrar donaciones aprobadas directamente, jugador puede solicitar con evidencia, y el listado filtra correctamente. Tests en verde.

### Estado actual del backend (después de [3.1] y [3.2])

- **Modelo `Donation` ya existe y está migrado** (`backend/prisma/schema.prisma`, migración `20260723220930_add_donation_model`): `userId`, `monto` (`Decimal @db.Decimal(12,2)`), `moneda` (`String` libre), `fecha`, `motivo`, `tipo` (enum `DonationType`: `OPCIONAL`/`OBLIGATORIA`/`MULTA`), `estado` (enum `DonationStatus`: `PENDIENTE`/`APROBADA`/`RECHAZADA`, default `PENDIENTE`), `evidenciaUrl`/`comentarioAdmin`/`motivoRechazo` nullable.
- **`CloudinaryService` ya existe** (`backend/src/cloudinary/`, `CloudinaryModule` ya registrado en `AppModule`), con `uploadImage(file): Promise<string>`. Esta tarea [3.3] es alta por **admin sin evidencia obligatoria**, así que probablemente **no necesite** `CloudinaryService` todavía — eso lo va a usar recién [3.4] (solicitud por jugador, con evidencia obligatoria). Confirmar este razonamiento al implementar: si el plan de [3.3] dice "sin evidencia obligatoria" es porque el admin da la donación por comprobada directamente, no adjunta imagen.
- **Nuevo `DonationsModule`** (`backend/src/donations/`) a crear, seguido el mismo patrón ya establecido: `DonationsController` + `DonationsService`, guards `JwtAuthGuard` + `ApprovedGuard` + `RolesGuard`/`@Roles(Role.ADMIN)` para este endpoint (es admin-only). El endpoint recibe `userId` (a quién se le atribuye la donación), `monto`, `moneda`, `motivo`, `tipo` — revisar si `tipo` debe ser seleccionable por el admin (¿puede el admin cargar una `OPCIONAL` retroactivamente, o solo tiene sentido `OBLIGATORIA`/`MULTA` para altas directas? El plan no lo aclara — usar criterio, probablemente cualquier tipo sea válido para un alta directa de admin, ya que el plan solo distingue "con evidencia obligatoria" (jugador) vs "sin evidencia obligatoria" (admin), no restringe por tipo).
- **Validación de campos** (pedida explícitamente por la prueba unitaria del plan: "monto > 0, moneda, motivo"): dado que el proyecto no tiene `class-validator` instalado (se optó por validación manual en el service, ver `UsersService`/`ShipsService` como precedente), seguir el mismo patrón — validar a mano en el service y lanzar `BadRequestException`, no instalar una librería nueva para esto.

### Estado actual del frontend

- Sin cambios desde [2.3]. Para el formulario de alta directa de admin (sin adjunto de archivo), se puede seguir el mismo patrón de `DeclareShipsPage` (React Hook Form + Zod) sin necesitar todavía el soporte de `FormData`/multipart en `apiFetch` — eso sigue reservado para [3.4].
- Nueva pantalla a crear: algo como `frontend/src/pages/DonationsPage/` o una sub-sección — todavía no hay decisión de si el alta directa de admin vive en la misma pantalla que el listado de donaciones ([3.5], con un botón "Registrar donación" que abre un formulario/modal) o en una ruta aparte. Dado que [3.5] (listado con filtros) viene después en el plan, probablemente lo más simple para esta tarea sea implementar **solo el endpoint backend** + su test unitario, dejando la integración de frontend (formulario + botón dentro del listado) para cuando exista el listado en [3.5] — evaluar con criterio si conviene adelantar un formulario aislado ahora o esperar. Recordar la deuda de navegación ya anotada (sin layout compartido, cada pantalla nueva suma otro link suelto).

### Pendientes/dudas heredadas de etapas anteriores (no bloquean esta tarea)

- **Bootstrap del primer admin:** sigue sin automatizarse (manual por `psql`/Prisma Studio).
- **Layout/navegación real:** sigue sin resolverse, cada vez más notorio con cada pantalla nueva.
- **Regla de `agents.md` (deploy):** antes de pushear cualquier cambio de `backend/`, reconstruir la imagen Docker localmente (`--no-cache` si se tocó Dockerfile/lockfile/config de build) y confirmar arranque real contra DB. Ver `.docs/errores_constantes/` antes de re-investigar cualquier fallo de deploy ya visto.
- **Si se instalan paquetes nuevos con `npm install` en Windows:** siempre regenerar el lockfile desde un contenedor Linux (`docker run ... node:22-slim npm install`) y verificar con `npm ci --omit=dev` antes de confiar en que el build de Docker va a funcionar — pasó de nuevo en [3.2] con `cloudinary`/`multer`, exactamente el patrón ya documentado en `errores_constantes/`.
- **Procesos `nest start --watch` duplicados / caché incremental stale:** sigue siendo un riesgo recurrente. Verificar que no haya uno corriendo antes de levantar el backend (`netstat -ano` sobre el puerto 3000).
- **Pendiente de commit/push:** [2.3], el fix de CORS, [3.1] y [3.2] siguen sin commitear — confirmar con el usuario antes de subir (regla de `agents.md`, autorización explícita cada vez). Ojo particular con `backend/.env` en este punto: nunca debe commitearse (ya está gitignoreado, pero vale la pena confirmar con `git status` antes de cualquier `git add` amplio, dado que ahora tiene credenciales reales de Cloudinary además de las de Google).
