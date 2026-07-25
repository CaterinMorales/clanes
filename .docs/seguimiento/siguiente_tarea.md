## Próxima tarea: [19.1] Admin y supervisor pueden modificar el nombre del barco

**Estado:** siguiente en orden numérico del plan — **la Etapa 17 quedó completa** (`[17.1]`, `[17.2]`), y la Etapa 18 ya estaba completa de antes. Arranca la **Etapa 19** (edición de nombre/ID de barco, activar/desactivar cuentas, validación de `idCuenta`), agregada al plan a pedido explícito de la usuaria en una sesión anterior. No hay ninguna etapa más entre medio.

**Descripción (de `plan_de_trabajo.md`):** extender `PATCH /ships/:id` (ya usado por `[2.3]`/`[11.1]` para nivel de mapa y los checks de "full") para aceptar también `nombre`. Revisar el guard actual: si hoy solo permite rol `admin`, confirmar si existe (o hay que crear) un rol `supervisor` en el enum de roles de `User` — **si no existe todavía, este ítem depende de que el rol esté definido antes de extender el guard para incluirlo**. En `PlayersPage`, el nombre del barco pasa de texto de solo lectura a editable con el mismo patrón condicional por rol ya usado en los demás campos (editable si `isAdmin` o `isSupervisor`, solo lectura para jugador).

**Verificación esperada:** logueado como admin o como supervisor, editar el nombre de un barco en la tabla de jugadores lo refleja al instante; logueado como jugador, el campo aparece de solo lectura y un intento directo de `PATCH /ships/:id` con `nombre` devuelve 403.

**Prueba unitaria:** `ships.service.spec.ts` — actualiza `nombre` correctamente cuando lo ejecuta admin o supervisor; caso explícito de jugador recibiendo 403.

### ⚠️ Bloqueo a resolver antes de escribir código: el rol `SUPERVISOR` no existe todavía

Se confirmó en esta sesión que `enum Role` en `backend/prisma/schema.prisma` solo tiene `ADMIN` y `JUGADOR` — **no existe `SUPERVISOR`**. Como `[19.1]` explícitamente depende de que ese rol esté definido antes de extender el guard, hay una decisión de diseño previa que tomar (no es solo escribir código):

- Agregar `SUPERVISOR` al `enum Role` (migración simple, sin normalización de datos porque es agregar un valor nuevo al enum, no cambiar uno existente).
- Decidir qué más, además de nombre de barco, puede hacer un supervisor — revisar `RolesGuard`/`@Roles(...)` en todos los controllers que hoy son `@Roles(Role.ADMIN)` para ver si `[19.1]` requiere tocar más de uno o si el alcance de "supervisor" se limita estrictamente a lo que pide esta tarea (editar nombre de barco). **Recomendado: preguntarle a la usuaria el alcance exacto de "supervisor" antes de tocar código** — no asumir que supervisor debe tener los mismos permisos que admin en todo lo demás, dado que el plan solo menciona nombre de barco para este rol.
- Revisar `frontend/src/hooks/useCurrentUser.ts`/`types/user.ts` (`Role = 'ADMIN' | 'JUGADOR'`) y cualquier lugar que compare `rol === 'ADMIN'` de forma exclusiva (ej. `Sidebar.tsx`, `PlayersPage.tsx`) — agregar `SUPERVISOR` al tipo del frontend y decidir su propio ítem de menú/permisos de navegación si corresponde.

### Qué falta para `[19.1]` — nada empezado todavía

- Resolver el bloqueo de arriba primero (rol `SUPERVISOR`).
- `PATCH /ships/:id` en `backend/src/ships/ships.controller.ts`/`ships.service.ts` — revisar el guard actual (`@Roles(Role.ADMIN)` presumiblemente) y extenderlo a `@Roles(Role.ADMIN, Role.SUPERVISOR)` una vez exista el rol. Agregar `nombre` al DTO/interfaz de update si no está ya.
- `PlayersPage.tsx` (frontend) — el campo nombre de barco pasa a editable (mismo patrón `onBlur` ya usado para otros campos en esa tabla, ver `EnemiesPage.tsx`/`PlayersPage.tsx` de sesiones anteriores) para `isAdmin || isSupervisor`.
- **Nota:** `[19.2]` (validar `idCuenta` numérico máx. 15 dígitos), `[19.3]` (admin edita `idCuenta`) y `[19.4]` (activar/desactivar cuentas) son las siguientes 3 tareas de esta misma etapa — quedan pendientes después de `[19.1]`, no hace falta resolverlas ahora pero conviene tenerlas en mente si se termina tocando el mismo guard/controller de `ships` varias veces (podría convenir hacer `[19.1]`+`[19.3]` juntas ya que ambas tocan el mismo `PATCH /ships/:id`, a criterio de quien retome).
- Esta tarea **toca `backend/`** (schema si se agrega el rol, + servicio/controller) — aplica el gate completo de `agents.md` antes de pushear.

### Estado real de la Etapa 17 (completa)

