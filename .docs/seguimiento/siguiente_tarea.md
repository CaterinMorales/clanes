## Próxima tarea: [19.2] Validar que el ID de cuenta del barco sea numérico y de máximo 15 dígitos

**Estado:** siguiente en orden numérico del plan — continúa la Etapa 19. `[19.1]` (admin puede modificar el nombre del barco) quedó completada y verificada de punta a punta en esta sesión.

**Aclaración de alcance ya resuelta (no volver a preguntar):** no existe ni debe crearse un rol `supervisor` — el sistema tiene únicamente `admin`/`jugador`. Las tareas de esta etapa que mencionaban "supervisor" ya fueron corregidas en `plan_de_trabajo.md` para decir solo "admin".

**Descripción (de `plan_de_trabajo.md`):** `idCuenta` (`Ship.idCuenta`, `String @unique`) no valida hoy formato ni longitud. Agregar validación (a nivel de DTO/`class-validator` si el input ya usa DTOs decorados, o validación manual en el servicio siguiendo el patrón ya usado para otros campos en `ShipsService`, según el criterio ya aplicado en tareas previas como `[18.1]`) que rechace valores no numéricos o con más de 15 dígitos, tanto en el alta (`POST /ships`, `[2.2]`) como en cualquier edición futura del campo. Aplicar la misma validación en el formulario de frontend correspondiente (`DeclareShipsPage`) con Zod (ej. `z.string().regex(/^\d{1,15}$/)`).

**Verificación esperada:** intentar declarar o editar un barco con un ID de cuenta que contenga letras, símbolos, o más de 15 dígitos es rechazado (backend y frontend); un ID numérico de hasta 15 dígitos se guarda sin problema.

**Prueba unitaria:** `ships.service.spec.ts` — rechaza `idCuenta` no numérico, rechaza `idCuenta` de más de 15 dígitos, acepta uno válido de exactamente 15 dígitos.

### Estado real de `[19.1]` (ya completada)

- `ShipsService.updateShip()` gana `nombre?: string` en `UpdateShipInput`, con `trim()` y rechazo de string vacío. `PATCH /ships/:id` ya era admin-only desde `[2.3]`, sin cambios de guard necesarios.
- `PlayersPage.tsx` (frontend): columna "Barco" editable solo para admin (mismo patrón `onBlur` que nivel de mapa/checks de "full" en la misma tabla).
- Verificación manual real con `docker build --no-cache` + contenedor contra Postgres real: `PATCH /ships/:id` con `nombre` como admin → 200, reflejado en `GET /players`; mismo request como jugador → 403. Suite completa backend 159/159, frontend 20/20.
- Nuevos tests: `ships.service.spec.ts` (nombre correcto, trim, rechazo de vacío) y `PlayersPage.test.tsx` (no existía antes).

### Qué falta para `[19.2]` — nada empezado todavía

- Revisar `ShipsService.createMany()` (`[2.2]`) — hoy valida solo que `idCuenta`/`nombre` no estén vacíos (`if (!ship.idCuenta?.trim() || !ship.nombre?.trim())`). Agregar validación de formato: numérico (`/^\d+$/`) y máximo 15 dígitos, tanto ahí como en `updateShip()` (que en `[19.3]` va a aceptar `idCuenta` en la edición — conviene escribir la validación como un método reusable, ej. `validateIdCuenta(idCuenta: string)`, para no duplicarla entre alta y edición cuando se llegue a `[19.3]`).
- Definir el mensaje de error claro (ej. "El ID de cuenta debe ser numérico, de máximo 15 dígitos.") y decidir si se usa `BadRequestException` simple (patrón ya establecido en el resto de `ShipsService`) o `class-validator` — el servicio hoy valida todo a mano, no usa DTOs decorados, así que lo más consistente es seguir con validación manual.
- Frontend: `DeclareShipsPage.tsx` (formulario de alta de barcos, `[2.2]`) — el campo `idCuenta` de cada fila dinámica pasa de `z.string().min(1, ...)` (revisar el schema Zod actual antes de asumir) a `z.string().regex(/^\d{1,15}$/, 'El ID de cuenta debe ser numérico, de máximo 15 dígitos.')`.
- Esta tarea **toca `backend/`** (cambio de validación en el servicio, sin schema/migración) — aplica el gate completo de `agents.md` antes de pushear.

