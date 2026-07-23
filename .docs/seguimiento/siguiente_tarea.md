## Próxima tarea: [2.2] Alta de barco(s) por el jugador

**Descripción (de `plan_de_trabajo.md`):** endpoint `POST /ships` (permite crear uno o varios barcos asociados al usuario autenticado) y formulario en frontend con filas dinámicas (agregar/quitar barco).

**Verificación esperada:** un jugador nuevo carga 2 barcos con IDs y nombres distintos, y ambos aparecen asociados a su cuenta.

**Prueba unitaria:** `ships.service.spec.ts` — crea uno o varios barcos, rechaza ID de cuenta duplicado si aplica la regla, asocia correctamente al userId del token.

**Definición de hecho de la Etapa 2** (no se cierra con esta tarea, falta también [2.3]): el flujo completo alta de barco → aparición en listado de jugadores → edición admin de nivel/checks funciona end-to-end, con tests en verde.

### Estado actual del proyecto (tras [2.1], modelo `Ship` ya existe)

- **Modelo `Ship` en Prisma ya creado y migrado** (`backend/prisma/schema.prisma`, migración `20260723191956_add_ship_model`): `id`, `userId` (FK a `User`), `idCuenta` (**`@unique` a nivel de DB** — decisión tomada en [2.1]: el service de esta tarea puede confiar en que el constraint de unicidad ya existe en la base; para el caso "rechaza ID de cuenta duplicado" alcanza con capturar el error de Prisma (`P2002`) o hacer un `findUnique` previo, no hace falta agregar la regla de negocio desde cero), `nombre`, `nivelMapa` (`Int`, default `0`), `fullCanones`/`fullMastiles` (`Boolean`, default `false`), `createdAt`/`updatedAt`. Relación `User.ships` (1:N) ya está en el schema.
- Prisma Client ya regenerado (`generated/prisma`) con el modelo `Ship` disponible.
- **Nada de esto tiene endpoint ni servicio todavía** — `[2.1]` fue puramente el schema. Esta tarea [2.2] es la que crea `ShipsModule`/`ShipsService`/`ShipsController` en `backend/src/ships/`, siguiendo el mismo patrón que `UsersModule` (`backend/src/users/`, tarea [1.4]: controller delgado + service con la lógica, guards a nivel de controller).
- `POST /ships` debe usar el `userId` del JWT autenticado (vía `JwtAuthGuard`, y probablemente `ApprovedGuard` — a confirmar si un jugador recién aprobado es el único caso que puede dar de alta barcos, o si también aplica estando `PENDIENTE` ya que el registro de barco es parte del flujo de alta inicial; **revisar esto antes de implementar**, no está 100% explícito en el plan si el alta de barco ocurre antes o después de la aprobación del admin). Ver `funcionalidades.md` línea 5: "Tras iniciar sesión por primera vez, el jugador declara uno o varios ID de cuenta..." — esto sugiere que el alta de barco podría ocurrir mientras el usuario todavía está `PENDIENTE` (antes de que el admin lo apruebe), lo cual afectaría qué guards poner en `POST /ships`.
- Debe soportar **crear varios barcos en una sola request** (array en el body), no solo uno — así lo pide la descripción del plan y el formulario de filas dinámicas del frontend.

### Frontend: falta instalar React Hook Form + Zod

- `desiciones.md` define **React Hook Form + Zod** como stack para "formularios dinámicos (alta de barcos, reglas de donación, multas)" — todavía no están instalados en `frontend/package.json`. Esta es la primera tarea que los necesita.
- Reutilizar lo que ya existe: `frontend/src/lib/api.ts` (cliente fetch + `ApiError`), `frontend/src/lib/session.ts` (JWT), patrón de `frontend/src/features/users/api.ts` (crear análogo `frontend/src/features/ships/api.ts`), y el patrón de página de `frontend/src/pages/PendingUsersPage/` como referencia de estructura (no es una tabla esta vez, es un formulario, pero sí reutilizar `ConfirmDialog` si hace falta confirmar antes de enviar).
- No hay decisión documentada sobre en qué ruta/pantalla vive este formulario (¿inmediatamente después del callback de Google, antes de ver el estado "pendiente"? ¿una pantalla aparte a la que el jugador accede después?) — usar criterio o preguntar si no está claro por el flujo de `funcionalidades.md`.

### Pendientes/dudas heredadas de etapas anteriores (no bloquean esta tarea)

- **Bootstrap del primer admin:** sigue sin automatizarse (manual por `psql`). No aplica a esta tarea.
- **Verificación visual en navegador:** ninguna pantalla del proyecto fue probada visualmente en un browser real todavía (no hay herramienta de browser disponible para el agente en esta sesión) — toda la verificación de frontend fue build/typecheck + inspección de código. Si el usuario prueba manualmente y encuentra algo raro, avisar antes de seguir.
- DB local: 1 usuario `ADMIN`/`APROBADO` real (`caterin.morales5587@gmail.com`, sin barcos) y 1 usuario de prueba `PENDIENTE` (`jugador.prueba@example.com`, `id: test-pendiente-1`). Ninguno tiene barcos cargados todavía — sirven para probar el alta real en esta tarea.
