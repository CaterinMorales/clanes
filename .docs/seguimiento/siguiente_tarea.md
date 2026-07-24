## Próxima tarea: [8.1] Modelo `Enemy` en Prisma

**Descripción (de `plan_de_trabajo.md`):** modelo con nombre, ID de jugador rival, clan y notas.

**Verificación esperada:** `prisma studio` refleja el modelo.

**Prueba unitaria:** no aplica (schema).

### Estado actual del backend

- Modelo puro de schema, análogo a `[1.1]`/`[2.1]`/`[3.1]`/`[5.1]`/`[7.1]` — sin lógica de negocio en esta tarea, eso es de `[8.2]`.
- Campos según `funcionalidades.md` #12: nombre (del jugador rival), ID de jugador (identificador in-game del rival, no un userId del sistema — es un jugador de otro clan, no tiene cuenta acá), clan al que pertenece, notas de observación (texto libre). Sin relación a `User` — es una entidad independiente, a diferencia de `Ship`/`Donation` que sí se relacionan 1:N con `User`.
- Correr `npx prisma migrate dev --name add_enemy_model` + `npx prisma generate` explícito (Prisma 7.x sigue sin correrlo solo).
- Verificar las columnas con el script `node -e` + `pg` ya usado en las últimas tareas (`psql` no está en el PATH de este entorno).

### Estado actual del frontend

- No aplica a esta tarea (solo schema). El CRUD con permisos diferenciados es `[8.2]`.

### Pendientes/dudas heredadas de etapas anteriores (no bloquean esta tarea)

- **Bootstrap del primer admin:** sigue sin automatizarse (manual por `psql`/Prisma Studio).
- **Verificación visual real en navegador:** ninguna pantalla del proyecto se probó visualmente en un browser real en esta sesión (agente sin herramienta de browser). Si el usuario ya las probó y encontró algo raro, resolverlo antes de seguir sumando pantallas.
- **Regla de `agents.md` (deploy):** antes de pushear cualquier cambio de `backend/`, reconstruir la imagen Docker localmente (`--no-cache` si se tocó Dockerfile/lockfile/config de build) y confirmar arranque real contra DB. Ver `.docs/errores_constantes/` antes de re-investigar cualquier fallo de deploy ya visto.
- **Procesos `nest start --watch` duplicados / caché incremental stale / `EADDRINUSE`:** sigue siendo un riesgo recurrente en esta sesión larga. Antes de levantar el backend: matar cualquier proceso `nest.js`/`start:dev`/`dist/main` que ya esté corriendo (`Get-CimInstance Win32_Process -Filter "Name = 'node.exe'"` en PowerShell) y borrar `dist/`/`tsconfig.build.tsbuildinfo` antes de arrancar limpio. **No matar procesos que el usuario haya levantado él mismo** para su propio uso — confirmar antes si no se está seguro de quién los levantó.
- **`psql` no está en el PATH de este entorno:** usar un script `node -e` con el paquete `pg` (dependencia transitiva vía `@prisma/adapter-pg`) para queries/inserts/deletes ad-hoc de verificación manual.
- **Generar un JWT de prueba sin pasar por el login real de Google:** `node -e` con el paquete `jsonwebtoken`, firmando `{ sub: '<userId>' }` con el mismo `JWT_SECRET` del `.env` — patrón ya usado y verificado para probar endpoints protegidos manualmente.
- **Pendiente de commit/push:** `[3.3]` a `[7.3]` quedan sin commitear al cierre de esta sesión — confirmar con el usuario antes de subir (regla de `agents.md`, autorización explícita cada vez). Solo `[2.3]`, el fix de CORS, `[3.1]` y `[3.2]` ya están subidos.
