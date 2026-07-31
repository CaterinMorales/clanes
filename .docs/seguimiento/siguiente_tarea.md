## Estado: no quedan tareas pendientes en `plan_de_trabajo.md`

**Las 24 etapas del plan actual (32-54) están completas.** La última en cerrarse fue la Etapa 54 (`[54.1]`, desempate por progreso en `participantesTickets`), confirmada con `grep -c "\[ \] Pendiente" plan_de_trabajo.md` → `0`. No hay ninguna sub-tarea lista para ejecutar de inmediato.

**Qué hacer si se retoma esta sesión sin instrucciones nuevas:**
1. Confirmar con `grep "\[ \] Pendiente" plan_de_trabajo.md` que sigue sin haber tareas pendientes (por si la usuaria agregó algo entre turnos — ya pasó varias veces).
2. Si sigue vacío, **no inventar trabajo nuevo** — preguntarle a la usuaria qué quiere hacer. El punto más urgente pendiente de esta sesión sigue siendo el commit/push (ver nota al final): hay sub-tareas completas sin commitear desde `[38.1]` hasta `[54.1]`, acumuladas a lo largo de toda la sesión.
3. Si la usuaria pide una etapa nueva, seguir el mismo ciclo de siempre (implementación + tests + `docker build --no-cache` + verificación en vivo + actualizar los tres documentos de seguimiento) documentado en las entradas de abajo.

### Última tarea cerrada: `[54.1]` Backend — `participantesTickets` desempata por progreso hacia el próximo ticket (cierra Etapa 54 y todo el plan actual)

- **`raffles.service.ts`:** `participantesTickets` pasó de `.sort((a, b) => b.tickets - a.tickets)` (sin desempate) a un sort que compara `tickets` descendente y, a igualdad, compara el mayor porcentaje (`actual/total`) entre las reglas de `progresoProximoTicket` de cada barco (nuevo helper privado `mayorProgresoPorcentaje`). Se usa el **máximo** entre monedas, no la suma, para no premiar artificialmente a un barco que combina oro+perlas por sobre uno que avanza mucho en una sola.
- **Sin cambios de contrato:** `progresoProximoTicket` ya viajaba en la respuesta desde `[50.2]` — el desempate se calcula con datos que el frontend ya recibía, sin tocar `RaffleParticipantsTable.tsx`/`RaffleTopRanking.tsx` (`[53.1]`), que ya consumen el orden que llega del backend.
- **Tests nuevos:** 3 casos en `raffles.service.spec.ts` (dos barcos en `0` tickets con distinto progreso quedan ordenados por progreso descendente; un barco con más tickets queda primero aunque tenga menos progreso que otro con menos tickets; el desempate usa el mayor porcentaje entre reglas combinadas oro+perlas, no la suma — caso diseñado para que "sumar" y "tomar el máximo" den resultados opuestos y así confirmar cuál de los dos se está usando realmente).
- **Detalle de lint:** los nuevos `.map((p) => p.shipId)` sobre el resultado de `getParticipantes` (tipo unión, no siempre bien inferido en el contexto del test) dispararon `no-unsafe-return`/`no-unsafe-member-access` — se resolvió anotando el parámetro del callback (`(p: { shipId: string })`), sin necesidad de un cast más invasivo.
- **Verificado en vivo contra Postgres real:** sorteo `TICKETS` de prueba (regla ORO, 100M por ticket) con dos donaciones reales aprobadas — un barco al 10% de su próximo ticket, otro al 90% — confirmó que `GET /sorteos/:id/participantes` devuelve primero al del 90%, luego el del 10%, luego el barco sin ninguna donación (0%), los tres empatados en `0` tickets. Datos de prueba borrados.
- `docker build --no-cache -f Dockerfile .` exitoso (con cambios reales de backend). Suite backend 372/372 (369 + 3 nuevos). `tsc`/`npm run build` limpios; `eslint` limpio salvo los mismos 6 `no-unsafe-assignment` pre-existentes en `raffles.service.spec.ts` (no una regresión). Suite frontend sin cambios (223/223, no re-corrida por ser un cambio puramente de backend).
- **Etapa 54 completa** (`[54.1]`, única sub-tarea) — **cierra las veinticuatro etapas del plan actual (32-54), sin sub-tareas `[ ] Pendiente` restantes** (confirmado con `grep -c`).
- Archivo tocado: `backend/src/raffles/{raffles.service.ts,raffles.service.spec.ts}`.
- **Sin commitear todavía** — ver nota de "Commit/push" al final.

### Tarea cerrada anterior: `[53.1]` Frontend — componente compartido `RaffleParticipantsTable` + reemplazo del top 10 en Inicio (cierra Etapa 53)

### Última tarea cerrada: `[53.1]` Frontend — componente compartido `RaffleParticipantsTable` + reemplazo del top 10 en Inicio (cierra Etapa 53)

- **Pedido directo de la usuaria, ejecutado en el mismo turno:** no vino con "vamos con siguiente_tarea.md" ni "agregá al plan" — se le preguntó explícitamente si prefería que se implementara ya o que se documentara como etapa nueva para después, y eligió implementarlo ya. Se agregó igual una Etapa 53 al plan (ya cerrada) para mantener la trazabilidad de los tres documentos.
- **`RaffleParticipantsTable.tsx`** (nuevo componente, `components/RaffleParticipantsTable/`): centraliza las columnas por tipo de sorteo (`AZAR`: barco/ID de cuenta; `TICKETS`: + tickets + barra de progreso hacia el próximo ticket; `RANKING`: + valor) y la selección de `DataTable` según `data.tipo` — antes vivían solo en `RaffleDetailPage.tsx`.
- **`RaffleDetailPage.tsx`:** reemplazadas sus columnas/lógica locales por el componente compartido, sin cambio de comportamiento visible. Se eliminaron `.progresoList`/`.progresoBar`/`.progresoFill`/`.progresoLabel` de `RaffleDetailPage.module.scss` (movidas a `RaffleParticipantsTable.module.scss`).
- **`RaffleTopRanking.tsx`** (Inicio): reemplazado el `<ol>`/`<li>` simple por el mismo componente compartido, recortando los participantes a los primeros 10 antes de pasarlos — es literalmente "la misma tabla" (con buscador/exportación/paginación incluidos), no una versión reducida. Se eliminaron `.list`/`.item`/`.barco`/`.valor` de `RaffleTopRanking.module.scss`, sin uso tras el cambio.
- **Detalle de lint:** exportar las constantes de columnas (`AZAR_COLUMNS`/`TICKETS_COLUMNS`/`RANKING_COLUMNS`) junto con el componente en el mismo archivo disparó `react-refresh/only-export-components` — como nada fuera del archivo las necesita, se sacó el `export` de las tres en vez de moverlas a un archivo aparte.
- **Tests nuevos:** `RaffleParticipantsTable.test.tsx`, 4 casos (columnas de `TICKETS` con progreso; `RANKING` con valor; `AZAR` solo barco/ID; mensaje vacío). 1 assertion ajustada en `RaffleTopRanking.test.tsx` (el texto "12 ticket(s)" del `<ol>` anterior pasa a ser el valor crudo "12" de la columna "Tickets" de la tabla).
- **Verificado:** sin navegador headless disponible — suite de componente (10 casos entre los tres archivos afectados, sin regresiones en `RaffleDetailPage.test.tsx`) + `tsc -b --force`/`eslint`/`npm run build` limpios. **Docker Desktop se detuvo a mitad de turno** (mismo problema recurrente de esta sesión) — la usuaria lo reinició manualmente; el reintento de `docker build --no-cache -f Dockerfile .` fue exitoso. Los servidores de desarrollo (backend/frontend) también se habían caído junto con Docker Desktop — se reiniciaron ambos y se confirmó que responden (`GET /api/auth/me`, `GET /api/dashboard/resumen`, `http://localhost:5173/`) antes de dar la tarea por cerrada.
- Suite frontend 223/223 (219 + 4 nuevos). Suite backend sin cambios (369/369).
- **Etapa 53 completa** (`[53.1]`, única sub-tarea) — **cierra las veintitrés etapas del plan actual (32-53), sin sub-tareas `[ ] Pendiente` restantes** (confirmado con `grep -c`).
- Archivos nuevos: `frontend/src/components/RaffleParticipantsTable/{RaffleParticipantsTable.tsx,RaffleParticipantsTable.module.scss,RaffleParticipantsTable.test.tsx}`. Archivos tocados: `frontend/src/pages/RaffleDetailPage/{RaffleDetailPage.tsx,RaffleDetailPage.module.scss}`, `frontend/src/components/RaffleTopRanking/{RaffleTopRanking.tsx,RaffleTopRanking.module.scss,RaffleTopRanking.test.tsx}`.
- **Sin commitear todavía** — ver nota de "Commit/push" al final.

### Tarea cerrada anterior: `[52.2]` Frontend — renombrar "Dashboard" a "Panel" en el menú y el título de la pantalla (cierra Etapa 52)

- **`Sidebar.tsx`:** el label `'Dashboard'` → `'Panel'` en las dos entradas (`ADMIN_ITEMS` y `JUGADOR_ITEMS`), ambas siguen apuntando a la misma ruta `/dashboard`.
- **`DashboardPage.tsx`:** `<h1>Dashboard</h1>` → `<h1>Panel</h1>`. Cambio de texto puro — la ruta, el nombre del componente/archivo y los identificadores internos (`['dashboard-resumen']`, `GET /dashboard/resumen`, módulo `dashboard` del backend) no se tocaron, tal como preveía el diseño de la etapa.
- **Sin cambios de backend** — es un cambio puramente de texto visible en el frontend.
- **Tests nuevos:** 1 caso en `Sidebar.test.tsx` ("muestra el ítem 'Panel' apuntando a /dashboard, no 'Dashboard'", confirma el link con su `href` y que ya no existe un link llamado "Dashboard"). 1 caso en `DashboardPage.test.tsx` ("muestra el título 'Panel' en vez de 'Dashboard'", `getByRole('heading', { name: 'Panel' })`).
- **Verificado:** sin navegador headless disponible — suite de componente (2 casos nuevos) + `tsc -b --force`/`eslint`/`npm run build` limpios + frontend ya corría en vivo, confirmado sirviendo el módulo actualizado sin errores.
- `docker build --no-cache -f Dockerfile .` (frontend, sin cambios de backend) exitoso. Suite frontend 219/219 (217 + 2 nuevos). Suite backend sin cambios (369/369).
- **Etapa 52 completa** (`[52.1]`+`[52.2]`) — **cierra las veintidós etapas del plan actual (32-52), sin sub-tareas `[ ] Pendiente` restantes** (confirmado con `grep -c`).
- Archivos tocados: `frontend/src/components/Sidebar/{Sidebar.tsx,Sidebar.test.tsx}`, `frontend/src/pages/DashboardPage/{DashboardPage.tsx,DashboardPage.test.tsx}`.
- **Sin commitear todavía** — ver nota de "Commit/push" al final.

### Tarea cerrada anterior: `[52.1]` Frontend — ranking de aportantes separado por moneda (dos tablas en vez de una combinada)

- **`DashboardPage.tsx`:** se quitó el aplanado `RankingRow`/`rankingRows` (ORO+PERLAS combinados con columna "Moneda") y se reemplazó por dos `<DataTable>` independientes — una para `resumenQuery.data.rankingBarcos.ORO`, otra para `.PERLAS` — cada una con título propio ("Ranking de aportantes (ORO)"/"(PERLAS)") y solo columnas de barco/ID de cuenta/monto donado (sin columna "Moneda", ya no hace falta al estar separada por tabla). Mensaje "Sin aportantes en este rango." para la tabla vacía en vez de ocultar la sección.
- **Sin cambios de backend:** `dashboard.service.ts#rankingBarcos` ya devolvía `Record<Moneda, RankingBarco[]>` separado por moneda desde `[47.1]` — el cambio fue puramente de presentación en el frontend, confirmado en vivo contra el endpoint real (`GET /api/dashboard/resumen`) antes de tocar nada.
- **Gate `isAdmin` sin cambios** — la sección sigue siendo solo-admin, ahora envuelve las dos tablas nuevas.
- **Tests:** 1 caso reescrito en `DashboardPage.test.tsx` ("un admin ve dos rankings de aportantes separados por moneda", reemplaza al anterior que esperaba una sola tabla combinada) confirmando ambos títulos, el barco en la tabla ORO y el mensaje vacío en PERLAS. 1 test existente ajustado (la comprobación de "un jugador no ve el ranking" ahora usa un matcher regex `/Ranking de aportantes/` ya que el texto exacto cambió a incluir la moneda).
- **Verificado en vivo contra Postgres real:** `GET /api/dashboard/resumen` con datos reales confirmó `rankingBarcos.ORO`/`.PERLAS` ya separados, sin necesidad de tocar el backend.
- `docker build --no-cache -f Dockerfile .` exitoso (con cambios reales de frontend, sin cambios de backend). Suite frontend 217/217 (sin cambio neto, 1 test reescrito). Suite backend sin cambios (369/369).
- **Etapa 52 sigue abierta** — falta `[52.2]` (renombrar "Dashboard" a "Panel", ver arriba).
- Archivos tocados: `frontend/src/pages/DashboardPage/{DashboardPage.tsx,DashboardPage.test.tsx}`.
- **Sin commitear todavía** — ver nota de "Commit/push" al final.

