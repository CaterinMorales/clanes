# Instrucciones para agentes

Este archivo es el **punto de entrada obligatorio** para cualquier agente que trabaje en este proyecto. Antes de ejecutar cualquier tarea, todo agente debe leer estos documentos, en este orden, para tomar contexto completo:

1. `contexto.md`
2. `objetivos.md`
3. `funcionalidades.md`
4. `desiciones.md`
5. `seguimiento/plan_de_trabajo.md`
6. `seguimiento/siguiente_tarea.md`
7. `seguimiento/tareas_realizadas.md`
8. `errores_constantes/` (todos los archivos de la carpeta)

`errores_constantes/` documenta errores que **ya se repitieron más de una vez** (builds rotos, bugs de configuración, incidentes de deploy) junto con su causa raíz y la solución verificada — pensado específicamente para que un agente sin memoria de la conversación donde se diagnosticó no pierda tiempo re-investigando algo que ya se resolvió antes. Cada archivo nuevo que se agregue ahí debe seguir el mismo criterio: solo problemas que costó tiempo diagnosticar y que son razonablemente propensos a repetirse (no cualquier bug puntual).

Estas instrucciones aplican a **todos los agentes por igual**, sin importar qué herramienta o modelo se esté usando: son las reglas comunes del proyecto.

## Reglas de trabajo

- No asumir decisiones ya tomadas: si `desiciones.md` ya resolvió algo (stack, arquitectura, diseño, alcance de negocio), no se vuelve a discutir salvo que el usuario lo pida explícitamente.
- Toda tarea a ejecutar debe corresponder a una tarea existente en `seguimiento/plan_de_trabajo.md`. Si el trabajo pedido no está contemplado ahí, primero se agrega al plan (con el mismo formato de tarea: Estado, Descripción, Verificación, Prueba unitaria) antes de implementarlo.
- Toda funcionalidad nueva debe incluir su prueba unitaria correspondiente, según lo definido en la tarea del plan.
- Ante cualquier cambio en el código (nueva funcionalidad, refactor, fix), el agente debe apoyarse en el grafo de conocimiento generado por el MCP **codebase-memory-mcp** (configurado en `.mcp.json`) para entender la estructura existente, dependencias y posible impacto antes de modificar código, en lugar de basarse solo en búsquedas de texto (grep). El grafo se mantiene actualizado automáticamente (`auto_index`/`auto_watch`); si se sospecha que está desactualizado, se puede forzar una reindexación completa con `codebase-memory-mcp cli reindex`.
- Ante cualquier tarea que involucre **Prisma** (diseño de `schema.prisma`, migraciones, uso del Prisma Client, configuración de base de datos, deploy), el agente debe consultar primero las skills de referencia oficiales instaladas en `backend/.agents/skills/` (por ejemplo `prisma-cli/`, `prisma-client-api/`, `prisma-database-setup/`, `prisma-compute/`, `prisma-driver-adapter-implementation/`, `prisma-mongodb-upgrade/`), en lugar de asumir sintaxis o comandos de memoria. Cada carpeta tiene un `SKILL.md` con el resumen y una carpeta `references/` con detalle por subtema (ej. `references/migrate-dev.md`, `references/postgresql.md`). Estas skills fueron generadas automáticamente por `npx prisma init` (Prisma CLI 7.x) y se mantienen versionadas junto al proyecto.
- **El agente no tiene autorización para hacer `git commit` ni `git push`, a ninguna rama, sin autorización previa explícita del usuario dentro de esa misma conversación.** Esto aplica siempre, incluso al cerrar una tarea del plan: el trabajo se deja hecho y verificado en el working tree, pero el commit/push lo autoriza el usuario explícitamente antes de ejecutarse. Una autorización dada en una tarea o conversación anterior no se traslada automáticamente a las siguientes — hay que volver a pedirla cada vez, salvo que el usuario indique lo contrario.
- **Antes de pushear cualquier cambio que toque `backend/`** (código, `schema.prisma`, `Dockerfile`, `package.json`/lockfile, configuración de TypeScript), el agente debe reconstruir la imagen de producción localmente y confirmar que arranca de verdad, no solo que compila:
  1. `docker build --no-cache -t <nombre-temporal> backend` (`--no-cache` es obligatorio si se tocó `Dockerfile`, `package.json`/lockfile, o config de build — una capa cacheada puede esconder justamente el tipo de bug que ya pasó acá).
  2. Levantar el contenedor contra una base de datos real (la de desarrollo local alcanza) y confirmar con `curl` que responde `200` en `/`, con logs limpios (sin `MODULE_NOT_FOUND`, sin excepciones al bootear módulos).
  3. Borrar la imagen/contenedor de prueba al terminar.
  Esta verificación es la única forma confiable de detectar que el `Dockerfile` de producción sigue funcionando — `npm run build`/`npm test` en local **no alcanzan**, porque los incidentes reales documentados en `errores_constantes/` (lockfile roto, `dist/main` no encontrado, extensión `.ts` mal compilada) pasaron justamente builds y tests en verde. Después de pushear, además confirmar el deploy real en Railway (`railway status` hasta ver `Online`, y un `curl` a la URL pública) — la verificación local no reemplaza la confirmación en producción, porque ya se dio un caso en este proyecto de un bug que solo aparecía en la infraestructura de build de Railway y no en local (ver `errores_constantes/railway-backend-deploy-npm-ci-y-dist-main.md`, Variante D).
  - Si algo de esto falla o el deploy en Railway no coincide con lo verificado en local, revisar primero `errores_constantes/` antes de re-investigar desde cero.

