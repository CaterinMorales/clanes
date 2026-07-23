## Próxima tarea: [4.1] Pantalla de revisión de solicitudes

**Descripción (de `plan_de_trabajo.md`):** endpoint `GET /donations/pending` (solo admin) y vista de revisión que muestra la evidencia adjunta de cada solicitud.

**Verificación esperada:** el admin ve solo las donaciones en estado `pendiente`, con la imagen de evidencia visible.

**Prueba unitaria:** `donations.service.spec.ts` — el endpoint retorna únicamente donaciones en estado `pendiente`.

**Definición de hecho de la Etapa 4** (no se cierra con esta tarea, falta también [4.2]): ciclo completo solicitud → revisión → aprobación/rechazo con motivo, verificado manualmente y con tests en verde.

### Estado actual del backend (después de Etapa 3, completa)

- **`DonationsModule` ya tiene `POST /donations`, `POST /donations/request` y `GET /donations?tipo=&estado=`** (este último admin-only, con `DonationsService.findAll(filters)`). Esta tarea [4.1] es casi un caso particular de `findAll` — **evaluar si conviene implementarlo como un método nuevo `findPending()` o simplemente llamar a `findAll({ estado: 'PENDIENTE' })` desde un endpoint `GET /donations/pending` dedicado** (más simple, reutiliza lo que ya existe; el plan pide el endpoint específico probablemente para que el frontend no tenga que armar el query param a mano en la pantalla de revisión, y para que quede claro semánticamente qué endpoint es "la cola de revisión del admin").
- **Ojo con el orden de rutas en el controller:** `@Get('pending')` debe declararse **antes** que cualquier futuro `@Get(':id')` en `DonationsController` si se llegara a agregar uno (no existe todavía, pero es una trampa común de NestJS/Express: rutas con parámetro dinámico capturan las rutas literales declaradas después). No es un problema ahora mismo (no hay `@Get(':id')`), pero tenerlo presente si se agrega en el futuro.
- **La vista de revisión necesita mostrar la imagen de evidencia** — el campo `evidenciaUrl` ya existe en el modelo y ya se llena correctamente desde [3.5] (URL real de Cloudinary, verificado). `findAll`/el nuevo endpoint de pending deberían incluir `evidenciaUrl` en la respuesta (hoy `DonationsService.findAll()` NO lo devuelve — el mapeo actual solo expone `id, jugador, monto, moneda, fecha, motivo, tipo, estado`, sin `evidenciaUrl`). Si se reutiliza `findAll`, hay que agregar `evidenciaUrl` a lo que devuelve (cambio aditivo, no debería romper `DonationsList` del frontend que ya consume `findAll`).

### Estado actual del frontend

- **`DonationsList` ya existe** (`frontend/src/pages/DonationsPage/DonationsList.tsx`, `[3.6]`) con filtros de tipo/estado y `DataTable`. La pantalla de revisión de [4.1] es conceptualmente distinta (no es "listado con filtros genéricos", es "cola de pendientes con evidencia visible e imagen clickeable/ampliable") — evaluar si conviene una pantalla/componente nuevo (ej. `PendingDonationsReview.tsx`) en vez de reusar `DonationsList` con un filtro fijo a `PENDIENTE`, ya que esta vista necesita mostrar la imagen (un `<img>` o thumbnail con link a `evidenciaUrl`), cosa que `DonationsList`/`DataTable` no hacen hoy (son solo texto en celdas).
- Sin decisión tomada sobre dónde vive esta pantalla en la navegación — ¿ruta nueva (`/donaciones/revision` o similar) con su propio link en el `Sidebar` (`ADMIN_ITEMS`), o una sección/tab dentro de `/donaciones` junto al formulario y el listado? Dado que ya son 3 cosas potencialmente en la misma página (formulario de alta, listado general, cola de revisión), evaluar si conviene separar en pestañas o rutas distintas para no sobrecargar `DonationsPage`. Usar criterio.

### Pendientes/dudas heredadas de etapas anteriores (no bloquean esta tarea)

- **Bootstrap del primer admin:** sigue sin automatizarse (manual por `psql`/Prisma Studio).
- **Verificación visual real en navegador:** ninguna de las pantallas de donaciones (`[3.4]`-`[3.6]`) ni el `Sidebar`/drawer mobile (`[3.3]`) se probaron visualmente en un browser real en esta sesión (agente sin herramienta de browser). Si el usuario ya las probó y encontró algo raro, resolverlo antes de seguir sumando pantallas — esta tarea en particular depende de que las imágenes se vean bien, que es justo el tipo de cosa que una verificación por API/curl no puede confirmar del todo.
- **Regla de `agents.md` (deploy):** antes de pushear cualquier cambio de `backend/`, reconstruir la imagen Docker localmente (`--no-cache` si se tocó Dockerfile/lockfile/config de build) y confirmar arranque real contra DB. Ver `.docs/errores_constantes/` antes de re-investigar cualquier fallo de deploy ya visto.
- **Procesos `nest start --watch` duplicados / caché incremental stale / `EADDRINUSE`:** sigue siendo un riesgo recurrente en esta sesión larga. Antes de levantar el backend: matar cualquier proceso `nest.js`/`start:dev`/`dist/main` que ya esté corriendo (`Get-CimInstance Win32_Process -Filter "Name = 'node.exe'"` en PowerShell) y borrar `dist/`/`tsconfig.build.tsbuildinfo` antes de arrancar limpio.
- **Al probar subida de archivos por `curl` en Windows/Git Bash:** escribir el archivo temporal con una ruta relativa dentro del propio directorio de trabajo, no con rutas tipo `/tmp/...`.
- **Pendiente de commit/push:** `[3.3]` a `[3.6]` quedan sin commitear al cierre de esta sesión — confirmar con el usuario antes de subir (regla de `agents.md`, autorización explícita cada vez). Solo `[2.3]`, el fix de CORS, `[3.1]` y `[3.2]` ya están subidos.