### Tarea cerrada anterior: `[51.2]` Frontend — modal de celebración del ganador con cañones disparando hacia su nombre (cierra Etapa 51)

- **`WinnerCelebrationModal.tsx`** (nuevo componente, `components/WinnerCelebrationModal/`): modal con `@radix-ui/react-dialog` (mismo patrón ya usado en `OnboardingModal.tsx`/`EditDonationForm.tsx`), reemplaza el `<div className={styles.celebration}>` de texto plano que había antes en `RaffleDrawPage.tsx`. Dentro: título "🎉 ¡Tenemos ganador! 🎉", una "arena" con 4 cañones dibujados por CSS (rectángulos rotados en las 4 esquinas, apuntando hacia el centro) cada uno disparando una "bala" (`@keyframes`, sin librerías de animación nuevas) hacia el nombre del barco ganador centrado; debajo, la descripción "barco (idCuenta) ganó premio"; botón "Cerrar" que cierra el modal (`onClose`).
- **`RaffleDrawPage.tsx`:** el estado `celebracion` ya solo se fija al terminar la secuencia completa de `[51.1]` (nunca durante los descartes automáticos "al agua") — no hizo falta ningún cambio de lógica para cumplir "no se abre mientras la secuencia sigue en giros descartados", solo reemplazar el render del bloque de celebración por `<WinnerCelebrationModal>`. Se eliminaron las clases `.celebration`/`.celebrationTitle`/`@keyframes celebrate`, sin uso tras el cambio.
- **Detalle de test:** el nombre del barco ganador ahora aparece dos veces en el DOM (una vez grande dentro de la "arena", otra vez dentro de la descripción "barco (idCuenta) ganó premio") — los tests existentes que usaban `screen.getByText('chilenita'/'chilenitaa')` (match único) se ajustaron a `screen.getAllByText(...)[0]`.
- **Tests nuevos:** `WinnerCelebrationModal.test.tsx`, 4 casos (muestra ganador/premio/idCuenta; muestra los 4 cañones + la bala de cada uno dentro de la arena; no se muestra con `open={false}`; llama a `onClose` al hacer click en "Cerrar"). 1 caso nuevo en `RaffleDrawPage.test.tsx` (assertion agregada a la secuencia de `[51.1]`: el modal no aparece todavía justo después del primer descarte "al agua", antes de que se complete la secuencia).
- **Verificado:** sin navegador headless disponible — suite de componente (8 casos entre ambos archivos, incluida la verificación explícita de "no se abre durante los descartes") + `tsc -b --force`/`eslint`/`npm run build` limpios + frontend/backend ya corrían en vivo, confirmados sirviendo sin errores. La mecánica de la secuencia "al agua" en sí ya se había verificado end-to-end contra Postgres real en `[51.1]`; esta sub-tarea es solo la presentación del ganador final, no re-verificada contra la base.
- **`docker build --no-cache -f Dockerfile .`:** un primer intento falló por un error de red transitorio (`ECONNRESET` bajando los engines de Prisma en `npm ci`, no relacionado al código) — el reintento fue exitoso. Suite frontend 217/217 (213 + 4 nuevos). Suite backend sin cambios (369/369, sin tocar).
- **Etapa 51 completa** (`[51.1]`+`[51.2]`).
- Archivos nuevos: `frontend/src/components/WinnerCelebrationModal/{WinnerCelebrationModal.tsx,WinnerCelebrationModal.module.scss,WinnerCelebrationModal.test.tsx}`. Archivos tocados: `frontend/src/pages/RaffleDrawPage/{RaffleDrawPage.tsx,RaffleDrawPage.module.scss,RaffleDrawPage.test.tsx}`.
- **Sin commitear todavía** — ver nota de "Commit/push" al final.

### Tarea cerrada anterior: `[51.1]` Backend + Frontend — cantidad configurable de resultados "al agua" antes del ganador real de un premio

- **`schema.prisma`:** `SorteoPremio.cantidadAlAgua Int @default(0)`. Migración a mano `20260729130000_add_sorteo_premio_cantidad_al_agua`, aditiva. Aplicada contra Postgres real con `ALTER TABLE` + `prisma migrate resolve --applied` (mismo patrón que las migraciones manuales previas de la sesión).
- **`raffles.service.ts`:** `CreateSorteoPremioInput` ganó `cantidadAlAgua?: number`; `crearConfigRelacionada` lo persiste (default `0` si no se envía); `validate()` rechaza valores negativos o no enteros. Sin DTOs de `class-validator` en este módulo — el controller pasa el body crudo, no hubo que tocar `raffles.controller.ts`.
- **`RafflesPage.tsx`:** nuevo campo numérico "Cantidad a tirar al agua" (0-5) por premio en el formulario de creación/edición (`premioSchema` con `.int().min(0).max(5)`), default `0` en `DEFAULT_VALUES`/al agregar un premio nuevo; `sorteoToFormValues`/`buildPayload` lo mapean.
- **`RaffleDrawPage.tsx` (`girarRuleta`):** reescrita para leer `premio.cantidadAlAgua` y, si es mayor a 0, repetir automáticamente `sortear → animar (esperar la duración configurada) → tirarAlAgua` esa cantidad de veces (mostrando un cartel "¡Al agua! (n/N)" mientras dura la secuencia) antes del giro final, que sí queda persistido como ganador real y dispara la celebración existente. Con `cantidadAlAgua = 0` el comportamiento es idéntico al que había antes de esta sub-tarea (una sola llamada a `sortearPremio`, ninguna a `tirarAlAguaPremio`).
- **Detalle de barrido de tipos:** `SorteoPremio.cantidadAlAgua` es un campo requerido nuevo — rompió la compilación de 3 archivos de test que construían objetos `SorteoPremio` literales (`RaffleDetailPage.test.tsx` tenía 2 premios en el mismo array, uno se me escapó del primer barrido con `perl` y lo agregué a mano; `RaffleDrawPage.test.tsx`; `RafflesPage.test.tsx`), confirmado limpio con `tsc -b --force`.
- **Verificado en vivo contra Postgres real:** sorteo `AZAR` de prueba con un premio `cantidadAlAgua: 2` → secuencia manual de `sortear`→`tirar-al-agua`→`sortear`→`tirar-al-agua`→`sortear` contra los endpoints reales confirmó en la base 2 `SorteoGanador` en `ANULADO` y 1 en `VALIDO`, exactamente lo esperado. Datos de prueba borrados; migración marcada como aplicada con `prisma migrate resolve --applied`.
- **Tests:** 5 casos nuevos en `raffles.service.spec.ts` (persistencia default/explícita, rechazo de negativo/no-entero); 1 caso nuevo en `RaffleDrawPage.test.tsx` (secuencia completa de 2 descartes + ganador real, con recuentos de llamadas a `sortearPremio`/`tirarAlAguaPremio`); 1 assertion agregada al test existente de giro simple (`cantidadAlAgua` default no dispara `tirarAlAguaPremio`); 1 caso actualizado en `RafflesPage.test.tsx` para incluir `cantidadAlAgua: 0` en el payload esperado.
- `docker build --no-cache -f Dockerfile .` exitoso (con cambios reales de backend y frontend). Suite backend 369/369 (365 + 4 nuevos test files, 5 casos nuevos netos). Suite frontend 213/213 (212 + 1 neto nuevo). `tsc -b --force`/`npm run build` limpios en ambos; `eslint` limpio salvo el mismo conjunto de errores pre-existentes ya documentados (6 `no-unsafe-assignment` en `raffles.service.spec.ts`, archivos generados de Prisma gitignored).
- **Etapa 51 sigue abierta** — falta `[51.2]` (modal de celebración con cañones, ver arriba).
- Archivos nuevos: `backend/prisma/migrations/20260729130000_add_sorteo_premio_cantidad_al_agua/migration.sql`. Archivos tocados: `backend/prisma/schema.prisma`, `backend/src/raffles/{raffles.service.ts,raffles.service.spec.ts}`, `frontend/src/types/raffle.ts`, `frontend/src/features/raffles/api.ts`, `frontend/src/pages/RafflesPage/{RafflesPage.tsx,RafflesPage.test.tsx}`, `frontend/src/pages/RaffleDrawPage/{RaffleDrawPage.tsx,RaffleDrawPage.module.scss,RaffleDrawPage.test.tsx}`, `frontend/src/pages/RaffleDetailPage/RaffleDetailPage.test.tsx`.
- **Sin commitear todavía** — ver nota de "Commit/push" al final.

### Tarea cerrada anterior: `[50.8]` Backend — el listado de participantes debe incluir todos los barcos con cuenta activa (cierra Etapa 50 y todo el plan actual)

- **`participantesTickets` (`raffles.service.ts`):** se quitó el filtro que excluía barcos con 0 tickets — ahora todos los barcos de `findBarcosAprobados()` aparecen, con `tickets: 0` y progreso completo pendiente para los sin actividad.
- **`participantesRanking`:** reescrito para partir de `findBarcosAprobados()` en vez de solo los resultados del `groupBy` — un barco sin ninguna donación ahora aparece con `valor: 0` en vez de quedar fuera.
- **`participantesAzar` no requirió cambios** — ya incluía todos los barcos activos.
- **"Cuenta activa"** es el mismo criterio ya usado en `findBarcosAprobados()`: `user.estado === 'APROBADO'`.
- **Tests:** 3 casos nuevos en `raffles.service.spec.ts`; 1 test existente actualizado (esperaba solo 1 barco, ahora el mock tenía un segundo barco que antes quedaba fuera del resultado).
- **Verificado en vivo contra Postgres real:** sorteo `TICKETS` de prueba con una regla en un rango de fechas futuro sin ninguna donación → los 3 barcos con cuenta activa existentes en la base aparecieron, cada uno con `tickets: 0`. Datos de prueba borrados.
- `docker build --no-cache -f Dockerfile .` exitoso (con cambios reales de backend). Suite backend 365/365 (362 + 3 nuevos). `tsc`/`npm run build` limpios; `eslint` limpio salvo los mismos 6 `no-unsafe-assignment` pre-existentes (no una regresión). Suite frontend sin cambios.
- **Etapa 50 completa** (`[50.1]`-`[50.8]`) — **cierra las veinte etapas del plan actual, sin sub-tareas `[ ] Pendiente` restantes**.
- Archivo tocado: `backend/src/raffles/{raffles.service.ts,raffles.service.spec.ts}`.
- **Sin commitear todavía** — ver nota de "Commit/push" al final.

### Tarea cerrada anterior: `[50.7]` Frontend — top 10 del sorteo vigente visible en Inicio

- **`RaffleTopRanking.tsx`** (nuevo): reutiliza `getRelevantSorteo` para elegir el mismo sorteo "vigente" que ya destaca `RaffleCountdown`. Si es `TICKETS`/`RANKING`, dispara `fetchSorteoParticipantes(id)` y muestra los primeros 10 recortados en el frontend (el backend ya los devuelve ordenados). Si es `AZAR`, sin sorteo vigente, o sin participantes, no renderiza nada.
- **`HomePage.tsx`:** `<RaffleTopRanking>` agregado junto al `<RaffleCountdown>` existente.
- **Detalle de lint:** llamar `Date.now()` directamente en el cuerpo del componente disparó `react-hooks/purity` ("Cannot call impure function during render") — corregido con `useState(() => Date.now())`, mismo patrón que `RaffleCountdown.tsx` (sin el `setInterval`, ya que el top 10 no necesita refrescarse en tiempo real).
- **Tests:** 5 casos nuevos en `RaffleTopRanking.test.tsx`.
- **Verificado:** sin navegador headless disponible — suite de componente + `tsc -b --force`/`eslint`/`npm run build` limpios + frontend ya corría en vivo, confirmado sirviendo ambos módulos sin errores. Los endpoints reutilizados ya se habían verificado end-to-end contra Postgres real en `[50.1]`/`[50.2]`.
- `docker build --no-cache -f Dockerfile .` (frontend, sin cambios de backend) exitoso. Suite frontend 212/212 (207 + 5 nuevos). Suite backend sin cambios.
- **Etapa 50 sigue abierta** — falta `[50.8]` (última sub-tarea, ver arriba).
- Archivos nuevos: `frontend/src/components/RaffleTopRanking/{RaffleTopRanking.tsx,RaffleTopRanking.module.scss,RaffleTopRanking.test.tsx}`. Archivos tocados: `frontend/src/pages/HomePage/{HomePage.tsx,HomePage.test.tsx}`.
- **Sin commitear todavía** — ver nota de "Commit/push" al final.

### Tarea cerrada anterior: `[50.6]` Frontend — pantalla de "Sorteos" visible para jugadores

- **Se reutilizó `RafflesPage.tsx`/la ruta `/sorteos`** (mismo criterio que `PlayersPage.tsx`) — un jugador no-admin ahora ve `<PlayerRafflesList />` en vez del mensaje bloqueante anterior.
- **`PlayerRafflesList.tsx`** (nuevo), **`Sidebar.tsx`** (nueva entrada "Sorteos" en `JUGADOR_ITEMS`).
- **Bug real encontrado y corregido:** flash momentáneo de `PlayerRafflesList` para cualquier usuario (incluidos admins) antes de resolverse el rol real — corregido con `if (currentUserQuery.isPending) return null;`.
- Suite frontend 207/207 (203 + 4 nuevos). `docker build --no-cache` exitoso.
- **Etapa 50 sigue abierta.**
- Archivos nuevos: `frontend/src/pages/RafflesPage/{PlayerRafflesList.tsx,PlayerRafflesList.test.tsx}`. Archivos tocados: `frontend/src/pages/RafflesPage/{RafflesPage.tsx,RafflesPage.test.tsx}`, `frontend/src/components/Sidebar/Sidebar.tsx`.

