## Próxima tarea: [12.2] Al marcar ganadores, solo mostrar jugadores que aún no ganaron ese diseño

**Descripción (de `plan_de_trabajo.md`):** el checklist de "Marcar ganadores" en `DesignItem.tsx` hoy se arma con `fetchPlayers()` (todos los jugadores del clan), sin excluir a quienes ya ganaron ese diseño específico — un admin puede terminar viendo y confundiéndose con jugadores ya premiados. El backend `GET /designs/:id/pending` (de `[7.3]`) ya calcula exactamente "quiénes faltan"; reusar esa misma consulta como fuente de datos del formulario de marcar ganadores, en vez de la lista completa de jugadores.

**Verificación esperada:** marcar 2 de 5 jugadores como ganadores de un diseño hace que esos 2 desaparezcan inmediatamente del checklist de "marcar ganadores" del mismo diseño (no solo de la lista de "pendientes").

**Prueba unitaria:** no aplica nueva (la lógica de exclusión ya está cubierta por los tests de `[7.3]`); si se justifica, test de componente del checklist filtrado.

**Definición de hecho de la Etapa 12** (se cierra con esta tarea): los diseños tienen imagen visible (`[12.1]`, ya completa), y el flujo de marcar ganadores solo ofrece jugadores que realmente faltan.

### Estado actual del frontend (esta tarea es **solo frontend**, sin cambios de backend)

- `DesignItem.tsx` (`frontend/src/pages/EventsPage/DesignItem.tsx`) hoy tiene **dos queries separadas**: `playersQuery` (`fetchPlayers()`, habilitada con `showWinnersForm`, usada para el checklist de "Marcar ganadores") y `pendingQuery` (`fetchDesignPending(design.id)`, habilitada con `showPending`, usada para la lista de "Ver pendientes"). El fix es simple: el checklist de "Marcar ganadores" debe usar los datos de `pendingQuery` (o una query equivalente a `fetchDesignPending`) en vez de `playersQuery` — eliminando la necesidad de `fetchPlayers()` en este componente por completo.
- Concretamente: cambiar `enabled: showWinnersForm` de `playersQuery` a que ambas acciones (`showPending` y `showWinnersForm`) compartan la misma query de pendientes (`enabled: showPending || showWinnersForm`), y que `jugadoresUnicos` (hoy deriva de `playersQuery.data` con `player.userId`/`player.nombreBarco`) pase a derivar de `pendingQuery.data` (que ya trae `userId`/`nombreBarco`/`nivelMapa` por jugador, sin necesidad de dedupear por `Map` ya que `findPending()` en el backend ya devuelve un registro por jugador, no por barco).
- Import a eliminar: `fetchPlayers` de `'../../features/players/api'` ya no hace falta en este archivo.
- **Importante**: al confirmar el marcado de ganadores (`mutation.onSuccess`), ya se invalida `['design-pending', design.id]` — eso automáticamente refresca tanto la lista de "pendientes" como el checklist de "marcar ganadores" ahora que comparten la misma fuente de datos, sin necesitar invalidar nada adicional.

### Pendientes/dudas heredadas (no bloquean esta tarea, pero son relevantes)

- **El bug del lockfile (`@emnapi/core`/`@emnapi/runtime`) reapareció en `[12.1]` sin causa clara** (no se corrió ningún `npm install` en esa tarea) — si vuelve a aparecer al hacer `docker build`, no asumir que es un caso aislado ya resuelto: aplicar el mismo fix de siempre (regenerar ambos lockfiles desde un contenedor Linux) sin perder tiempo re-investigando la causa raíz, documentado en `.docs/errores_constantes/railway-backend-deploy-npm-ci-y-dist-main.md`.
- **Esta tarea NO toca `backend/`** — no debería activar la regla de Docker `--no-cache` de `agents.md` (esa regla aplica cuando se toca `backend/`). Igual conviene correr `npm run build`/`npm run test`/`tsc -b` del frontend antes de dar la tarea por terminada.
- **Docker Desktop / Postgres local**: quedaron corriendo al cierre de `[12.1]` (`clanes-postgres` healthy) — no debería hacer falta reiniciarlos para esta tarea ya que no toca schema/backend.
- **Servidores de desarrollo locales**: quedaron corriendo (backend en `node dist/main`, no en modo `--watch` por la carrera de compilación documentada; frontend en `npm run dev`/Vite) — ambos respondiendo `200` al cierre de `[12.1]`. Como esta tarea es frontend puro, Vite debería recargar solo con HMR sin necesidad de reiniciar nada.
- **`psql` no está en el PATH de este entorno local:** usar el script `node -e` + paquete `pg` para verificación ad-hoc contra la DB local si hiciera falta (probablemente no, esta tarea no toca datos).
- **Generar un JWT de prueba sin pasar por el login real de Google:** `node -e` con el paquete `jsonwebtoken`, firmando `{ sub: '<userId>' }` con el `JWT_SECRET` correspondiente (local: ver `backend/.env`; producción: `clan701jwt`).
- **Pendiente de commit/push:** confirmar con la usuaria antes de subir cualquier cambio (regla de `agents.md`, autorización explícita cada vez). `[11.1]`, `[11.2]` y `[12.1]` siguen sin commitear al cierre de esta tarea.
