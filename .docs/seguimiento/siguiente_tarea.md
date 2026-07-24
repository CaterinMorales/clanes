## Próxima tarea: [9.3] Endpoint de notificaciones + polling en frontend

**Descripción (de `plan_de_trabajo.md`):** `GET /notifications/me` (con filtro de no leídas) y `PATCH /notifications/:id/read`; en frontend, TanStack Query con `refetchInterval` y badge de contador.

**Verificación esperada:** generar una notificación y, sin recargar la página, verla aparecer en el badge dentro del intervalo de polling configurado; marcarla como leída la quita del contador.

**Prueba unitaria:** `notifications.service.spec.ts` — filtro de no leídas retorna el subconjunto correcto; marcar como leída persiste el cambio y no vuelve a contarla.

**Definición de hecho de la Etapa 9** (se cierra con esta tarea): los 4 disparadores generan notificación, el frontend las refleja vía polling, y marcar como leída funciona. Tests en verde.

### Estado actual del backend (después de [9.1], [9.2])

- **`NotificationsService` ya existe** (`backend/src/notifications/notifications.service.ts`, `[9.2]`) con `create()`/`createMany()`. Esta tarea le agrega `findMe(userId, soloNoLeidas?)` y `markAsRead(id, userId)`, más un `NotificationsController` nuevo (el módulo hoy no tiene controller, solo se usa como provider inyectado por otros módulos).
- **`GET /notifications/me`** (mismo patrón sin `RolesGuard` que `GET /donations/me` de `[6.1]` — cualquier usuario aprobado ve las suyas, filtradas estrictamente por `userId` del JWT): query param opcional `?soloNoLeidas=true` para filtrar por `leida: false`. Ordenar por `createdAt: 'desc'`.
- **`PATCH /notifications/:id/read`**: marca `leida: true` — validar que la notificación exista (`NotFoundException`) y que pertenezca al usuario autenticado (`ForbiddenException` o `NotFoundException` si es de otro usuario, mismo criterio que el resto del proyecto aplica para recursos propios — revisar si hay un precedente exacto o usar criterio).
- `NotificationsModule` necesita agregar el `NotificationsController` a su array de `controllers` (hoy solo tiene `providers`/`exports`).

### Estado actual del frontend

- **Decisión de arquitectura ya tomada en `desiciones.md`**: notificaciones por polling con TanStack Query (`refetchInterval`), no WebSockets — `TanStack Query | Manejo de estado del servidor en el frontend: cache, reintentos, y mecanismo de polling para notificaciones` ya está listado como tecnología usada para esto.
- Nuevo componente de badge/centro de notificaciones, ej. en el `Sidebar` (`frontend/src/components/Sidebar/Sidebar.tsx`) o en un header — un ícono/botón con contador de no leídas, usando `useQuery({ queryKey: ['notifications', 'unread'], queryFn: () => fetchNotifications({ soloNoLeidas: true }), refetchInterval: <algunos segundos> })`. Al hacer click, mostrar la lista (dropdown o página aparte) y permitir marcar cada una como leída (invalidando la query del contador).
- Evaluar si conviene una pantalla dedicada de notificaciones (`/notificaciones`) además del badge, o si el badge con un dropdown simple alcanza para el prototipo — usar criterio, el plan no lo especifica más allá de "badge de contador".

### Pendientes/dudas heredadas de etapas anteriores (no bloquean esta tarea)

- **Bootstrap del primer admin:** sigue sin automatizarse (manual por `psql`/Prisma Studio).
- **Verificación visual real en navegador:** ninguna pantalla del proyecto se probó visualmente en un browser real en esta sesión (agente sin herramienta de browser). Esta tarea en particular depende de comportamiento visible en tiempo real (polling/badge) — dejar explícitamente anotado en el reporte al usuario que la verificación de "aparece sin recargar dentro del intervalo" no pudo confirmarse visualmente, solo a nivel de API/lógica.
- **Regla de `agents.md` (deploy):** antes de pushear cualquier cambio de `backend/`, reconstruir la imagen Docker localmente (`--no-cache` si se tocó Dockerfile/lockfile/config de build) y confirmar arranque real contra DB. Ver `.docs/errores_constantes/` antes de re-investigar cualquier fallo de deploy ya visto.
- **Procesos `nest start --watch` duplicados / caché incremental stale / `EADDRINUSE`:** sigue siendo un riesgo recurrente en esta sesión larga. Antes de levantar el backend: matar cualquier proceso `nest.js`/`start:dev`/`dist/main` que ya esté corriendo (`Get-CimInstance Win32_Process -Filter "Name = 'node.exe'"` en PowerShell) y borrar `dist/`/`tsconfig.build.tsbuildinfo` antes de arrancar limpio. **No matar procesos que el usuario haya levantado él mismo** para su propio uso — confirmar antes si no se está seguro de quién los levantó.
- **`psql` no está en el PATH de este entorno:** usar un script `node -e` con el paquete `pg` (dependencia transitiva vía `@prisma/adapter-pg`) para queries/inserts/deletes ad-hoc de verificación manual.
- **Generar un JWT de prueba sin pasar por el login real de Google:** `node -e` con el paquete `jsonwebtoken`, firmando `{ sub: '<userId>' }` con el mismo `JWT_SECRET` del `.env` — patrón ya usado y verificado para probar endpoints protegidos manualmente.
- **Evitar tildes/acentos en strings de prueba pasados por `curl` en Git Bash:** un caracter acentuado (`ú`) en un valor de test llegó corrompido al servidor (problema de codificación de la consola, no de la aplicación) — usar solo ASCII en datos de prueba ad-hoc.
- **Pendiente de commit/push:** `[3.3]` a `[9.2]` quedan sin commitear al cierre de esta sesión — confirmar con el usuario antes de subir (regla de `agents.md`, autorización explícita cada vez). Solo `[2.3]`, el fix de CORS, `[3.1]` y `[3.2]` ya están subidos.