### Tarea cerrada anterior: `[50.5]` Frontend — barra de progreso hacia el próximo ticket

- **`types/raffle.ts`:** nueva `ProgresoProximoTicket { moneda, actual, total }`; `ParticipanteTickets` ganó `progresoProximoTicket: ProgresoProximoTicket[]`.
- **`RaffleDetailPage.tsx`:** el texto "Te faltan X para tu próximo ticket" se reemplazó por una barra de progreso (`width: actual/total*100%` + texto "{actual} / {total} {moneda}" superpuesto). Una barra por cada regla aplicable.
- **Tests:** 3 casos reescritos en `RaffleDetailPage.test.tsx`.
- `docker build --no-cache -f Dockerfile .` (frontend, sin cambios de backend) exitoso. Suite frontend 203/203 (sin cambio neto). Suite backend sin cambios.
- **Etapa 50 sigue abierta.**
- Archivos tocados: `frontend/src/types/raffle.ts`, `frontend/src/pages/RaffleDetailPage/{RaffleDetailPage.tsx,RaffleDetailPage.module.scss,RaffleDetailPage.test.tsx}`.

### Tarea cerrada anterior: `[50.4]` Frontend — tabla ordenada de participantes en el detalle del sorteo

- **`RaffleDetailPage.tsx`:** el `<ol>` de participantes se reemplazó por `DataTable`, con tres juegos de columnas según `tipo` (`AZAR`/`TICKETS`/`RANKING`) — `AZAR` también usa `DataTable` (solo barco/ID de cuenta) para consistencia visual, en vez de mantener el listado simple. El orden descendente ya viene del backend, no se reordena nada en el frontend.
- **El texto "Te faltan X para tu próximo ticket" se mantuvo sin cambios de contenido** (solo se movió dentro de una celda) — la barra de progreso visual es `[50.5]`.
- **`.participantesList`** eliminada de `RaffleDetailPage.module.scss`, sin uso tras el cambio.
- **Tests:** reescritos los que dependían del texto concatenado del `<li>` para verificar celdas de tabla por separado; 1 caso nuevo para `AZAR` con datos.
- **Verificado:** sin navegador headless disponible — suite de componente (10 casos) + `tsc -b --force`/`eslint`/`npm run build` limpios + frontend ya corría en vivo, confirmado sirviendo el módulo actualizado sin errores.
- `docker build --no-cache -f Dockerfile .` (frontend, sin cambios de backend) exitoso. Suite frontend 203/203 (202 + 1 neto nuevo). Suite backend sin cambios.
- **Etapa 50 sigue abierta** — faltan `[50.5]` a `[50.8]` (ver arriba).
- Archivos tocados: `frontend/src/pages/RaffleDetailPage/{RaffleDetailPage.tsx,RaffleDetailPage.module.scss,RaffleDetailPage.test.tsx}`.
- **Sin commitear todavía** — ver nota de "Commit/push" al final.

### Tarea cerrada anterior: `[50.3]` Frontend — admin puede alternar la visibilidad de un sorteo publicado

- **`types/raffle.ts`:** `Sorteo` ganó `visibleParaJugadores: boolean`.
- **`features/raffles/api.ts`:** nueva `actualizarVisibilidadSorteo(id, visible)` → `PATCH /sorteos/${id}/visibilidad`.
- **`RafflesPage.tsx`:** nueva columna "Visible para jugadores" (checkbox), oculta para `BORRADOR`, visible para `PUBLICADO`/`EN_CURSO`/`FINALIZADO`.
- **Campo `required` nuevo en `Sorteo` rompió la compilación de 4 archivos de test adicionales** (`RaffleCountdown.utils.test.ts`, `RaffleDetailPage.test.tsx`, `RaffleDrawPage.test.tsx`, `HomePage.test.tsx`) — corregidos agregando `visibleParaJugadores: true`, mismo patrón de barrido ya usado varias veces en esta sesión.
- **Tests:** 2 casos nuevos en `RafflesPage.test.tsx`.
- **Verificado:** sin navegador headless disponible — suite de componente + `tsc -b --force`/`eslint`/`npm run build` limpios + frontend ya corría en vivo, confirmado sirviendo el módulo actualizado sin errores. La parte de "un jugador deja de verlo" queda pendiente de confirmar visualmente hasta `[50.6]` (pantalla de jugador) — el endpoint ya se verificó end-to-end contra Postgres real en `[50.1]`.
- `docker build --no-cache -f Dockerfile .` (frontend, sin cambios de backend) exitoso. Suite frontend 202/202 (200 + 2 nuevos). Suite backend sin cambios.
- **Etapa 50 sigue abierta** — faltan `[50.4]` a `[50.8]` (ver arriba).
- Archivos tocados: `frontend/src/types/raffle.ts`, `frontend/src/features/raffles/api.ts`, `frontend/src/pages/RafflesPage/{RafflesPage.tsx,RafflesPage.test.tsx}`, `frontend/src/components/RaffleCountdown/RaffleCountdown.utils.test.ts`, `frontend/src/pages/RaffleDetailPage/RaffleDetailPage.test.tsx`, `frontend/src/pages/RaffleDrawPage/RaffleDrawPage.test.tsx`, `frontend/src/pages/HomePage/HomePage.test.tsx`.
- **Sin commitear todavía** — ver nota de "Commit/push" al final.

### Tarea cerrada anterior: `[50.2]` Backend — progreso completo hacia el próximo ticket (acumulado actual + total)

- **`RafflesService#participantesTickets`:** el "resto" ya calculado (`totalDonado % montoPorTicket`) es exactamente el acumulado del ciclo actual — se agregó `progresoProximoTicket: { moneda, actual, total }[]` por regla, en paralelo a `faltanParaProximoTicket` (sin tocarlo, para no romper el frontend actual hasta que `[50.5]` migre la UI).
- **Tests:** 1 caso nuevo (reglas combinadas oro+perlas, una con acumulado y otra recién reseteada a 0); 2 tests existentes actualizados para incluir el campo nuevo.
- **Verificado en vivo contra Postgres real:** sorteo `TICKETS` de prueba, regla "150M oro = 1 ticket", donación real de 200M ORO aprobada → `progresoProximoTicket: [{moneda: 'ORO', actual: 50000000, total: 150000000}]`, coincide exacto con `200.000.000 % 150.000.000` calculado a mano. Datos de prueba borrados.
- `docker build --no-cache -f Dockerfile .` exitoso (con cambios reales de backend). Suite backend 362/362 (361 + 1 nuevo). `tsc`/`npm run build` limpios; `eslint` limpio salvo los mismos 6 `no-unsafe-assignment` pre-existentes en `raffles.service.spec.ts` (no una regresión). Suite frontend sin cambios.
- **Etapa 50 sigue abierta** — faltan `[50.3]` a `[50.8]` (ver arriba).
- Archivo tocado: `backend/src/raffles/{raffles.service.ts,raffles.service.spec.ts}`.
- **Sin commitear todavía** — ver nota de "Commit/push" al final.

### Tarea cerrada anterior: `[50.1]` Backend — campo de visibilidad para jugadores, independiente del `estado` del sorteo

- **`schema.prisma`:** `Sorteo.visibleParaJugadores Boolean @default(true)`. Migración a mano `20260729120000_add_sorteo_visible_para_jugadores`, aditiva.
- **`RafflesService.findPublicados()`:** ahora filtra también por `visibleParaJugadores: true`.
- **`RafflesService.actualizarVisibilidad(id, visible)`** (nuevo) + **`PATCH /sorteos/:id/visibilidad`** (nuevo endpoint, admin-only): **se usó un endpoint dedicado en vez de extender `PATCH /sorteos/:id`**, porque ese último solo permite editar un sorteo en `BORRADOR` y la visibilidad necesita cambiar también en `PUBLICADO`/`EN_CURSO`/`FINALIZADO`.
- **Tests:** 3 casos nuevos en `raffles.service.spec.ts` para `actualizarVisibilidad`; test existente de `findPublicados` actualizado.
- **Verificado en vivo contra Postgres real:** sorteo de prueba publicado → visible en `/publicados`; ocultado vía el endpoint nuevo → desapareció de `/publicados` pero siguió en `GET /sorteos` (admin) con el mismo `estado`, sin disparar notificaciones nuevas. ID inexistente → `404`. Datos de prueba borrados.
- `docker build --no-cache -f Dockerfile .` exitoso (con cambios reales de backend). Suite backend 361/361 (358 + 3 nuevos). `tsc`/`npm run build` limpios; `eslint` limpio salvo los mismos 6 `no-unsafe-assignment` pre-existentes en `raffles.service.spec.ts` (no una regresión). Suite frontend sin cambios.
- **Etapa 50 sigue abierta** — faltan `[50.2]` a `[50.8]` (ver arriba).
- Archivos nuevos: `backend/prisma/migrations/20260729120000_add_sorteo_visible_para_jugadores/migration.sql`. Archivos tocados: `backend/prisma/schema.prisma`, `backend/src/raffles/{raffles.service.ts,raffles.controller.ts,raffles.service.spec.ts}`.

### Tarea cerrada anterior: `[49.1]` Frontend — pantalla/ventana de "acceso pendiente de aprobación" (cierra Etapa 49 y todo el plan que existía hasta ese momento)

- **Alcance:** solo `estado: 'PENDIENTE'` — `RECHAZADO`/`DESACTIVADO` quedan fuera, sin asumir el mismo mensaje.
- **`RoleRedirect.tsx`:** ahora verifica `data.estado === 'PENDIENTE'` antes de navegar a `/inicio`, y en ese caso renderiza `<PendingApprovalNotice />`.
- **`PendingApprovalNotice.tsx`** (nuevo): pantalla dedicada de layout simple, no un modal Radix — `ConfirmDialog`/`AlertDialog` exigen un `trigger` y no encajan con un caso "siempre visible, sin disparador". Mismo estilo visual que `LoginPage.tsx` (reutiliza el fondo `fondo_inicio_701.webp`, ambas son pantallas "fuera" del layout autenticado). Mensaje fijo + botón "Cerrar sesión" (`clearToken()` + navega a `/`).
- **Tests:** 3 casos en `RoleRedirect.test.tsx`, 2 en `PendingApprovalNotice.test.tsx`.
- **Verificado en vivo contra Postgres real:** usuario de prueba insertado con `estado: 'PENDIENTE'`, `GET /api/auth/me` con su JWT devolvió exactamente ese campo. Dato borrado al finalizar. Sin navegador headless disponible — cubierto con la suite de componente + confirmación de que ambos módulos sirven sin error desde Vite.
- **`docker build --no-cache -f Dockerfile .`:** un primer intento falló por un error de red transitorio (`ECONNRESET` bajando los engines de Prisma en `npm ci`, no relacionado al código) — el reintento fue exitoso. Suite frontend 200/200 (195 + 5 nuevos). Suite backend sin cambios.
- **Etapa 49 completa** (`[49.1]`, única sub-tarea) — **cierra las diecinueve etapas del plan actual, sin sub-tareas `[ ] Pendiente` restantes**.
- Archivos nuevos: `frontend/src/components/PendingApprovalNotice/{PendingApprovalNotice.tsx,PendingApprovalNotice.module.scss,PendingApprovalNotice.test.tsx}`, `frontend/src/components/RoleRedirect/RoleRedirect.test.tsx`. Archivo tocado: `frontend/src/components/RoleRedirect/RoleRedirect.tsx`.
- **Sin commitear todavía** — ver nota de "Commit/push" al final.

### Tarea cerrada anterior: `[48.2]` Frontend — campos para configurar los dos webhooks en "Configuración del clan" (cierra Etapa 48)

- **`features/clanSettings/api.ts`:** `ClanSettings`/`UpdateClanSettingsInput` ganaron `discordWebhookUrl`/`discordWebhookAccionesUrl`.
- **`HomePage.tsx`** (confirmada como la pantalla de `ClanSettings`): nueva sección "Notificaciones de Discord (webhooks)", admin/super admin only, separada de "Redes sociales del clan" (los webhooks no son links públicos). Dos campos con guardado al perder el foco y texto de ayuda distinguiendo "avisos generales" de "requiere tu acción".
- **Detalle de test:** esta versión de TanStack Query pasa un segundo argumento de contexto a `mutationFn` (`{client, meta, mutationKey}`) — `toHaveBeenLastCalledWith({...})` con un solo objeto esperado fallaba por comparar contra los dos argumentos reales. Se resolvió con `mock.calls.at(-1)?.[0]`, mismo patrón que un test preexistente de la misma pantalla.
- **Tests:** 3 casos nuevos en `HomePage.test.tsx`.
- **Verificado:** sin navegador headless disponible — suite de componente + `tsc -b --force`/`eslint`/`npm run build` limpios + confirmado en vivo contra Postgres real que `GET /api/clan-settings` expone los dos campos nuevos.
- **Docker Desktop se detuvo a mitad de turno** (el daemon dejó de responder) — la usuaria lo reinició manualmente y se pudo retomar el gate de `docker build --no-cache -f Dockerfile .`, que resultó exitoso. Suite frontend 195/195 (192 + 3 nuevos). Suite backend sin cambios.
- **Etapa 48 completa** (`[48.1]`+`[48.2]`).
- Archivos tocados: `frontend/src/features/clanSettings/api.ts`, `frontend/src/pages/HomePage/{HomePage.tsx,HomePage.module.scss,HomePage.test.tsx}`.
- **Sin commitear todavía** — ver nota de "Commit/push" al final.

