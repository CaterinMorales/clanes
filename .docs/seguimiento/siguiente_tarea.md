## Próxima tarea: [1.4] Endpoint y pantalla de aprobación de ingreso

**Descripción (de `plan_de_trabajo.md`):** endpoint admin `GET /users/pending` (lista solicitudes) y `PATCH /users/:id/approve` / `/reject`; pantalla de administración correspondiente en frontend con listado y acciones.

**Verificación esperada:** un admin ve el listado de pendientes con nombre, correo y barcos declarados (una vez exista la etapa 2, o placeholder hasta entonces); al aprobar, el usuario pasa a estado `aprobado` y puede acceder al resto de la app.

**Prueba unitaria:** `users.service.spec.ts` — aprobar cambia estado correctamente, rechazar cambia estado (o elimina, según se defina), solo admin puede ejecutar la acción.

**Definición de hecho de la Etapa 1** (se cierra con esta tarea): un usuario puede loguearse con Google, queda en `pendiente`, un admin lo aprueba, y a partir de ahí el JWT del usuario tiene acceso al resto de endpoints protegidos.

### ⚠️ Primera tarea que toca el frontend — todavía es 100% boilerplate

`frontend/` sigue siendo exactamente el scaffold de Vite (`src/App.tsx` con el contador de ejemplo). No existe: router, cliente HTTP/TanStack Query, ningún componente propio, ni sistema de estilos SASS aplicado (los tokens de color de `desiciones.md` no están todavía como CSS Custom Properties). Antes de construir "la pantalla de administración" en sí, probablemente haga falta un mínimo de setup de frontend (router, layout base, cliente de API) — evaluar si eso amerita agregarse como sub-paso de esta misma tarea o si conviene proponer una tarea de setup de frontend aparte antes de seguir (no está en el plan actual como ítem propio; usar criterio y, si hace falta, agregarlo al plan según la regla de `agents.md`: "si el trabajo pedido no está contemplado ahí, primero se agrega al plan").

### Estado actual del backend (tras Etapa 1 hasta [1.3])

- **Auth completo y funcionando de punta a punta:** login real con Google verificado (`GET /auth/google`), `GET /auth/me` protegido con `JwtAuthGuard` verificado (401 sin token, 200 con token válido).
- **Guards listos para usar:** `JwtAuthGuard` (`backend/src/auth/guards/jwt-auth.guard.ts`), `RolesGuard` (`.../roles.guard.ts`, requiere `@Roles(Role.ADMIN)` etc.), `ApprovedGuard` (`.../approved.guard.ts`, exige `estado === 'APROBADO'`). **Esta tarea [1.4] es la primera que los va a usar en un endpoint de negocio real** (antes solo tenían cobertura por unit tests + `/auth/me` con `JwtAuthGuard` solo).
- `PrismaService` disponible como provider global (`backend/src/prisma/`), no hace falta volver a instanciarlo.
- Un solo usuario real en la DB local: `caterin.morales5587@gmail.com`, `rol: JUGADOR`, `estado: PENDIENTE` — sirve para probar el flujo de aprobación real, pero **no hay ningún usuario `ADMIN` todavía**. Para probar el endpoint admin hace falta promover manualmente este usuario (o crear otro) a `ADMIN` vía `psql`/Prisma Studio, ya que no existe ningún mecanismo en la app para asignar el primer admin (es una decisión de bootstrap pendiente, ver más abajo).

### Diseño sugerido para el endpoint (a confirmar/ajustar durante la implementación)

- `GET /users/pending`: protegido con `JwtAuthGuard`, `ApprovedGuard`, `RolesGuard` + `@Roles(Role.ADMIN)`. Devuelve los `User` con `estado: PENDIENTE` (nombre, email; "barcos declarados" queda como placeholder/vacío hasta la Etapa 2, tal como el propio ítem del plan contempla).
- `PATCH /users/:id/approve` y `PATCH /users/:id/reject`: mismos guards. Approve cambia `estado` a `APROBADO`. Para "reject", el plan de Etapa 1 no define si es borrar el registro o dejarlo en otro estado — **no hay un estado `RECHAZADO` en el enum `UserStatus` actual** (solo `PENDIENTE`/`APROBADO`). Hay que decidir: ¿agregar un tercer valor al enum, o eliminar el `User` rechazado? `objetivos.md`/`funcionalidades.md` no lo especifican en detalle para este flujo de ingreso (a diferencia del rechazo de donaciones, que sí pide motivo visible). Definir esto antes de escribir la migración.
- Nuevo `UsersModule` (`backend/src/users/`) con `UsersService`/`UsersController`, siguiendo el mismo patrón que `AuthModule`.

### Decisiones relevantes de `desiciones.md` para el frontend de esta tarea

- **SASS puro, sin librerías de UI con estilos propios** (Radix solo para accesibilidad de componentes complejos — una tabla simple de aprobación probablemente no lo necesite todavía).
- **DataTable estandarizado obligatorio** para cualquier vista tabular (esta pantalla de pendientes es, justamente, la primera tabla real del proyecto) — construir sobre TanStack Table + SheetJS + jsPDF desde el inicio, no un `<table>` ad-hoc, aunque duela hacerlo para una sola pantalla.
- **Confirmación obligatoria para acciones de cambio de estado** (aprobar/rechazar) vía el diálogo de confirmación reutilizable sobre Radix UI.
- **Paleta de color pirata/naval** ya definida como tabla de tokens en `desiciones.md` — aplicar como CSS Custom Properties si todavía no existe ese setup (podría ser parte de esta tarea o quedar pendiente para la Etapa 10, que es donde el plan pone el theming formal — usar criterio, no bloquear la funcionalidad por falta de theming pulido).

### Pendientes/dudas a resolver antes de continuar

- **Bootstrap del primer admin:** no hay decisión documentada sobre cómo se asigna el primer usuario `ADMIN` (¿manual en DB la primera vez, semilla/seed script, variable de entorno con el email del admin inicial?). Proponer algo simple (ej. script de seed) o resolverlo manualmente por ahora y dejarlo anotado como mejora futura.
- **Estado de "rechazo" de ingreso:** definir si el enum `UserStatus` necesita un tercer valor o si "rechazar" significa eliminar el `User`.
- Confirmar con el usuario si conviene hacer primero un setup mínimo de frontend (router, cliente API, layout) antes de construir la pantalla de aprobación en sí.