## Al finalizar una tarea

Cada vez que un agente ejecuta una tarea del plan, debe dejar el proyecto en un estado consistente actualizando **los tres documentos de seguimiento**, en este orden:

1. **`seguimiento/plan_de_trabajo.md`**: actualizar el checklist (`- **Estado:**`) de la tarea ejecutada.
   - `[ ]` Pendiente → `[~]` En progreso, si se dejó a medio hacer.
   - `[~]` En progreso → `[x]` Completada, solo si se cumplió la verificación descrita y, cuando aplica, la prueba unitaria pasa en verde.
   - No marcar `[x]` una tarea cuya verificación no se haya comprobado realmente.

2. **`seguimiento/tareas_realizadas.md`**: agregar una entrada breve de log al **principio** del archivo (orden: de la más reciente a la más antigua). Formato sugerido por entrada:

   ```
   ## [YYYY-MM-DD] [N.M] Título de la tarea
   - Qué se hizo (1-3 líneas, sin repetir la descripción completa del plan).
   - Resultado de la verificación (ok / observaciones).
   - Archivos/módulos principales tocados.
   ```

   El log debe ser breve — es un registro histórico de referencia rápida, no una repetición del plan ni del código.

3. **`seguimiento/siguiente_tarea.md`**: dejar escrita, con el mayor nivel de detalle posible, cuál es la siguiente tarea a abordar en la próxima sesión de trabajo. Debe permitir a cualquier agente (sin memoria de esta conversación) continuar sin tener que re-derivar contexto. Debe incluir:
   - Identificador y título de la tarea del plan (`[N.M] ...`).
   - Estado real en el que quedó lo último tocado (qué está hecho, qué falta, qué quedó a medias o roto si aplica).
   - Decisiones relevantes de `desiciones.md` que apliquen directamente a esa tarea.
   - Cualquier bloqueo, duda o dependencia pendiente que el agente debía resolver antes de continuar.
   - Este archivo se **sobrescribe** en cada actualización: siempre refleja el estado actual, no un historial (para eso está `tareas_realizadas.md`).

Estos tres archivos deben quedar actualizados antes de dar una tarea por terminada, incluso si el usuario no lo pide explícitamente en el mensaje.

## Versionado del proyecto (MVP y versiones futuras)

El proyecto avanza en **versiones**. La primera es el MVP (v1.0), que corresponde a las Etapas 0 a 10 de `seguimiento/plan_de_trabajo.md`. Después del MVP van a salir versiones nuevas con más funcionalidades — el objetivo de esta regla es no perder el registro de qué se hizo en cada una.

**Las etapas de la próxima versión se pueden ir agregando a `plan_de_trabajo.md` antes de que la versión actual esté formalmente cerrada** — no hace falta esperar. Se agregan al final del archivo, **continuando la numeración de etapas** (ej. si el MVP llega hasta la Etapa 10, la siguiente versión arranca en la Etapa 11), bajo un encabezado que identifique a qué versión pertenecen (ej. `## Versión 1.1`), con el mismo formato de tarea de siempre (Estado, Descripción, Verificación, Prueba unitaria). Es normal que el archivo tenga, a la vez, etapas ya cerradas de la versión anterior y etapas en preparación/progreso de la siguiente.

**Ningún agente decide por su cuenta que una versión está cerrada** — eso lo confirma el usuario explícitamente, e indica hasta qué etapa llega esa versión. Cuando el usuario confirma el cierre de una versión, el agente debe:

1. Extraer del `plan_de_trabajo.md` **solo las etapas de la versión que se cierra** (no el archivo completo — puede haber etapas de la próxima versión ya mezcladas ahí) y copiarlas tal cual a `seguimiento/versiones/vX.Y-<nombre-corto>.md`, como snapshot congelado. Ese archivo no se vuelve a editar después de archivado — es un registro histórico.
2. Agregar una fila en `seguimiento/versiones/README.md` indexando la versión: número, nombre corto, etapas incluidas, fecha de cierre, link al snapshot.
3. En `plan_de_trabajo.md`, **quitar las etapas ya archivadas** (quedaron guardadas en el snapshot) y dejar solo las etapas de la versión en curso — las que ya estaban en preparación siguen ahí tal cual, sin reescribirlas.
4. `tareas_realizadas.md` y `siguiente_tarea.md` **no se tocan** por el versionado en sí — siguen funcionando exactamente igual entre versiones (log cronológico continuo y puntero al estado actual, respectivamente), sin importar en qué versión esté el proyecto.

`seguimiento/versiones/` no es parte de la lectura obligatoria de la sección "Instrucciones para agentes" de arriba — es un archivo histórico, se consulta solo si hace falta ver qué incluyó una versión anterior.