### Tarea cerrada anterior: `[48.1]` Backend — servicio de envío a Discord + configuración de los dos webhooks

- **`schema.prisma`:** `ClanSettings` ganó `discordWebhookUrl`/`discordWebhookAccionesUrl` (`String?`). Migración a mano `20260729010000_add_clan_settings_discord_webhooks`, aditiva.
- **`ClanSettingsService`/`ClanSettingsModule`:** extendidos con los dos campos; el módulo ahora exporta el servicio para que otros módulos lo reutilicen.
- **Nuevo módulo `discord`** (`DiscordNotifierService`): `enviarGeneral(mensaje)`/`enviarAccionAdmin(mensaje)`, `POST` vía `fetch` nativo al webhook correspondiente (si está configurado), try/catch que solo loguea — best-effort, no bloqueante.
- **Puntos de invocación** (el plan mencionaba `users.service.ts` para el alta de un usuario nuevo, pero esa lógica vive en `auth.service.ts#validateGoogleUser` — corregido al revisar el código real): acciones desde `auth.service.ts` (solicitud de ingreso) y `donations.service.ts#createRequest`/`#attachEvidence` (donación pendiente de revisión); general desde `donation-rules.service.ts` (obligatoria generada), `fines.service.ts` (multa generada), `raffles.service.ts#publicar` (sorteo publicado — "sorteo finalizado" quedó fuera de esta sub-tarea, no confirmado con la usuaria).
- **Tests:** 15 casos nuevos entre `discord-notifier.service.spec.ts` (7) y ajustes en `clan-settings`/`auth`/`donations`/`donation-rules`/`fines`/`raffles.service.spec.ts`.
- **Verificado en vivo contra Postgres real y un servidor HTTP local simulando Discord** (sin webhook real disponible en este entorno): ambos webhooks configurados vía `PATCH /api/clan-settings` apuntando a un mock local; `POST /api/donations/request` disparó el mensaje esperado en el canal de acciones; `POST /api/donation-rules` disparó el mensaje esperado en el canal general. Datos y config de prueba revertidos.
- `docker build --no-cache -f Dockerfile .` exitoso (con cambios reales de backend). Suite backend 358/358 (343 + 15 nuevos). `tsc`/`npm run build` limpios; `eslint` limpio salvo 10 `no-unsafe-assignment` pre-existentes (confirmados vía `git diff`, no regresión). Suite frontend sin cambios.
- **Etapa 48 sigue abierta** — falta `[48.2]` (frontend, ver arriba).
- Archivos nuevos: `backend/src/discord/{discord-notifier.service.ts,discord-notifier.module.ts,discord-notifier.service.spec.ts}`, `backend/prisma/migrations/20260729010000_add_clan_settings_discord_webhooks/migration.sql`. Archivos tocados: `backend/prisma/schema.prisma`, `backend/src/app.module.ts`, `backend/src/clan-settings/*`, `backend/src/auth/*`, `backend/src/donations/*`, `backend/src/donation-rules/*`, `backend/src/fines/*`, `backend/src/raffles/*`.
- **Sin commitear todavía** — ver nota de "Commit/push" al final.

### Tarea cerrada anterior: `[47.2]` Frontend — pantalla/sección de Dashboard (cierra Etapa 47)

- **Pantalla nueva `/dashboard`** (no se amplió "Inicio", ya ocupada con anuncios/eventos/sorteos) — agregada a `App.tsx` y al `Sidebar.tsx` (visible para admin y jugador).
- **`types/dashboard.ts`/`features/dashboard/api.ts`:** reflejan el contrato de `GET /dashboard/resumen` de `[47.1]`; `fetchDashboardResumen({desde, hasta})` con `URLSearchParams`.
- **`DashboardPage.tsx`:** filtro de fechas (dos `input type="date"`), tarjetas de total por moneda, tabla de "Actividad reciente" (visible para todos), tabla de "Ranking de aportantes" (**solo admin/super admin** — combina ORO+PERLAS en una tabla con columna "Moneda"). El filtro por rol es de presentación en el frontend, no en el backend (el endpoint ya devuelve todo el payload igual para cualquier usuario aprobado).
- **Tests:** 5 casos nuevos en `DashboardPage.test.tsx`.
- **Verificado:** sin navegador headless disponible — suite de componente + `tsc -b --force`/`eslint`/`npm run build` limpios + frontend/backend ya corrían en vivo desde el turno anterior, confirmados sirviendo sin errores.
- `docker build --no-cache -f Dockerfile .` (frontend, sin cambios de backend) exitoso. Suite frontend 192/192 (187 + 5 nuevos). Suite backend sin cambios.
- **Etapa 47 completa** (`[47.1]`+`[47.2]`).
- Archivos nuevos: `frontend/src/types/dashboard.ts`, `frontend/src/features/dashboard/api.ts`, `frontend/src/pages/DashboardPage/{DashboardPage.tsx,DashboardPage.module.scss,DashboardPage.test.tsx}`. Archivos tocados: `frontend/src/App.tsx`, `frontend/src/components/Sidebar/Sidebar.tsx`.
- **Sin commitear todavía** — ver nota de "Commit/push" al final.

### Tarea cerrada anterior: `[47.1]` Backend — endpoint de resumen/estadísticas del clan

- **Nuevo módulo `dashboard`** (`dashboard.controller.ts`/`dashboard.service.ts`/`dashboard.module.ts`, registrado en `app.module.ts`) — no había módulo existente más natural.
- **`GET /dashboard/resumen?desde=&hasta=&topN=&actividadN=`** (`JwtAuthGuard`+`ApprovedGuard`, sin restricción de rol, mismo criterio que `PlayersController`).
- **`DashboardService.resumen()`:** una sola consulta `donation.groupBy({by:['shipId','moneda']})` de la que se derivan `totalesPorMoneda` (suma entre barcos) y `rankingBarcos` (top N por barco, **separado por moneda** — no se suma oro con perlas). `actividadReciente` combina últimos N `Donation`(`APROBADA`)+`Retorno` por `fecha` descendente.
- **Tests:** 9 casos nuevos en `dashboard.service.spec.ts`.
- **Verificado en vivo contra Postgres real:** totales del endpoint (`{ORO: 15000, PERLAS: 0}`) coinciden exacto con `SELECT ... SUM(monto) ... GROUP BY moneda` corrido a mano. Rango futuro sin datos → `0`/`[]`. Fecha inválida → `400`. Sin token → `401`.
- `docker build --no-cache -f Dockerfile .` exitoso (con cambios reales de backend). Suite backend 343/343 (334 + 9 nuevos). `tsc`/`eslint`/`npm run build` limpios. Suite frontend sin cambios.
- **Etapa 47 sigue abierta** — falta `[47.2]` (frontend, ver arriba).
- Archivos nuevos: `backend/src/dashboard/{dashboard.controller.ts,dashboard.service.ts,dashboard.module.ts,dashboard.service.spec.ts}`. Archivo tocado: `backend/src/app.module.ts`.
- **Sin commitear todavía** — ver nota de "Commit/push" al final.

### Tarea cerrada anterior: `[46.2]` Frontend — subir imagen de barco (self-service) y mostrarla en "Jugadores" (cierra Etapa 46)

- **`features/ships/api.ts`:** nueva `uploadShipImage(id, imagen)` → `PATCH /ships/${id}/imagen` con `FormData`, mismo patrón que `attachDonationEvidence`.
- **`types/ship.ts`/`types/player.ts`:** `MyShip`/`PlayerRow` ganaron `imagenUrl: string | null`.
- **`DeclareShipsPage.tsx`** (confirmada como la pantalla de "mis barcos", sin otra más específica): cada tarjeta de barco propio muestra su imagen (o placeholder "Sin imagen") + control de subida (`<label>`+`<input type="file">` oculto), invalida `['ships-me']`/`['players']` al subir.
- **`PlayersPage.tsx`:** nueva columna "Imagen" (miniatura 40x40 o placeholder con borde punteado).
- **Tests:** 2 casos nuevos en `DeclareShipsPage.test.tsx`, 2 en `PlayersPage.test.tsx`. Se agregó `imagenUrl: null` a los objetos `MyShip`/`PlayerRow` literales de 5 archivos de test adicionales que ya construían esos tipos.
- **Verificado:** sin navegador headless disponible — suite de componente + `tsc -b --force`/`eslint` limpios + backend/frontend ya corrían en vivo desde el turno anterior, confirmados sirviendo sin errores.
- `docker build --no-cache -f Dockerfile .` (frontend, sin cambios de backend) exitoso. Suite frontend 187/187 (183 + 4 nuevos). Suite backend sin cambios.
- **Etapa 46 completa** (`[46.1]`+`[46.2]`).
- Archivos tocados: `frontend/src/types/{ship.ts,player.ts}`, `frontend/src/features/ships/api.ts`, `frontend/src/pages/DeclareShipsPage/{DeclareShipsPage.tsx,DeclareShipsPage.module.scss,DeclareShipsPage.test.tsx}`, `frontend/src/pages/PlayersPage/{PlayersPage.tsx,PlayersPage.module.scss,PlayersPage.test.tsx}`, y `DonationRulesPage.test.tsx`/`AdminDonationForm.test.tsx`/`DonationsList.test.tsx`/`RequestDonationForm.test.tsx`/`RafflesPage.test.tsx` (solo agregar el campo nuevo al tipo).
- **Sin commitear todavía** — ver nota de "Commit/push" al final.

### Tarea cerrada anterior: `[46.1]` Backend — campo `imagenUrl` en `Ship` + endpoint self-service de subida

- **`schema.prisma`:** `Ship.imagenUrl String?` opcional. Migración a mano `20260728235840_add_ship_imagen_url`, puramente aditiva, sin backfill.
- **`ShipsService.updateMyImage(userId, shipId, imagenUrl)`:** valida que el barco exista y pertenezca al usuario (mismo criterio que `updateMine`/`removeMine`). `findPlayers()` (alimenta `GET /players`) y `findMine()` (alimenta `GET /ships/me`) ahora incluyen `imagenUrl`.
- **`ShipsController`:** nuevo `PATCH /ships/:id/imagen` (multipart, campo `imagen`), reutilizando el mismo patrón `FileInterceptor`+`memoryStorage`+`CloudinaryService.uploadImage` de `donations.controller.ts`, sin límite de tamaño/tipo adicional (tampoco existe en el endpoint de evidencias). Carpeta separada `clanes/barcos` en Cloudinary.
- **`ShipsModule`:** importa `CloudinaryModule`.
- **Tests:** 3 casos nuevos en `ships.service.spec.ts` para `updateMyImage`.
- **Verificado en vivo contra Postgres y Cloudinary reales:** subida de una imagen PNG real vía `curl -F` con el JWT del dueño → `200`, `imagenUrl` con URL real de Cloudinary; confirmado en `GET /api/players`. Un usuario distinto del dueño → `404`. Datos de prueba revertidos.
- `docker build --no-cache -f Dockerfile .` exitoso (con cambios reales de backend). Suite backend 334/334 (331 + 3 nuevos). `tsc`/`eslint`/`npm run build` limpios. Suite frontend sin cambios.
- **Etapa 46 sigue abierta** — falta `[46.2]` (frontend, ver arriba).
- Archivos tocados: `backend/prisma/schema.prisma`, `backend/prisma/migrations/20260728235840_add_ship_imagen_url/migration.sql` (nuevo), `backend/src/ships/{ships.service.ts,ships.controller.ts,ships.module.ts,ships.service.spec.ts}`.
- **Sin commitear todavía** — ver nota de "Commit/push" al final.

### Tarea cerrada anterior: `[45.2]` Frontend — acción "Editar" en el listado de donaciones (cierra Etapa 45)

- **Extensión de backend necesaria, descubierta al implementar:** `DonationRow` no exponía `shipId` — se agregó a `mapDonation()` en `donations.service.ts` (usado por `findAll`/`findPending`) y a `types/donation.ts`.
- **`features/donations/api.ts`:** `updateDonation(id, data)` → `PATCH /donations/:id`.
- **`EditDonationForm.tsx`** (nuevo): modal Radix `Dialog` con barco/monto/moneda/motivo, misma validación zod y `MontoInput`+`Controller` que `AdminDonationForm.tsx`, sin el campo `tipo`.
- **`DonationsList.tsx`:** columna "Acciones" gana `<EditDonationForm donation={donation} />`.
- `docker build --no-cache -f Dockerfile .` exitoso (frontend+backend). Suite frontend 183/183 (180 + 3 nuevos). Suite backend 331/331.
- Archivos tocados: `backend/src/donations/{donations.service.ts,donations.service.spec.ts}`, `frontend/src/types/donation.ts`, `frontend/src/features/donations/api.ts`, `frontend/src/pages/DonationsPage/{DonationsList.tsx,DonationsList.test.tsx,EditDonationForm.tsx (nuevo),DonationsPage.module.scss,PendingDonationsReview.test.tsx}`.