### Pendientes/dudas heredadas (no bloquean esta tarea, pero son relevantes)

- **Credenciales de Cloudinary inválidas en `backend/.env`** (`CLOUDINARY_API_KEY`) — detectado en `[17.2]`, sigue sin resolver. No afecta a `[19.2]` (no sube imágenes), pero cualquier tarea que sí lo haga va a fallar igual hasta que la usuaria las revise/regenere en el dashboard de Cloudinary.
- **Bug de build local de backend:** si `npm run build` "termina bien" pero `backend/dist/` queda desactualizado, borrar `backend/tsconfig.build.tsbuildinfo` y `backend/tsconfig.tsbuildinfo` antes de reconstruir.
- **El bug del lockfile (`@emnapi/core`/`@emnapi/runtime`) sigue sin causa raíz confirmada** — no reapareció en el `docker build --no-cache` de `[19.1]`.
- **Limitación de entorno: no hay navegador headless disponible** (Playwright/Chromium bloqueado por política de Windows). Verificar con tests de componente + revisión de código.
- **Docker Desktop en Windows y `--network host`:** no funciona como en Linux — mapear puerto explícito (`-p <host>:<container>`) y usar `--add-host=host.docker.internal:host-gateway` + `host.docker.internal` en `DATABASE_URL`.
- **`docker run --env-file .env` no interpreta comillas:** pasar secretos sin comillas explícitamente con `-e VAR=valor` si hace falta que combinen con un JWT firmado a mano.
- **Subir archivos con `curl -F` desde Git Bash en Windows:** usar rutas relativas al directorio actual, no rutas absolutas estilo `/c/Users/...` (con ruta absoluta falla con `curl: (26) Failed to open/read local data from file/application`).
- **Docker Desktop / Postgres local:** `clanes-postgres` quedó `Up`/healthy al cierre de esta sesión.
- **Servidores de desarrollo locales:** no quedó ningún servidor de prueba corriendo (contenedor de `[19.1]` eliminado). `backend/dist` quedó reconstruido y al día. Frontend (Vite) no se levantó en esta sesión.
- **Generar un JWT de prueba sin pasar por el login real de Google:** `node -e` con `jsonwebtoken`, firmando `{ sub: '<userId>' }` con el `JWT_SECRET` real (sin comillas) del entorno que se esté probando.
- **`psql` no está en el PATH:** usar `node -e` con `@prisma/adapter-pg` + `PrismaClient` generado desde `backend/dist/generated/prisma/client` (no `src/generated`) para queries ad-hoc; producción: `DATABASE_PUBLIC_URL`.
- **Trabajo en curso fuera del plan (configuración de dominio):** migración DNS de `clanes.site` a Cloudflare — nameservers cambiados y propagados, registros cargados. Falta confirmar "Active" en Cloudflare + SSL en Railway, y completar pasos 5-7 de `.docs/config_dominio.md`. No se tocó en esta sesión.
- **Pendiente de commit/push:** confirmar con la usuaria antes de subir cualquier cambio (regla de `agents.md`). Al cierre de esta sesión el working tree acumula sin commitear: `[16.2]`, `[16.3]`, `[17.1]`, `[17.2]` y ahora `[19.1]` — **cinco tareas/etapas completas de principio a fin sin subir**. Se le preguntó a la usuaria en varias sesiones seguidas si prefería commitear antes de seguir y eligió continuar sumando trabajo — el acumulado ya es considerable, conviene plantearlo de nuevo antes de seguir con `[19.2]`.
