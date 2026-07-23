## Próxima tarea: [3.5] Solicitud de donación por jugador

**Descripción (de `plan_de_trabajo.md`):** endpoint `POST /donations/request` para jugadores, que exige adjuntar imagen de evidencia y crea la donación en estado `pendiente`.

**Verificación esperada:** un jugador solicita una donación sin adjuntar imagen y la request es rechazada; con imagen, queda creada en estado `pendiente`.

**Prueba unitaria:** `donations.service.spec.ts` — rechaza solicitud sin evidencia, crea en estado `pendiente` cuando la evidencia está presente.

**Definición de hecho de la Etapa 3** (no se cierra con esta tarea, falta también 3.6): admin puede registrar donaciones aprobadas directamente, jugador puede solicitar con evidencia, y el listado filtra correctamente. Tests en verde.

> **Numeración:** esta tarea era `[3.4]` en el plan original antes de insertar `[3.3] Layout y navegación lateral responsiva` (agregada fuera de plan a pedido del usuario). Ver `tareas_realizadas.md` si hace falta reconstruir el historial.

### Estado actual del backend (después de [3.1]-[3.4])

- **`DonationsModule` ya existe** (`backend/src/donations/`) con `DonationsController`/`DonationsService`. Esta tarea agrega `POST /donations/request` al mismo controller, con guards distintos: `JwtAuthGuard` + `ApprovedGuard` (sin `RolesGuard`/`@Roles(ADMIN)` — cualquier jugador aprobado puede solicitar, no solo admin).
- **`CloudinaryService` ya existe y verificado con subida real** (`backend/src/cloudinary/`, `[3.2]`) — esta es la tarea que finalmente lo usa. Inyectarlo en `DonationsService` (o directamente en el controller antes de llamar al service, siguiendo el patrón de Nest de subir el archivo en el controller vía `@UseInterceptors(FileInterceptor('evidencia'))` y pasar la URL ya resuelta al service — evaluar cuál mantiene mejor la separación de responsabilidades ya usada en el proyecto, probablemente subir en el controller y pasar `evidenciaUrl` al service, ya que `DonationsService.createDirect` no conoce de archivos).
- **Falta instalar/configurar Multer explícitamente para este endpoint** — el paquete `multer`/`@types/multer` ya están instalados desde `[3.2]`, pero no se usó ningún `@UseInterceptors(FileInterceptor(...))` todavía en ningún controller. Usar `FileInterceptor('evidencia', { storage: memoryStorage() })` (memoria, no disco) para que `file.buffer` esté disponible y se pueda pasar directo a `CloudinaryService.uploadImage(file)`.
- Nuevo método en `DonationsService`, ej. `createRequest(userId, input, file)`: valida los mismos campos que `createDirect` (monto/moneda/motivo/tipo) **más** que `file` esté presente (si no, `BadRequestException`), sube la evidencia con `CloudinaryService.uploadImage`, y crea la donación con `estado: 'PENDIENTE'` y `userId` tomado del JWT autenticado (no del body — a diferencia de `createDirect` donde el admin especifica a qué jugador se la atribuye, acá el jugador solo puede solicitar para sí mismo).
- Revisar si `tipo` en la solicitud del jugador debería estar restringido a `OPCIONAL` únicamente (tiene sentido de negocio: `OBLIGATORIA` y `MULTA` las genera el sistema/admin, no algo que un jugador "solicite" voluntariamente — ver `funcionalidades.md` línea 13: "Los jugadores solicitan una donación adjuntando una imagen como evidencia" en el contexto de donaciones opcionales). Decidir esto antes de implementar; si se restringe, forzar `tipo: 'OPCIONAL'` en el service en vez de aceptarlo del body.

### Estado actual del frontend

- **`DonationsPage` ya existe** (`/donaciones`, `[3.4]`) pero es **admin-only** — hoy la ruta y el link del sidebar solo están en `ADMIN_ITEMS`, no en `JUGADOR_ITEMS`. Esta tarea necesita su propia pantalla para jugador (formulario de solicitud con adjunto de archivo) — evaluar si conviene una página nueva (`SolicitarDonacionPage` o similar) o si `DonationsPage` se puede hacer condicional por rol (formulario distinto para admin vs jugador en la misma ruta). Agregar el link correspondiente a `JUGADOR_ITEMS` en `frontend/src/components/Sidebar/Sidebar.tsx` cuando se resuelva.
- **`apiFetch` (`frontend/src/lib/api.ts`) NO soporta `FormData`/multipart todavía** — siempre setea `Content-Type: application/json` y hace `JSON.stringify` del body. Para esta tarea hace falta o bien una función aparte (ej. `apiFetchMultipart`) que no fuerce ese header (dejar que el browser lo setee con el boundary correcto al pasar un `FormData` como body), o ajustar `apiFetch` para detectar si el body ya es `FormData` y omitir el header/stringify en ese caso. Ya estaba anotado como pendiente desde el inicio de la Etapa 3.
- Formulario con `<input type="file">` + React Hook Form — sería la primera vez que se maneja un archivo en un formulario del proyecto; revisar cómo RHF maneja `FileList`/`File` en `register`.

### Pendientes/dudas heredadas de etapas anteriores (no bloquean esta tarea)

- **Bootstrap del primer admin:** sigue sin automatizarse (manual por `psql`/Prisma Studio).
- **Verificación visual real en navegador:** el `Sidebar`/drawer mobile (`[3.3]`) y `DonationsPage` (`[3.4]`) no se probaron visualmente todavía (agente sin herramienta de browser). Si el usuario ya los probó y encontró algo raro, resolverlo antes de seguir sumando pantallas.
- **Regla de `agents.md` (deploy):** antes de pushear cualquier cambio de `backend/`, reconstruir la imagen Docker localmente (`--no-cache` si se tocó Dockerfile/lockfile/config de build) y confirmar arranque real contra DB. Ver `.docs/errores_constantes/` antes de re-investigar cualquier fallo de deploy ya visto.
- **Si se instalan paquetes nuevos con `npm install` en Windows (backend):** siempre regenerar el lockfile desde un contenedor Linux y verificar con `npm ci --omit=dev` — no debería hacer falta para esta tarea (`multer`/`cloudinary` ya instalados desde `[3.2]`), pero si se agrega algo más, tenerlo presente.
- **Procesos `nest start --watch` duplicados / caché incremental stale:** sigue siendo un riesgo recurrente y confuso — pasó de nuevo en la sesión de `[3.4]` (múltiples reinicios fallidos por `EADDRINUSE` y procesos zombis). Antes de levantar el backend, matar cualquier proceso `nest.js`/`start:dev`/`dist/main` que ya esté corriendo (`Get-CimInstance Win32_Process -Filter "Name = 'node.exe'"` en PowerShell) y borrar `dist/`/`tsconfig.build.tsbuildinfo` antes de arrancar limpio.
- **Pendiente de commit/push:** `[3.3]` y `[3.4]` quedan sin commitear al cierre de esta sesión — confirmar con el usuario antes de subir (regla de `agents.md`, autorización explícita cada vez). El resto (`[2.3]`, fix de CORS, `[3.1]`, `[3.2]`) ya está subido.