### Tarea cerrada anterior: `[45.1]` Backend — endpoint para editar una donación pendiente

- **`donations.service.ts#updateDonation(id, input)`:** valida existencia, `estado === 'PENDIENTE'`, reutiliza `validateMonto`. Si `shipId` cambia, valida que el barco nuevo exista.
- **`donations.controller.ts`:** nuevo `PATCH /donations/:id`, `@Roles(Role.ADMIN)` — sin colisión de ruteo con `:id/approve`/`:id/reject`/`:id/evidencia`.
- **Verificado en vivo contra Postgres real:** `PATCH /api/donations/:id` sobre `PENDIENTE` → `200`; sobre `APROBADA` → `400`.
- `docker build --no-cache -f Dockerfile .` exitoso (backend). Suite backend 331/331 (323 + 8 nuevos).
- Archivos tocados: `backend/src/donations/{donations.service.ts,donations.controller.ts,donations.service.spec.ts}`, `backend/src/auth/auth.service.spec.ts` (fix de tipo no relacionado).

### Tarea cerrada anterior: `[44.1]` Frontend — espaciado entre el botón "Crear regla" y la tabla (cierra Etapa 44)

- **`DonationRulesPage.tsx`:** el `<DataTable>` de reglas se envolvió en un `<div className={styles.rulesTable}>`.
- **`DonationRulesPage.module.scss`:** nueva clase `.rulesTable { margin-top: 2.5rem; }` — mismo valor que `DonationsPage.module.scss` (`.listSection`).
- `docker build --no-cache -f Dockerfile .` (frontend, sin cambios de backend) exitoso. Suite frontend 180/180 (sin tests nuevos). Suite backend sin cambios.
- Archivos tocados: `frontend/src/pages/DonationRulesPage/{DonationRulesPage.tsx,DonationRulesPage.module.scss}`.

### Tarea cerrada anterior: `[42.2]` Frontend — mostrar la racha actual (cierra Etapa 42)

- **`types/user.ts`:** `User` ganó `rachaActual: number`, `rachaMaxima: number`, `ultimaFechaRacha: string | null`.
- **`Sidebar.tsx`:** nuevo `<p>` "🔥 N día(s) seguido(s)" (singular/plural correcto) antes del botón "Cerrar sesión", condicionado a `user.estado === 'APROBADO' && rachaActual > 0` — reusa `useCurrentUser()` ya presente, sin query nueva.
- **Tests:** 4 casos nuevos en `Sidebar.test.tsx` (se muestra con valor correcto; singular en 1 día; no se muestra en 0; no se muestra si no está aprobado).
- **Mismo fix de tipo masivo que en `[40.2]`:** los 3 campos nuevos rompieron la compilación de los mismos ~11 archivos de test (más `OnboardingModal.test.tsx`) — corregidos con el mismo patrón `perl`.
- **Verificado:** sin navegador headless disponible — suite de componente + `tsc -b --force`/`eslint`/`npm run build` limpios + frontend/backend arrancados en vivo.
- `docker build --no-cache -f Dockerfile .` (frontend, sin cambios de backend) exitoso. Suite frontend 180/180 (176 + 4 nuevos). Suite backend sin cambios.
- **Etapa 42 completa** (`[42.1]`+`[42.2]`).
- Archivos tocados: `frontend/src/types/user.ts`, `frontend/src/components/Sidebar/{Sidebar.tsx,Sidebar.module.scss,Sidebar.test.tsx}`, y ~12 archivos de test ajustados solo para agregar los campos nuevos al tipo `User`.
- **Sin commitear todavía** — ver nota de "Commit/push" al final.

### Tarea cerrada anterior: `[42.1]` Backend — calcular y persistir la racha en cada `GET /auth/me`

- **`schema.prisma`:** `User` ganó `rachaActual Int @default(0)`, `rachaMaxima Int @default(0)`, `ultimaFechaRacha DateTime?`. Migración a mano `20260728215531_add_user_racha`, puramente aditiva.
- **`racha.utils.ts`** (nuevo, sin dependencias de Nest/React): `calcularNuevaRacha(estado, ahora)` compara el día calendario de `ultimaFechaRacha` contra "hoy"/"ayer" en una zona horaria fija UTC-3.
- **`AuthService.actualizarRacha(user)`:** no toca nada si `estado !== 'APROBADO'`, ni si `calcularNuevaRacha` devuelve `null`. **`AuthController#me`** pasó de `return req.user` a `return this.authService.actualizarRacha(req.user)`.
- **Verificado en vivo contra Postgres real:** primer ingreso → `rachaActual: 1`; mismo día repetido → sin cambios; "ayer" → incrementó; "hace 10 días" → resetió a 1 manteniendo `rachaMaxima`.
- `docker build --no-cache -f Dockerfile .` exitoso (backend). Suite backend 323/323 (315 + 8 nuevos).
- Archivos tocados: `backend/prisma/schema.prisma`, `backend/prisma/migrations/20260728215531_add_user_racha/migration.sql` (nuevo), `backend/src/auth/{racha.utils.ts (nuevo),racha.utils.spec.ts (nuevo),auth.service.ts,auth.service.spec.ts,auth.controller.ts}`.

### Tarea cerrada anterior: `[41.2]` Frontend — mostrar el progreso hacia el próximo ticket (cierra Etapa 41)

- **`types/raffle.ts`:** `ParticipanteTickets` ganó `faltanParaProximoTicket: { moneda: Moneda; monto: number }[]`.
- **`RaffleDetailPage.tsx`:** junto a "X ticket(s)" de cada barco, si el array no está vacío se agrega "(te faltan {monto} {moneda} [o {monto} {moneda} ...] para tu próximo ticket)" — una regla por elemento, unidas con " o " para barcos que combinan varias reglas. Usa `formatMonto(...)`.
- **Detalle de test:** matchear el texto completo concatenado de un `<li>` con texto + `<span>` anidado no fue confiable con `findByText` (string exacto) — se resolvió con un matcher regex apuntando solo a la frase dentro del `<span>`.
- **Tests:** 3 casos nuevos en `RaffleDetailPage.test.tsx` (una regla; dos reglas combinadas oro+perlas; sin mensaje cuando el array viene vacío).
- **Verificado:** sin navegador headless disponible — suite de componente + `tsc -b --force`/`eslint`/`npm run build` limpios + frontend/backend arrancados en vivo.
- `docker build --no-cache -f Dockerfile .` (frontend, sin cambios de backend) exitoso. Suite frontend 176/176 (173 + 3 nuevos; un worker-crash de infraestructura del entorno en un intento anterior, no relacionado al código). Suite backend sin cambios.
- **Etapa 41 completa** (`[41.1]`+`[41.2]`).
- Archivos tocados: `frontend/src/types/raffle.ts`, `frontend/src/pages/RaffleDetailPage/{RaffleDetailPage.tsx,RaffleDetailPage.module.scss,RaffleDetailPage.test.tsx}`.
- **Sin commitear todavía** — ver nota de "Commit/push" al final.

### Tarea cerrada anterior: `[41.1]` Backend — exponer el progreso hacia el próximo ticket en el endpoint de participantes

- **`raffles.service.ts` (`participantesTickets`):** guarda el total donado por barco **por regla** (`Map<shipId, Map<reglaId, totalDonado>>`), calcula `faltanParaProximoTicket: { moneda, monto }[]` por cada barco participante y regla aplicable, con `montoPorTicket - (totalDonado % montoPorTicket)`. No se persiste nada nuevo.
- **Verificado en vivo contra Postgres real:** sorteo `TICKETS` de prueba, regla "150M oro = 1 ticket", donación de 200M → devolvió `tickets: 1` y `faltanParaProximoTicket: [{ moneda: 'ORO', monto: 100000000 }]`, coincide exacto con el ejemplo del plan.
- `docker build --no-cache -f Dockerfile .` exitoso (backend). Suite backend 315/315 (312 + 3 nuevos).
- Archivos tocados: `backend/src/raffles/{raffles.service.ts,raffles.service.spec.ts}`.

### Tarea cerrada anterior: `[40.2]` Frontend — recorrido de onboarding con foco en declarar barcos (cierra Etapa 40)

- **`OnboardingModal.tsx`+`OnboardingModal.utils.ts`+`OnboardingModal.module.scss`** (nuevos): modal Radix `Dialog` no cerrable con click afuera ni Escape, recorrido de pasos (`buildOnboardingSteps(isAdmin)`, un paso extra si es admin), termina con botón "Declarar mis barcos" → navega a `/barcos`. "Omitir" disponible en todo momento.
- **Se monta una sola vez en `AppLayout.tsx`** (envuelve todas las rutas autenticadas) — `null` a menos que `user.estado === 'APROBADO' && !user.onboardingVisto`.
- **`features/users/api.ts`:** `markOnboardingVisto()` → `PATCH /users/me/onboarding`; al completar/omitir invalida `queryKey: ['me']` para que deje de mostrarse en la misma sesión.
- **`types/user.ts`:** `User` ganó `onboardingVisto: boolean` — rompió la compilación de ~11 archivos de test con objetos `User` literales; corregidos todos agregando `onboardingVisto: true`.
- **Tests:** `OnboardingModal.test.tsx`, 6 casos (se muestra/no se muestra según estado+onboardingVisto; "Siguiente" avanza; "Omitir" marca visto sin navegar; el último paso marca visto y navega a `/barcos`).
- **Verificado:** sin navegador headless disponible — suite de componente (6 casos cubren los escenarios de "Verificación" del plan) + `tsc -b --force`/`eslint`/`npm run build` limpios + frontend/backend arrancados en vivo.
- `docker build --no-cache -f Dockerfile .` (frontend, sin cambios de backend) exitoso. Suite frontend 173/173 (167 + 6 nuevos). Suite backend sin cambios.
- **Etapa 40 completa** (`[40.1]`+`[40.2]`).
- Archivos tocados: `frontend/src/components/OnboardingModal/{OnboardingModal.tsx,OnboardingModal.utils.ts,OnboardingModal.module.scss,OnboardingModal.test.tsx}` (nuevos), `frontend/src/components/AppLayout/AppLayout.tsx`, `frontend/src/features/users/api.ts`, `frontend/src/types/user.ts`, y 11 archivos de test ajustados solo para agregar el campo nuevo al tipo (`Sidebar`, `DonationRulesPage`, `EventsPage`, `HomePage`, `MyDonationsPage`, `PendingUsersPage`, `PermissionsPage`, `PlayersPage`, `RaffleDrawPage`, `RafflesPage`, `ReturnsPage`).
- **Sin commitear todavía** — ver nota de "Commit/push" al final.

### Tarea cerrada anterior: `[40.1]` Backend — campo `onboardingVisto` + endpoint para marcarlo

- **`schema.prisma`:** `User.onboardingVisto Boolean @default(false)`. Migración a mano `20260728184237_add_user_onboarding_visto` (aditiva + backfill `UPDATE "User" SET "onboardingVisto" = true WHERE "estado" = 'APROBADO'`).
- **`users.service.ts`:** `markOnboardingVisto(userId)`. **`users.controller.ts`:** `PATCH /users/me/onboarding`, con `@Roles(Role.JUGADOR, Role.ADMIN, Role.SUPER_ADMIN)` a nivel de método sobreescribiendo el `@Roles(Role.ADMIN)` de clase (mismo patrón `Reflector.getAllAndOverride` de la Etapa 36) para que cualquier usuario aprobado pueda marcarlo. `userId` desde `req.user.id`.
- **`GET /auth/me` no se tocó** — ya devuelve el `User` completo, el campo nuevo viaja solo.
- **Verificado en vivo contra Postgres real:** `prisma migrate deploy` aplicada, los 3 usuarios `APROBADO` existentes backfilleados a `true`. Usuario de prueba aprobado manualmente después de la migración quedó en `false` (confirma que el backfill no se reactiva). `PATCH /api/users/me/onboarding` con JWT hand-signed → `200`, pasó a `true`. Un usuario `PENDIENTE` recibe `403` del `ApprovedGuard`. Datos de prueba borrados.
- **Ojo para la próxima vez:** el backend tiene prefijo global `/api` — las rutas reales son `/api/users/...`, no `/users/...` (fácil de olvidar al probar con curl).
- **Tests:** nuevo test de servicio; fix de tipo en `auth.service.spec.ts` (faltaba el campo nuevo en un objeto `User` de prueba).
- `docker build --no-cache -f Dockerfile .` exitoso (con cambios reales de backend esta vez). Suite backend 312/312 (311 + 1 nuevo). Suite frontend sin cambios.
- Archivos tocados: `backend/prisma/schema.prisma`, `backend/prisma/migrations/20260728184237_add_user_onboarding_visto/migration.sql` (nuevo), `backend/src/users/{users.controller.ts,users.service.ts,users.service.spec.ts}`, `backend/src/auth/auth.service.spec.ts`.

### Tarea cerrada anterior: `[39.2]` Aplicar `MontoInput`/`formatMonto` en todos los formularios y visualizaciones de montos (cierra Etapa 39)

