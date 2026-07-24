## Próxima tarea: [12.3] Ver quiénes ya ganaron cada diseño

**Descripción (de `plan_de_trabajo.md`):** hoy solo existe la vista de quiénes **faltan** ganar un diseño (`GET /designs/:id/pending`, `[7.3]`/`[12.2]`) — falta la vista complementaria de quiénes **ya lo ganaron**. Nuevo endpoint `GET /designs/:id/winners` (mismo patrón de guards que `GET /designs/:id/pending` — accesible a todos los roles aprobados, no solo admin) que devuelve los jugadores que ya ganaron ese diseño, identificados por nombre de barco (no el nombre real del jugador, regla de privacidad ya aplicada desde `[10.4]`) — reusa el mismo patrón de "primer barco del usuario" ya usado en `DonationsService.findAll()`/`findPending()` para armar el identificador a partir de `DesignWinner` + `User.ships`. En el frontend, `DesignItem.tsx` gana un botón "Ver ganadores" (mismo patrón toggle que "Ver pendientes", con su propia query independiente).

**Verificación esperada:** marcar 2 de 5 jugadores como ganadores de un diseño hace que esos 2 aparezcan de inmediato en "Ver ganadores" (sin recargar), mientras que en "Ver pendientes" siguen apareciendo únicamente los 3 restantes.

**Prueba unitaria:** `designs.service.spec.ts` — `findWinners(designId)` devuelve exactamente los jugadores marcados como `DesignWinner` de ese diseño, con su `nombreBarco` correspondiente; devuelve lista vacía si todavía nadie ganó.

**Nota**: esta tarea se agregó a la Etapa 12 después de que esa etapa ya se había dado por cerrada (`[12.1]`/`[12.2]` completas) — se reabrió porque el pedido está directamente relacionado con lo que la etapa ya cubre (eventos/diseños/ganadores). No afecta el cierre de versión ya logrado hasta ahora.

### Estado actual del backend

- `DesignsService` (`backend/src/designs/designs.service.ts`) ya tiene `findPending(designId)` como referencia exacta de patrón — usa `Promise.all` para traer `designWinner.findMany` + `ship.findMany`, y arma un `Map` por `userId` con el nivel más alto. Para `findWinners`, el enfoque es más simple ya que no hay que calcular "el que falta" ni "nivel más alto por barco" — alcanza con:
  ```ts
  async findWinners(designId: string) {
    await this.ensureDesignExists(designId);
    const winners = await this.prisma.designWinner.findMany({
      where: { designId },
      include: {
        user: {
          select: {
            ships: { orderBy: { createdAt: 'asc' }, take: 1, select: { nombre: true } },
          },
        },
      },
    });
    return winners.map((w) => ({
      userId: w.userId,
      nombreBarco: w.user.ships[0]?.nombre ?? '—',
    }));
  }
  ```
  (mismo patrón de "primer barco por `createdAt` asc" ya usado en `DonationsService.findAll()` desde `[13.1]`/antes).
- `ensureDesignExists` ya es un método privado reusable en `DesignsService` — no duplicar esa validación.
- `DesignsController` (`backend/src/designs/designs.controller.ts`) gana `@Get(':id/winners')` sin `RolesGuard` (mismo nivel de acceso que `findPending`, todos los roles aprobados) — cuidado con el orden de rutas: ya existe `@Get(':id/pending')`, agregar `@Get(':id/winners')` como ruta hermana, sin conflicto.

### Estado actual del frontend

- `features/events/api.ts` gana `fetchDesignWinners(designId)` → `GET /designs/${designId}/winners`, reusando el tipo `PendingPlayer` ya existente (mismo shape `{ userId, nombreBarco, nivelMapa? }` — revisar si conviene reusarlo tal cual aunque `winners` no tenga `nivelMapa`, o crear un tipo separado `DesignWinnerRow` sin ese campo; usar criterio, probablemente más limpio un tipo nuevo sin `nivelMapa` ya que no aplica a esta lista).
- `DesignItem.tsx` (`frontend/src/pages/EventsPage/DesignItem.tsx`) — agregar un tercer estado `showWinners` (además de `showPending`/`showWinnersForm`, nombres ya parecidos, cuidado de no confundir "ver ganadores" con "marcar ganadores" al elegir el nombre de la variable — sugerido `showWinnersList` para diferenciar de `showWinnersForm`), con su propia query `winnersListQuery` (`queryKey: ['design-winners', design.id]`, `queryFn: () => fetchDesignWinners(design.id)`, `enabled: showWinnersList`), y un botón "Ver ganadores" junto a los otros dos en `designActions`. Al confirmar el marcado de ganadores (`mutation.onSuccess` ya existente), invalidar también `['design-winners', design.id]` además de `['design-pending', design.id]` para que la lista de ganadores se actualice en el momento si está visible.

### Pendientes/dudas heredadas (no bloquean esta tarea, pero son relevantes)

- **El bug del lockfile (`@emnapi/core`/`@emnapi/runtime`) es intermitente** — no reapareció en `[13.1]`, pero tampoco se sabe la causa raíz. Si vuelve a aparecer al hacer `docker build` (esta tarea SÍ toca `backend/`), aplicar el fix de siempre sin re-investigar: regenerar ambos lockfiles desde un contenedor Linux.
- **Regla de `agents.md` (deploy):** esta tarea toca `backend/` (controller + service, sin schema) — antes de pushear, `docker build --no-cache -t <temp> .` desde la raíz del repo y confirmar arranque real contra DB. Después de pushear, confirmar el deploy real en Railway.
- **Docker Desktop / Postgres local**: verificar que sigan corriendo (`clanes-postgres` healthy) antes de empezar.
- **Servidores de desarrollo locales**: al cierre de `[13.1]`, backend corriendo en `node dist/main` (no `--watch`) y frontend en Vite, ambos respondiendo `200`. Esta tarea toca `backend/`, así que hace falta reconstruir y reiniciar `node dist/main`.
- **`psql` no está en el PATH de este entorno local:** usar el script `node -e` + paquete `pg` para verificación ad-hoc; para producción, `DATABASE_PUBLIC_URL`.
- **Generar un JWT de prueba sin pasar por el login real de Google:** `node -e` con el paquete `jsonwebtoken`, firmando `{ sub: '<userId>' }` con el `JWT_SECRET` correspondiente (local: ver `backend/.env`; producción: `clan701jwt`).
- **Después de `[12.3]`, la siguiente tarea en orden numérico del plan es `[14.1]`** (marcar todas las notificaciones como leídas) — Etapa 13 ya está cerrada.
- **Pendiente de commit/push:** confirmar con la usuaria antes de subir cualquier cambio (regla de `agents.md`, autorización explícita cada vez). `[11.1]`, `[11.2]`, `[12.1]`, `[12.2]` y `[13.1]` siguen sin commitear al cierre de esta tarea.