- **`[17.1]`** (vincular donaciones con la regla + tabla de reglas con estado de pago): `Donation.donationRuleId`, migración, `findAllWithSummary()` con `groupBy`, `GET /donation-rules`, tabla nueva en `DonationRulesPage`. Verificado end-to-end con `docker build` real: crear regla → "2 generadas, 0 aprobadas" → aprobar una → "1 aprobada, 1 pendiente".
- **`[17.2]`** (evidencia de pago para obligatorias): `findPending()` cambia de filtrar por `tipo: 'OPCIONAL'` a `evidenciaUrl: { not: null }`; nuevo `attachEvidence()` + `PATCH /donations/:id/evidencia`; `MyDonationsPage` separada en Pendientes/Aprobadas/Rechazadas con input de subida de evidencia. Suite completa backend 156/156, frontend 18/18.

### ⚠️ Hallazgo importante de esta sesión: credenciales de Cloudinary inválidas en `backend/.env`

Al verificar `[17.2]` con una imagen real, `CloudinaryService.uploadImage()` falló con `Error: Unknown API key "484669289426418"` — la `CLOUDINARY_API_KEY` en `backend/.env` está **inválida o vencida**. No es un bug de código (es la misma `CloudinaryService` sin cambios desde `[3.2]`, ya usada por `POST /donations/request`) — es un problema de configuración/credenciales del entorno local. **Cualquier tarea futura que necesite subir una imagen real en local (evidencia de donación, imagen de diseño, etc.) va a fallar igual hasta que la usuaria revise/regenere esas credenciales en el dashboard de Cloudinary.** No bloqueó el cierre de `[17.2]` porque el resto del flujo (ruta, guards, validación de archivo faltante, y toda la lógica de negocio vía los 5 tests unitarios de `attachEvidence`) se verificó igual sin depender de una subida real exitosa — pero si la próxima sesión necesita probar un upload real, primero confirmar con la usuaria si ya corrigió esto.

### Pendientes/dudas heredadas (no bloquean esta tarea, pero son relevantes)

- **Credenciales de Cloudinary inválidas** — ver sección de arriba, es la novedad más relevante de esta sesión.
- **Bug de build local de backend:** si `npm run build` "termina bien" pero `backend/dist/` queda desactualizado (típicamente el Prisma Client compilado no refleja un cambio reciente de schema), borrar `backend/tsconfig.build.tsbuildinfo` y `backend/tsconfig.tsbuildinfo` antes de reconstruir.
- **El bug del lockfile (`@emnapi/core`/`@emnapi/runtime`) sigue sin causa raíz confirmada** — no reapareció en el `docker build --no-cache` de `[17.2]`.
- **Limitación de entorno: no hay navegador headless disponible** (Playwright/Chromium bloqueado por política de Windows). Verificar con tests de componente + revisión de código.
- **Docker Desktop en Windows y `--network host`:** no funciona como en Linux — mapear puerto explícito (`-p <host>:<container>`) y usar `--add-host=host.docker.internal:host-gateway` + `host.docker.internal` en `DATABASE_URL`.
- **`docker run --env-file .env` no interpreta comillas:** pasar secretos sin comillas explícitamente con `-e VAR=valor` si hace falta que combinen con un JWT firmado a mano.
- **Subir archivos con `curl -F` desde Git Bash en Windows:** usar rutas **relativas** al directorio actual (`-F "campo=@archivo.png"`), no rutas absolutas estilo `/c/Users/...` — con ruta absoluta `curl` devuelve `curl: (26) Failed to open/read local data from file/application` aunque el archivo exista y sea legible; con ruta relativa funciona sin problema. Confirmado en esta sesión.
- **Docker Desktop / Postgres local:** `clanes-postgres` quedó `Up`/healthy al cierre de esta sesión.
- **Servidores de desarrollo locales:** no quedó ningún servidor de prueba corriendo (contenedor de `[17.2]` eliminado). `backend/dist` quedó reconstruido y al día. Frontend (Vite) no se levantó en esta sesión.
- **Generar un JWT de prueba sin pasar por el login real de Google:** `node -e` con `jsonwebtoken`, firmando `{ sub: '<userId>' }` con el `JWT_SECRET` real (sin comillas) del entorno que se esté probando.
- **`psql` no está en el PATH:** usar `node -e` con `@prisma/adapter-pg` + `PrismaClient` generado desde **`backend/dist/generated/prisma/client`** (no `src/generated`, que falla al hacer `require()` directo) para queries ad-hoc; producción: `DATABASE_PUBLIC_URL`.
- **Trabajo en curso fuera del plan (configuración de dominio):** migración DNS de `clanes.site` a Cloudflare — nameservers cambiados y propagados, registros cargados. Falta confirmar "Active" en Cloudflare + SSL en Railway, y completar pasos 5-7 de `.docs/config_dominio.md`. No se tocó en esta sesión.
- **Pendiente de commit/push:** confirmar con la usuaria antes de subir cualquier cambio (regla de `agents.md`). Al cierre de esta sesión el working tree acumula sin commitear: `[16.2]`, `[16.3]`, `[17.1]` y ahora `[17.2]` — **cuatro tareas/etapas completas de principio a fin sin subir**. Este es un acumulado considerable; se le preguntó a la usuaria en las últimas 2 sesiones si prefería commitear antes de seguir y eligió continuar sumando trabajo — pero conviene volver a plantearlo antes de arrancar `[19.1]`, sobre todo porque esa tarea probablemente implica una decisión de producto (alcance del rol supervisor) que quizás la usuaria prefiera resolver en una conversación separada del código ya acumulado.