- **Formularios migrados a `<MontoInput>` vía `Controller`:** `AdminDonationForm.tsx`, `RequestDonationForm.tsx`, `FinesPage.tsx`, `DonationRulesPage.tsx` (campo `monto`; `nivel` no es un monto, quedó igual). `ReturnRowForm.tsx` (sin `react-hook-form`) pasó su estado local de `monto` de `string` a `number` (`useState(NaN)`), usando `MontoInput` directo.
- **Visualizaciones envueltas con `formatMonto(...)`:** `DonationsList.tsx`, `MyPendingDonations.tsx`, `MyDonationsPage.tsx`, `PendingDonationsReview.tsx`, `DonationRulesPage.tsx` (columna `montoMoneda`), `ReturnsPage.tsx` (6 columnas, extraídas a un helper `montoColumn(accessorKey, header)`).
- **Bug encontrado y corregido:** con un formulario cuyo valor por defecto es `0`, escribir sin borrar antes producía `"0150000"` → se veía `"0.150.000"` en vez de `"150.000"` (el valor numérico enviado era correcto igual, solo la visualización estaba mal). Corregido en `MontoInput.utils.ts` (`sanitizeMontoInput`) quitando ceros a la izquierda de la parte entera, preservando `"0"` suelto y `"0,5"`.
- **Tipos reales de `monto` en la API:** en su mayoría `string` (Decimal serializado), no `number` — los `cell` nuevos tipan `getValue<number | string>()` para reflejar eso con precisión.
- **Tests:** `DonationsList.test.tsx` y `PendingDonationsReview.test.tsx` nuevos (0 cobertura previa de esos dos componentes). Actualizados con montos grandes (antes `50`/`100`, sin separador visible) `MyPendingDonations.test.tsx`, `MyDonationsPage.test.tsx`, `DonationRulesPage.test.tsx`, `ReturnsPage.test.tsx`, `AdminDonationForm.test.tsx`.
- **Verificado:** sin navegador headless disponible — suite completa (167/167) + `tsc -b --force`/`eslint`/`npm run build` limpios + backend/frontend arrancados en vivo (puertos 3000/5173).
- `docker build --no-cache -f Dockerfile .` (frontend, sin cambios de backend) exitoso. Suite backend sin cambios.
- **Etapa 39 completa** (`[39.1]`+`[39.2]`).
- Archivos tocados: `frontend/src/components/MontoInput/{MontoInput.utils.ts,MontoInput.utils.test.ts}`, `frontend/src/pages/DonationsPage/{AdminDonationForm.tsx,AdminDonationForm.test.tsx,RequestDonationForm.tsx,DonationsList.tsx,DonationsList.test.tsx (nuevo),MyPendingDonations.tsx,MyPendingDonations.test.tsx,PendingDonationsReview.tsx,PendingDonationsReview.test.tsx (nuevo)}`, `frontend/src/pages/FinesPage/FinesPage.tsx`, `frontend/src/pages/DonationRulesPage/{DonationRulesPage.tsx,DonationRulesPage.test.tsx}`, `frontend/src/pages/ReturnsPage/{ReturnRowForm.tsx,ReturnsPage.tsx,ReturnsPage.test.tsx}`, `frontend/src/pages/MyDonationsPage/{MyDonationsPage.tsx,MyDonationsPage.test.tsx}`.
- **Sin commitear todavía** — ver nota de "Commit/push" al final.

### Tarea cerrada anterior: `[39.1]` Componente `MontoInput` + helper `formatMonto`

- **`frontend/src/lib/formatMonto.ts`:** `formatMonto(valor: number | string): string` sobre `Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 })`; `''` si el valor es `NaN`.
- **`frontend/src/components/MontoInput/{MontoInput.tsx,MontoInput.utils.ts}`:** input de texto controlado (`type="text"`, `inputMode="decimal"`) con contrato `value`/`onChange` numéricos, compatible tanto con uso directo como con `Controller` de `react-hook-form`. Lógica pura en `.utils.ts` (`sanitizeMontoInput`, `formatMontoDisplay`, `parseMontoValue`, `mapCursorToFormatted`), sin dependencias de React.
- **Cursor:** se recalcula en cada tecleo contando separadores de miles desde la derecha del número (un separador exactamente en el límite del cursor no se cuenta), restaurado con `useLayoutEffect` + `setSelectionRange`.
- **Sincronización con `value` externo:** ajuste de estado durante el render (patrón oficial de React, comparando con `Object.is` para tratar `NaN` como igual a sí mismo), no un `useEffect` — evita el mismo error de lint `react-hooks/set-state-in-effect` de `[38.1]`.
- **Tests nuevos:** 26 casos entre `MontoInput.utils.test.ts`, `formatMonto.test.ts` y `MontoInput.test.tsx`.
- **Verificado:** sin navegador headless disponible — suite de componente/utils + `tsc -b --force`/`eslint`/`npm run build` limpios.
- `docker build --no-cache -f Dockerfile .` (frontend, sin cambios de backend) exitoso. Suite frontend 159/159 (133 + 26 nuevos). Suite backend sin cambios.
- **Etapa 39 sigue abierta** — falta `[39.2]` (integración, ver arriba).
- Archivos nuevos: `frontend/src/lib/{formatMonto.ts,formatMonto.test.ts}`, `frontend/src/components/MontoInput/{MontoInput.tsx,MontoInput.utils.ts,MontoInput.utils.test.ts,MontoInput.test.tsx}`.
- **Sin commitear todavía** — ver nota de "Commit/push" al final.

### Tarea cerrada anterior: `[38.1]` Submenú "Donaciones"/"Retornos" en el menú lateral (cierra Etapa 38)

- **`Sidebar.tsx`:** `NavItem` pasó a ser una unión (`NavLinkItem | NavGroupItem`) con type guard `isNavGroup`. En `ADMIN_ITEMS`, los ítems sueltos `/donaciones` y `/retornos` se reemplazaron por un grupo `{ label: 'Donaciones', children: [...] }`; `JUGADOR_ITEMS` no se tocó. Acordeón implementado **sin `useEffect`** (para evitar el error de lint `react-hooks/set-state-in-effect`): el estado expuesto se deriva en cada render como XOR entre "¿la ruta activa es un hijo del grupo?" (`useLocation`) y un `Set<string>` de grupos alternados manualmente — colapsado por defecto, se auto-expande al entrar a una ruta hija, clic lo alterna.
- **`Sidebar.module.scss`:** nuevas clases `.groupToggle`, `.groupArrow`, `.subList`.
- **Tests nuevos:** 3 casos en `Sidebar.test.tsx` (colapsado por defecto + expande al clic; auto-expande en `/retornos`; jugador sin cambios). Se usó `name: /Donaciones/` (regex) por la misma razón de `[37.1]`: el nombre accesible concatena label+flecha sin espacio.
- **Verificado:** sin navegador headless disponible en este entorno — verificación vía suite de componente + `tsc -b --force`/`eslint`/`npm run build` limpios + backend (`node dist/main.js`) y frontend (`vite`) arrancados en vivo para confirmar que ambos sirven sin errores.
- `docker build --no-cache -f Dockerfile .` (frontend, sin cambios de backend) exitoso. Suite frontend 133/133 (130 + 3 nuevos). Suite backend sin cambios.
- **Etapa 38 completa** (`[38.1]`, única sub-tarea).
- Archivos tocados: `frontend/src/components/Sidebar/{Sidebar.tsx,Sidebar.module.scss,Sidebar.test.tsx}`.
- **Sin commitear todavía** — ver nota de "Commit/push" al final.

### Resumen completo de lo agregado e implementado en esta sesión (Etapas 32-35, 43, 36 completa, 37 completa, 38 completa, 39 completa, 40 completa, 41 completa, 42 completa, 44 completa, 45 completa, 46 completa, 47 completa, 48 completa, 49 completa y 50 completa — todo el plan actual cerrado)

- **Etapa 32** — "Donaciones, multas y retornos por cuenta declarada, no por jugador" (el bug original reportado: el selector de barcos en donaciones solo mostraba un barco por jugador). `[32.1]` `Donation`/`Retorno` migrados de `userId` a `shipId`. `[32.2]` reglas/multas/retornos evalúan y generan por barco, no por jugador; `GET /donations/me` expone el nombre del barco. `[32.3]` `RequestDonationForm.tsx` deja elegir el barco cuando el jugador tiene 2+ cuentas. Fix urgente fuera de orden: `AdminDonationForm.tsx` quedó roto tras `[32.1]`, corregido de inmediato.
- **Etapa 33** — "Asociar retroactivamente una regla de donación obligatoria a un barco nuevo". `[33.1]` endpoint `POST /donation-rules/:id/aplicar`. `[33.2]` acción "Asociar a un barco" en `DonationRulesPage.tsx`.
- **Etapa 34** — "Las donaciones obligatorias pendientes sin acción no deben aparecer en 'Historial de donaciones'". `[34.1]` mueve el flujo de subir evidencia a "Donaciones", el historial solo muestra donaciones con movimiento.
- **Etapa 35** — "El selector 'Asociar a un barco' solo debe listar barcos sin esa donación ya generada". `[35.1]` backend expone `shipIdsAplicados` por regla. `[35.2]` frontend filtra el selector con ese dato.
- **Etapa 43** — "Rate limiting a nivel de API", implementada fuera de orden por prioridad explícita de la usuaria. `[43.1]` `ThrottlerModule` global + límites ajustados en endpoints sensibles.
- **Etapa 36 — "Sorteos del clan" (COMPLETA, 9/9 sub-tareas):**
  - `[36.1]` modelo de datos completo + CRUD administrativo en estado `BORRADOR`.
  - `[36.2]` motor de cálculo de tickets/ranking + endpoint de transparencia (`GET /sorteos/:id/participantes`).
  - `[36.3]` `sortear` (ruleta ponderada) y `tirarAlAgua` para `AZAR`/`TICKETS`.
  - `[36.4]` `asignarPorRanking`, determinístico, reutilizando `tirarAlAgua` sin cambios.
  - `[36.5]` `publicar` (notificaciones + anuncio automático) — backend completo.
  - `[36.6]` pantalla `/sorteos` de administración (crear/editar/publicar), admin-only.
  - `[36.7]` pantalla `/sorteos/:id` de listado de participantes (transparencia), accesible para cualquier jugador aprobado.
  - `[36.8]` pantalla `/sorteos/:id/sortear` con la ruleta (animación CSS + sonido sintetizado), "asignar premio" para RANKING, y "tirar al agua".
  - `[36.9]` integración en Inicio (`RaffleCountdown`) y Anuncios (`linkUrl`).
- **Etapa 37 — "Contador de solicitudes pendientes en el menú lateral" (COMPLETA):** `[37.1]` badge en el ítem "Solicitudes pendientes" del `Sidebar`, con polling admin-only.
- **Etapa 38 — "Agrupar 'Donaciones' y 'Retornos' en un submenú del menú lateral" (COMPLETA):** `[38.1]` acordeón "Donaciones" en `Sidebar.tsx`, solo para admin/super admin.
- **Etapa 39 — "Formatear todos los montos con separador de miles" (COMPLETA):** `[39.1]` componente `MontoInput` + helper `formatMonto`. `[39.2]` integrado en los 5 formularios y ~10 visualizaciones de montos del sitio.
- **Etapa 40 — "Onboarding para un jugador recién aprobado" (COMPLETA):** `[40.1]` campo `onboardingVisto` en `User` + `PATCH /api/users/me/onboarding`. `[40.2]` `OnboardingModal.tsx`, montado en `AppLayout.tsx`.
- **Etapa 41 — "Progreso visible hacia el próximo ticket de un sorteo" (COMPLETA):** `[41.1]` `GET /sorteos/:id/participantes` expone `faltanParaProximoTicket` por regla. `[41.2]` se muestra en `RaffleDetailPage.tsx`.
- **Etapa 42 — "Racha de ingreso diario (streak)" (COMPLETA):** `[42.1]` `rachaActual`/`rachaMaxima`/`ultimaFechaRacha` en `User`, calculados en `GET /auth/me` con corte de día en UTC-3. `[42.2]` indicador "🔥 N días seguidos" en `Sidebar.tsx`.
- **Etapa 44 — "Espacio entre 'Crear regla' y la tabla en Reglas de donación" (COMPLETA):** `[44.1]` `margin-top: 2.5rem` en `DonationRulesPage.module.scss`, confirmado en el CSS compilado.
- **Etapa 45 — "Permitir modificar una donación ya creada" (COMPLETA):** `[45.1]` `PATCH /donations/:id` (admin-only, solo `PENDIENTE`). `[45.2]` botón "Editar" en `DonationsList.tsx` vía `EditDonationForm.tsx` (requirió exponer `shipId` en `DonationRow`).
- **Etapa 46 — "Imagen de perfil por barco, visible en Jugadores" (COMPLETA):** `[46.1]` `Ship.imagenUrl` + `PATCH /ships/:id/imagen` (self-service, reutiliza `CloudinaryService`), verificado con subida real. `[46.2]` control de subida en `DeclareShipsPage.tsx` + miniatura/placeholder en `PlayersPage.tsx`.
- **Etapa 47 — "Dashboard / estadísticas del clan" (COMPLETA):** `[47.1]` nuevo módulo `dashboard`, `GET /dashboard/resumen` con totales por moneda, ranking de barcos por moneda y actividad reciente, todo calculado en Prisma. `[47.2]` pantalla `/dashboard`, con el ranking de aportantes visible solo para admin/super admin.
- **Etapa 48 — "Notificaciones del clan vía Discord (webhook)" (COMPLETA):** `[48.1]` nuevo módulo `discord` (`DiscordNotifierService`), dos webhooks configurables en `ClanSettings`, verificado con un servidor HTTP local simulando Discord. `[48.2]` campos de configuración en `HomePage.tsx`, admin/super admin only.
- **Etapa 49 — "Aviso al jugador recién logueado de que su acceso está pendiente de aprobación" (COMPLETA):** `[49.1]` `RoleRedirect.tsx` distingue `estado: 'PENDIENTE'` y muestra `PendingApprovalNotice.tsx` (pantalla dedicada, no modal) en vez de navegar a `/inicio`.
- **Etapa 50 — "Rediseño del ranking de sorteos" (COMPLETA):** agregada por la usuaria después de cerrarse el plan de las Etapas 32-49 — tabla ordenada de participantes, barra de progreso hacia el próximo ticket, visibilidad de un sorteo independiente de su `estado`, punto de entrada para jugadores, top 10 en Inicio, y que el listado incluya a todos los barcos con cuenta activa. `[50.1]` campo `Sorteo.visibleParaJugadores` + `PATCH /sorteos/:id/visibilidad`. `[50.2]` `progresoProximoTicket` (acumulado + total) en `participantesTickets`. `[50.3]` checkbox "Visible para jugadores" en `RafflesPage.tsx`. `[50.4]` listado de participantes de `RaffleDetailPage.tsx` reemplazado por `DataTable`. `[50.5]` barra de progreso visual reemplazando el texto "te faltan X". `[50.6]` `PlayerRafflesList.tsx` + entrada "Sorteos" en el Sidebar de jugador. `[50.7]` `RaffleTopRanking.tsx` en Inicio. `[50.8]` `participantesTickets`/`participantesRanking` ahora incluyen todos los barcos con cuenta activa, no solo los que ya califican.

### Pendientes/dudas heredadas (siguen relevantes, no bloquean nada puntual)

- **No todo botón sin clase debe migrarse automáticamente a `.btn-*`** — revisar primero si ya tiene un tratamiento visual bespoke intencional antes de forzar la clase genérica (visto en la Etapa 29 con el botón "Copiar TeamSpeak").
- **Selectores CSS tipo `.claseContenedora button` sin scope pueden pisar las clases `.btn-*`** por mayor especificidad — patrón recurrente en varias etapas (25, 28, 29).
- **Sin `ValidationPipe` global con `whitelist` en el backend**, cualquier endpoint que reenvíe un body de usuario no-admin hacia una función que también acepta campos admin-only corre riesgo de inyección de campos no declarados en el tipo TS (encontrado y corregido en `[28.1]`). Al escribir un endpoint nuevo, reconstruir explícitamente el payload con los campos permitidos.
- **Al implementar cascadas de borrado o checks de "registros asociados", revisar el schema actual, no solo el texto del plan** — puede haberse escrito antes de que una entidad nueva se agregara en una etapa posterior de la misma sesión.
- **Postgres no permite usar un valor de enum agregado con `ALTER TYPE ... ADD VALUE` dentro de la misma transacción en la que se agrega** — si una migración futura necesita agregar un valor de enum y usarlo en el mismo paso, partirla en dos migraciones separadas, como se hizo en `[31.1]`.
- **`Reflector.getAllAndOverride` prioriza la metadata del handler (método) sobre la de la clase** — patrón usado repetidas veces en la Etapa 36 (`[36.2]`/`[36.7]`/`[36.9]`) para sobreescribir un `@Roles(Role.ADMIN)` de clase en un endpoint puntual, y antes en `[31.2]`/`[31.4]`.
- **Rutas literales deben registrarse antes que rutas dinámicas (`:id`) en un mismo controller de NestJS** — si no, la ruta dinámica captura el segmento literal primero. Patrón encontrado en `[36.9]` (`GET /sorteos/publicados` antes de `GET /sorteos/:id`).
- **Cualquier comparación de rol en el frontend debe usar `isAdminOrAbove`/`isSuperAdmin` de `frontend/src/lib/roles.ts`, nunca `rol === 'ADMIN'` a mano.**
- **Cuando el backend cambia el contrato de un endpoint (ej. `userId` → `shipId`), revisar TODOS los formularios/pantallas frontend que lo consumen en la misma pasada, no solo el que se reportó como roto** — patrón repetido en la Etapa 32: `AdminDonationForm` se reportó roto tras `[32.1]`, pero `FinesPage`/`ReturnsPage` tenían el mismo problema latente sin reportar.
- **Cuando se divide una pantalla en dos (ej. "acción pendiente" vs. "historial"), asegurarse de que los filtros de ambas sean complementarios y sin huecos** — patrón usado en `[34.1]`.
- **Cuando el backend ya rechaza una acción inválida (ej. duplicados), evaluar si además conviene que la UI no la ofrezca en primer lugar** — patrón usado en `[35.1]`/`[35.2]`: el rechazo en el backend queda como defensa en profundidad, pero la fuente de verdad para "qué mostrar" se calcula ahí mismo (no se duplica el criterio en el frontend) y se expone como dato adicional en la respuesta ya existente.
- **Al agregar un componente de lógica+UI reutilizable (cuenta regresiva, cálculos puros, etc.), separar la lógica en un archivo `.utils.ts` sin dependencias de React** — patrón `EventCountdown`/`EventCountdown.utils.ts`, replicado en `RouletteWheel`/`RouletteWheel.utils.ts` y `RaffleCountdown`/`RaffleCountdown.utils.ts` durante la Etapa 36.
- **Combinar timers falsos (`vi.useFakeTimers`) con `findBy`/`waitFor` de testing-library:** usar `vi.useFakeTimers({ shouldAdvanceTime: true })`. Patrón usado en `RaffleDrawPage.test.tsx` (`[36.8]`).
- **Toda página que use `<Link>`/`useParams` de `react-router-dom` necesita `MemoryRouter` (o `Routes`+`Route` si usa params de ruta) en su test** — de lo contrario falla con "useContext... outside a Router". Olvidado inicialmente en `RafflesPage.test.tsx` y `HomePage.test.tsx` durante la Etapa 36.
- **`Sidebar.tsx` renderiza el mismo `navContent` dos veces** (versión de escritorio + la que vive dentro del drawer móvil de Radix `Dialog.Content`, que queda montada en el DOM aunque el diálogo esté cerrado) — comportamiento preexistente, no un bug. Cualquier test de `Sidebar` debe usar `getAllByRole`/`findAllByRole` en vez de las variantes singulares. Descubierto en `[37.1]`.
- **Cuando un badge/contador o un ícono (ej. flecha de acordeón) se agrega junto a un label de texto con JSX, separarlos con un espacio de texto real (`{' '}`), no solo `gap` de CSS** — si no, el nombre accesible del elemento concatena sin espacio ("Solicitudes pendientes2", "Donaciones▸"). En los tests de `Sidebar` esto se resolvió matcheando con una regex (`/Donaciones/`) en vez del texto exacto, para no obligar a solucionar el espaciado en un caso donde el glifo es puramente decorativo. Encontrado en `[37.1]` y `[38.1]`.
- **Evitar `setState` síncrono dentro del *body* de un `useEffect`** — el linter (`react-hooks/set-state-in-effect`) lo marca como error porque genera cascading renders. Si el estado "derivado" depende de props/otro estado (ej. auto-expandir un acordeón según la ruta activa), preferir calcularlo directamente en el render (memo/variable local) en vez de sincronizarlo con un efecto. Patrón resuelto en `[38.1]` con una fórmula XOR entre estado de ruta y un `Set` de toggles manuales, sin ningún `useEffect`.
- **Ajustar estado interno de un componente controlado cuando cambia una prop (ej. "resetear el texto mostrado si el `value` externo cambió") también debe hacerse durante el render, no en un `useEffect`** — mismo patrón oficial de React ("adjusting state when a prop changes"), comparando con `Object.is` si el valor puede ser `NaN` (`NaN !== NaN` en JS rompería la comparación con `!==` normal). Usado en `MontoInput` (`[39.1]`) para resincronizar el texto formateado sin pisar lo que el usuario está tipeando.
- **El linter también prohíbe reasignar en el cuerpo de un componente/hook una variable declarada fuera de él** (`react-hooks/globals` en tests con un wrapper de React que muta una variable externa para "espiar" el último valor) — usar `vi.fn()` y `toHaveBeenLastCalledWith(...)` en vez de una variable capturada por closure. Encontrado escribiendo `MontoInput.test.tsx` (`[39.1]`).
- **Un input de texto controlado que reemplaza a un `<input type="number">` con `defaultValue`/valor inicial en `0` puede mostrar un bug de "cero pegado"** si el usuario escribe sin seleccionar/borrar primero (ej. "0" + "150000" tipeado = "0150000"): a diferencia de `type="number"`, un input de texto no descarta ceros a la izquierda solo. Si se construye un componente de este tipo, sanear ceros a la izquierda de la parte entera explícitamente (cuidando no romper el caso de un "0" suelto o un decimal tipo "0,5"). Encontrado integrando `MontoInput` en `AdminDonationForm` (`[39.2]`), donde `monto: 0` es el valor por defecto del formulario.
- **Antes de escribir un `cell` de columna que usa el valor "en crudo" (ej. para pasarlo a un helper de formateo), revisar el tipo real del campo en la interfaz TS del feature (`types/*.ts`, `features/*/api.ts`), no asumir `number`** — varios montos de este proyecto llegan como `string` desde el backend (`Decimal` serializado) aunque semánticamente sean numéricos; tipar el `getValue<...>()` como `number | string` en vez de forzar `number` evita una aserción de tipo incorrecta que igual "funciona" en runtime porque el helper de formateo acepta ambos. Encontrado en `[39.2]`.
- **El backend tiene un prefijo global `/api`** (visible en el log de arranque de Nest, `Mapped {/api/...}`) — al probar un endpoint nuevo con curl, la ruta real es `/api/<lo que está en el @Controller>`, no la ruta "pelada". Fácil de olvidar y confundirlo con un 404 real de ruteo. Redescubierto en `[40.1]`.
- **Un controller con `@Roles(Role.ADMIN)` a nivel de clase puede exponer un endpoint self-service para cualquier rol** sobreescribiendo con `@Roles(Role.JUGADOR, Role.ADMIN, Role.SUPER_ADMIN)` a nivel de método — no hace falta mover el endpoint a otro controller ni quitar el `@Roles` de clase. Patrón usado en `UsersController#markOnboardingVisto` (`[40.1]`), mismo mecanismo `Reflector.getAllAndOverride` ya documentado para la Etapa 36.
- **Agregar un campo `required` (no opcional) a una interfaz TS compartida (ej. `User`) rompe la compilación de todos los objetos literales de ese tipo ya escritos en tests** — no hay atajo, hay que tocar cada archivo. Un `perl`/`sed` que inserte la línea nueva justo después de un campo vecino predecible (ej. después de `estado: '...',`) resuelve el caso común en un solo pase; confirmar después con `tsc -b --force` que no quedó ninguno suelto con una forma distinta. Encontrado al agregar `onboardingVisto` a `User` en `[40.2]` (~11 archivos de test afectados).
- **Un modal "obligatorio" (que el usuario no puede cerrar clickeando afuera) con Radix `Dialog` se logra con `onPointerDownOutside`/`onEscapeKeyDown` llamando `event.preventDefault()`** en `Dialog.Content`, dejando `Dialog.Root` sin `onOpenChange` (ya que no hay necesidad de manejar el cierre implícito) y renderizando el componente entero como `null` cuando la condición para mostrarlo no se cumple, en vez de controlar `open`/`onOpenChange` explícitamente. Usado en `OnboardingModal` (`[40.2]`).
- **Al calcular un valor derivado "por regla" (no solo un total agregado), indexar mapas intermedios por el `id` real de la regla, no asumir que alcanza con la moneda/criterio** — si dos reglas del mismo sorteo usan el mismo criterio (improbable pero no imposible) o si el test-mock no incluye `id`, el cálculo se pisa entre reglas. Al escribir los tests para `[41.1]` hubo que agregar `id` a los objetos `reglasTicket` mockeados, que hasta entonces no lo necesitaban porque el código viejo no indexaba nada por regla.
- **Un `new Map()` sin genéricos explícitos, usado como fallback de un `.get(...) ?? new Map()` tipado, puede inferir `Map<any, any>`** y disparar `@typescript-eslint/no-unsafe-argument` más adelante en la cadena — tipar explícitamente `new Map<K, V>()` en el fallback. Encontrado en `raffles.service.ts` (`[41.1]`).
- **Cuando un texto esperado en un test se arma con texto plano seguido de un `<span>` anidado (ej. "3 ticket(s)" + un `<span>` con la frase de progreso), no confiar en reconstruir el string completo concatenado para `findByText`** — resultó frágil (falló sin un motivo evidente en la inspección del DOM impreso). Preferir un matcher regex apuntando solo a la frase contenida enteramente dentro del elemento más chico (el `<span>` en este caso), que si sí matchea de forma confiable. Encontrado en `RaffleDetailPage.test.tsx` (`[41.2]`).
- **El worker pool de Vitest puede crashear de forma esporádica en este entorno** (mensaje "Worker exited unexpectedly" / "Worker forks emitted error"), tumbando 1 archivo de test de la corrida completa sin relación con el código — si la suite completa reporta menos tests de los esperados sin ningún test fallado explícitamente, aislar el archivo sospechoso (`npx vitest run <path>`) para confirmar que pasa solo, y simplemente reintentar la corrida completa en vez de asumir que el código está roto. Encontrado corriendo la suite completa en `[41.2]`.
- **Para calcular "días calendario" en una zona horaria fija (no UTC), desplazar el `Date` por el offset antes de tomar el string `YYYY-MM-DD`** (`new Date(fecha.getTime() + offsetHoras * 3_600_000).toISOString().slice(0, 10)`) — mucho más simple que usar una librería de fechas para un caso de corte de día único y fijo (sin DST, sin zona configurable por usuario). Patrón usado en `racha.utils.ts` (`[42.1]`) para el corte UTC-3 del clan.
- **Al escribir tests de "mismo día calendario" en una zona horaria con offset, no asumir que dos timestamps UTC 'parecen' el mismo día** — hay que calcular explícitamente a qué día local corresponde cada uno restando el offset, porque un timestamp UTC de madrugada puede corresponder al día anterior en la zona local (y viceversa). Un primer intento de test en `[42.1]` tenía justamente este error (dos horas UTC del "mismo día visual" que en realidad caían en días locales distintos); se corrigió recalculando a mano el día local de cada timestamp antes de armar el caso de prueba.
- **Cuando se agrega un segundo campo `required` seguido al mismo tipo compartido (`User`) en la misma sesión (`onboardingVisto` en `[40.2]`, luego `rachaActual`/`rachaMaxima`/`ultimaFechaRacha` en `[42.2]`), el mismo lote de ~11-12 archivos de test vuelve a romperse cada vez** — el `perl` de inserción-tras-campo-vecino sigue siendo el atajo más rápido (insertar tras `onboardingVisto: (true|false),` en vez de `estado: '...',` la segunda vez), pero conviene tenerlo presente como patrón recurrente: cualquier campo nuevo agregado a `User` en esta sesión va a requerir el mismo barrido.
- **Si la usuaria pide desplegar a producción (Railway):** las migraciones de la Etapa 23, `[31.1]` y `20260726171813_donation_retorno_by_ship` (`[32.1]`) tienen backfill pensado para datos reales pero **ninguna fue probada contra producción**, solo local. Recomendar backup antes de aplicar cualquiera en Railway.
- **Credenciales de Cloudinary en `backend/.env`:** la deuda técnica documentada desde `[17.2]` es que solo aceptan imágenes reales (no cualquier archivo) — no que estén rotas. Reconfirmado en `[46.1]`: subir un PNG real vía `curl -F` funcionó de punta a punta contra Cloudinary real, devolviendo una URL `secure_url` válida.
- **Bug de build local de backend:** si `npm run build` "termina bien" pero `backend/dist/` queda desactualizado, borrar `backend/tsconfig.build.tsbuildinfo` y `backend/tsconfig.tsbuildinfo` antes de reconstruir.
- **El typecheck de Docker (`tsc -b` en `frontend/Dockerfile`) es más estricto que `tsc --noEmit` suelto.**
- **Matar procesos locales por PID de forma confiable en este entorno:** usar `netstat -ano | grep :<puerto> | grep LISTENING` para obtener el PID real antes de `Stop-Process`, no confiar en `$!`.
- **Limitación de entorno: no hay navegador headless disponible.** Verificar siempre con tests de componente + revisión de código + verificación de la forma de los datos reales contra el backend, más arrancar en vivo backend/frontend para confirmar ausencia de errores de compilación/runtime.
- **Docker Desktop en Windows y `--network host`:** no funciona como en Linux — mapear puerto explícito y usar `--add-host=host.docker.internal:host-gateway`. El `Dockerfile` está en la raíz del repo.
- **`docker run --env-file .env` no interpreta comillas:** pasar secretos sin comillas con `-e VAR=valor`.
- **Subir archivos con `curl -F` desde Git Bash en Windows:** usar rutas relativas, no absolutas estilo `/c/Users/...` — falla con exit code 26.
- **Docker Desktop / Postgres local:** `clanes-postgres` corriendo al cierre de esta sesión, con datos reales.
- **Servidores de desarrollo locales:** backend con `node dist/main.js` (puerto 3000) y frontend con Vite (puerto 5173), ambos corriendo al cierre de este turno. **`npm run start:dev` falla en este entorno.**
- **Generar un JWT de prueba sin pasar por Google:** `node -e` con `jsonwebtoken`, firmando `{ sub: '<userId>' }` con el `JWT_SECRET` real del entorno.
- **`psql` no está en el PATH del host, pero sí dentro del contenedor `clanes-postgres`:** usar `docker exec clanes-postgres psql -U clanes -d clanes -c "..."`.
- **Trabajo en curso fuera del plan (configuración de dominio):** migración DNS de `clanes.site` a Cloudflare — sin tocar en sesiones recientes.
- **Fixes puntuales fuera del orden del plan** (documentados en `tareas_realizadas.md`, sin ítem propio en `plan_de_trabajo.md`): ver historial completo ahí — incluye el rename del botón "Solicitar donación" → "Notificar nueva donación" en `RequestDonationForm.tsx`.
- **Análisis de mercado (no es una tarea del plan):** `.docs/analisis_agentes/comparativa_mercado.md`.
- **NestJS matchea rutas por cantidad de segmentos del path, no por prefijo textual** — `PATCH /donations/:id` (1 segmento tras el recurso) y `PATCH /donations/:id/approve` (2 segmentos) nunca compiten entre sí sin importar el orden de declaración en el controller, a diferencia de la regla ya documentada sobre rutas literales-antes-que-dinámicas (que sí importa cuando dos rutas tienen la MISMA cantidad de segmentos, ej. `/publicados` vs `/:id`). Confirmado en `[45.1]` al agregar `PATCH /donations/:id` junto a los `:id/approve`/`:id/reject`/`:id/evidencia` ya existentes.
- **Un error de tipo latente en un archivo de test puede quedar "escondido" por el build incremental de TypeScript** (`tsconfig.build.tsbuildinfo`) y no aparecer hasta que se borra ese archivo y se corre `tsc --noEmit` desde cero — no asumir que "`tsc` pasó la última vez" significa que sigue limpio; el ritual ya establecido de borrar los `.tsbuildinfo` antes de cada build sigue siendo la única forma confiable de detectar esto. Encontrado en `[45.1]` (error real en `auth.service.spec.ts`, escrito en `[42.1]`, invisible hasta ahora).
- **Antes de implementar el frontend de una sub-tarea cuyo backend ya está listo, revisar que la respuesta del endpoint realmente tenga todos los campos que la UI necesita** — no asumir que "el backend ya existe" significa "el contrato es suficiente". `[45.1]` dejó `PATCH /donations/:id` funcionando con `shipId` como campo editable, pero el endpoint de lectura (`GET /donations`, usado por `DonationsList.tsx`) nunca devolvía `shipId` — se descubrió recién al construir el formulario de edición en `[45.2]`, y se resolvió agregándolo a `mapDonation()`. Revisar el contrato de lectura, no solo el de escritura, antes de dar por completo un endpoint "de apoyo" de una sub-tarea anterior.
- **ORO y PERLAS nunca deben sumarse ni "rankearse" juntos** — son monedas distintas del juego, no unidades intercambiables. Todo agregado que combine varios barcos/movimientos (totales, rankings) debe mantenerlas separadas, mismo criterio ya usado en `returns.service.ts#findSummary` (`donadoOro`/`donadoPerlas` como campos independientes, nunca un `donadoTotal`). Aplicado en `[47.1]` con `rankingBarcos: {ORO: [...], PERLAS: [...]}` en vez de un ranking único.
- **Cuando dos agregados distintos se calculan sobre el mismo `groupBy`, conviene pedirlo una sola vez a Prisma y derivar ambos resultados en memoria** en vez de hacer dos consultas con distinto `by` — más eficiente y evita que el mock de un test para una consulta "contamine" el resultado esperado de la otra (un primer intento en `[47.1]` mockeaba `donation.groupBy` una sola vez para dos llamadas con `by` distinto, y el test de totales fallaba porque recibía datos con la granularidad de la otra consulta). Se resolvió unificando en una sola consulta `by: ['shipId', 'moneda']` de la que se derivan tanto el total por moneda como el ranking por barco.
- **Antes de asumir en qué archivo vive una lógica que el plan da por sentada, revisar el código real** — el plan de la Etapa 48 decía "alta de un usuario nuevo en estado pendiente (`users.service.ts`)", pero esa lógica en realidad vive en `auth.service.ts#validateGoogleUser` (`users.service.ts` solo tiene `approve`/`reject`/`deactivate`/`activate`, no la creación). Se corrigió al revisar el código antes de escribir la integración, sin perder tiempo buscando un método que no existía donde el plan decía.
- **Para verificar un webhook saliente (Discord, Slack, etc.) sin credenciales reales del servicio externo, levantar un servidor HTTP local mínimo** (`http.createServer` de Node, sin dependencias) que loguea el body de cada `POST` recibido, y apuntar la config del webhook a `http://localhost:<puerto>` — permite confirmar en vivo que la llamada de red realmente sale con el payload esperado, sin depender de tener un canal de Discord de prueba a mano. Usado en `[48.1]` para verificar `enviarGeneral`/`enviarAccionAdmin` contra Postgres real.
- **Node 22 ya trae `fetch` global** — no hace falta agregar `axios` ni `node-fetch` como dependencia nueva para hacer un `POST` simple a un webhook externo. Usado en `DiscordNotifierService` (`[48.1]`).
- **En esta versión de TanStack Query, `mutationFn` recibe un segundo argumento de contexto** (`{client, meta, mutationKey}`), además de las variables — no existía en versiones más viejas de la librería usadas antes en el proyecto. Un test que use `toHaveBeenLastCalledWith({...un solo objeto...})` sobre el mock de la función pasada como `mutationFn` va a fallar comparando contra los dos argumentos reales de la llamada. Preferir `mock.calls.at(-1)?.[0]` (o `mock.calls[N][0]`) para revisar solo el primer argumento, mismo patrón que ya usaba el test preexistente de "guardar una red social" en `HomePage.test.tsx`. Encontrado en `[48.2]`.
- **Docker Desktop puede detenerse solo a mitad de sesión** (el daemon deja de responder, `docker info`/`docker build` fallan con "open //./pipe/dockerDesktopLinuxEngine") — no es un problema del build en sí. Si pasa, avisar y esperar a que la usuaria lo reinicie manualmente antes de reintentar el gate de Docker; no hay forma de arrancarlo de manera fiable desde este entorno. Ocurrido a mitad de `[48.2]`.
- **Un `docker build --no-cache` puede fallar por una descarga de red transitoria** (`ECONNRESET` bajando los engines de Prisma durante `npm ci`) sin que el código tenga ningún problema — antes de investigar el código, simplemente reintentar el build una vez. Ocurrido en `[49.1]`.
- **Para una pantalla "siempre visible, sin acción trivial de cerrar" (ej. un aviso de bloqueo que reemplaza toda la pantalla), una pantalla dedicada de layout simple encaja mejor que forzar un componente de modal existente** (`ConfirmDialog`/Radix `AlertDialog` están diseñados alrededor de un `trigger` que abre/cierra el diálogo, no para un caso siempre-abierto sin disparador). Usado en `PendingApprovalNotice.tsx` (`[49.1]`), reutilizando el mismo fondo visual que `LoginPage.tsx` por ser ambas pantallas "fuera" del layout autenticado con `Sidebar`.
- **Cuando el contenido a mostrar depende del rol de `currentUserQuery.data` (`undefined` en el primer render, antes de que resuelva `GET /auth/me`), agregar un guard explícito `if (currentUserQuery.isPending) return null;` antes de decidir la rama** — de lo contrario, cualquier usuario (incluido un admin) ve un flash momentáneo de la vista "no admin" porque `isAdminOrAbove(undefined)` es `false`. Mismo patrón ya usado en `RoleRedirect.tsx`. Encontrado en `[50.6]` al reutilizar `RafflesPage.tsx` para mostrar contenido distinto a jugadores — el bug rompía un test preexistente, no se detectó por inspección manual.
- **Commit/push:** al momento de escribir esto, **`[50.8]`, `[50.7]`, `[50.6]`, `[50.5]`, `[50.4]`, `[50.3]`, `[50.2]`, `[50.1]`, `[49.1]`, `[48.2]`, `[48.1]`, `[47.2]`, `[47.1]`, `[46.2]`, `[46.1]`, `[45.2]`, `[45.1]`, `[44.1]`, `[42.2]`, `[42.1]`, `[41.2]`, `[41.1]`, `[40.2]`, `[40.1]`, `[39.2]`, `[39.1]` y `[38.1]` (código + `plan_de_trabajo.md`/`tareas_realizadas.md`/este archivo) siguen sin commitear**, junto con `[37.1]`, `[36.6]`-`[36.9]` y el rename del botón de donación — todo pendiente de turnos anteriores de esta misma sesión, nunca commiteado. `[36.1]`-`[36.5]`, `[43.1]`, la regeneración de `package-lock.json` (fix de Railway) y las Etapas 36-49 agregadas al plan sí estaban commiteados y pusheados antes de este turno (verificar con `git log`/`git status` antes de asumir — este repo se commitea también por fuera de la conversación con Claude entre turnos).
