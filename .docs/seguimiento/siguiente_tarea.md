## Estado: hay tareas pendientes en `plan_de_trabajo.md` — próxima: `[32.3]`

Etapa 32 ("Donaciones, multas y retornos por cuenta declarada, no por jugador") está casi cerrada. `[32.1]` y `[32.2]` ya están `[x]` Hecho. Queda `[32.3]`, pero **su alcance ya se redujo bastante** porque buena parte se adelantó como parte de `[32.2]` (ver abajo). Además siguen pendientes las Etapas 33 y 34 (agregadas en una sesión anterior, ver resumen más abajo). Confirmado con `grep "\[ \] Pendiente" plan_de_trabajo.md`.

**Antes de arrancar, releer `plan_de_trabajo.md` — sección "Etapa 32" completa** (especialmente la descripción de `[32.3]`, que fue editada para reflejar lo que ya se hizo) — esto es solo un índice de estado.

### Próxima tarea a ejecutar: `[32.3]` Frontend — lo que queda pendiente

**Ya hecho como parte de `[32.2]` (no repetir):** `AdminDonationForm.tsx` y `FinesPage.tsx` ya listan todos los barcos (sin dedupear) con etiqueta `"Nombre (ID de cuenta)"`; `ReturnsPage.tsx`/`ReturnRowForm.tsx` ya operan por `shipId` (una fila por barco); `MyDonationsPage.tsx` ya tiene columna "Barco" en sus 3 tablas.

**Lo que falta de verdad:**

- **`RequestDonationForm.tsx`** (autogestión del jugador, `POST /donations/request`): agregar un selector de barco (usando `GET /ships/me`, ya existente) que **solo se muestre si el jugador declaró más de una cuenta** — con una sola cuenta, el backend ya la infiere automáticamente (`donations.service.ts#resolveShipId`, de `[32.1]`) y no hace falta mostrar nada. Si el jugador tiene 2+ barcos y no envía `shipId`, el backend ya rechaza con "Debe indicar para qué barco es la donación." — hoy ese error se vería en el formulario sin ningún selector para resolverlo, así que sin este selector el flujo de un jugador con 2+ cuentas queda roto para donaciones voluntarias.
- **Tests:** nuevo caso en `RequestDonationForm.test.tsx` (el selector de barco aparece solo con 2+ barcos propios; con 1 solo barco no aparece nada).

**Verificación:** como jugador con 2 barcos, pedir una donación voluntaria y confirmar que puede elegir para cuál cuenta es; como jugador con 1 solo barco, confirmar que no ve ningún selector adicional.

Después sigue la **Etapa 33** (asociar retroactivamente una regla de donación a un barco nuevo — ahora que `[32.2]` ya evalúa por barco, esta etapa tiene base sólida para implementarse) y la **Etapa 34** (mover "pendientes de acción" de "Historial" a "Donaciones").

### Última tarea cerrada: `[32.2]` Backend — donaciones obligatorias, multas y retornos por barco, no por jugador

- **`donation-rules.service.ts`:** evalúa cada barco de forma independiente (ya no el máximo entre los barcos del jugador) y genera una donación por cada barco calificado — un jugador con 2 barcos que califican recibe 2 donaciones, no 1.
- **`fines.service.ts`:** `CreateFineInput.userIds` → `shipIds`; "para todos" ahora es "todos los barcos de jugadores aprobados", no "todos los jugadores".
- **`returns.service.ts#findSummary`:** una fila por barco de verdad (antes: una fila por jugador, mezclando sus barcos). Esto corrige el "restante" para jugadores con 2+ cuentas con historiales distintos.
- **Corrección clave detectada antes de implementar:** `GET /donations/me` no exponía el nombre del barco — se agregó (`barco`/`idCuenta`), sin lo cual generar 2 donaciones por barco hubiera sido peor que el bug original (2 filas idénticas sin poder distinguirlas).
- **Frontend actualizado en la misma pasada** (para no romper `FinesPage`/`ReturnsPage`, mismo patrón que el fix urgente de `AdminDonationForm` tras `[32.1]`): ambas pantallas ya operan por `shipId`; `MyDonationsPage` ya muestra el barco.
- **Verificado en vivo contra datos reales:** regla que califica ambos barcos del jugador de prueba → 2 donaciones distinguibles por barco; multa "para todos" → 3 multas (una por barco, no por jugador); resumen de retornos → 2 filas separadas para el jugador de 2 barcos, cada una con su restante correcto. Todo revertido al finalizar.
- `docker build --no-cache -f Dockerfile .` exitoso. Suite backend 250/250, suite frontend 78/78, `tsc -b --force`/`npm run build` limpios en ambos paquetes.
- Archivos tocados: ver detalle completo en `tareas_realizadas.md`.
- **Sin commitear todavía** — ver nota de "Commit/push" al final.

### Resumen de las Etapas 33 y 34 (agregadas en una sesión anterior, siguen sin implementar)

- **Etapa 33** — un admin puede aplicar retroactivamente una regla de donación obligatoria ya existente a un barco declarado después de que la regla se creó. `[33.1]` endpoint `POST /donation-rules/:id/aplicar`, `[33.2]` acción en `DonationRulesPage.tsx`. **Ya no depende de nada pendiente** — `[32.2]` (evaluación por barco) ya está hecha, así que esta etapa tiene base sólida para implementarse en cualquier momento.
- **Etapa 34** — una donación obligatoria recién generada no debe aparecer en "Mi historial de donaciones" hasta que el jugador suba evidencia o el admin la apruebe/rechace directamente; mientras tanto debe verse y poder actuarse desde "Donaciones". `[34.1]` mueve la sección "Pendientes" de `MyDonationsPage.tsx` a `DonationsPage.tsx` y filtra el historial (la columna "Barco" que ya se agregó en `[32.2]` viaja con ese componente). Independiente de la 32/33.

### Fix puntual urgente (fuera de orden, entre `[32.1]` y `[32.2]`): `AdminDonationForm.tsx` listaba un solo barco por jugador y además estaba roto

- Tras cerrar `[32.1]`, la usuaria reportó que el selector de `AdminDonationForm.tsx` seguía mostrando un solo barco por jugador. Ese formulario era la porción de `[32.3]` (frontend) que todavía no se había implementado — seguía dedupeando por `userId` y enviando `userId` a un backend que desde `[32.1]` espera `shipId`, así que además de mostrar mal los barcos, la creación de donaciones desde esa pantalla estaba directamente rota.
- Se corrigió de inmediato: `AdminDonationForm.tsx` lista todos los barcos por `shipId`, etiqueta `"Nombre (ID de cuenta)"`. Test nuevo `AdminDonationForm.test.tsx`.
- Ya integrado y verificado, ver `tareas_realizadas.md` para el detalle completo.

### Pendientes/dudas heredadas (siguen relevantes, no bloquean nada puntual)

- **No todo botón sin clase debe migrarse automáticamente a `.btn-*`** — revisar primero si ya tiene un tratamiento visual bespoke intencional antes de forzar la clase genérica (visto en la Etapa 29 con el botón "Copiar TeamSpeak").
- **Selectores CSS tipo `.claseContenedora button` sin scope pueden pisar las clases `.btn-*`** por mayor especificidad — patrón recurrente en varias etapas (25, 28, 29).
- **Sin `ValidationPipe` global con `whitelist` en el backend**, cualquier endpoint que reenvíe un body de usuario no-admin hacia una función que también acepta campos admin-only corre riesgo de inyección de campos no declarados en el tipo TS (encontrado y corregido en `[28.1]`). Al escribir un endpoint nuevo, reconstruir explícitamente el payload con los campos permitidos.
- **Al implementar cascadas de borrado o checks de "registros asociados", revisar el schema actual, no solo el texto del plan** — puede haberse escrito antes de que una entidad nueva se agregara en una etapa posterior de la misma sesión (visto en `[27.1]` y `[28.1]` con `DesignWinClaim`).
- **Postgres no permite usar un valor de enum agregado con `ALTER TYPE ... ADD VALUE` dentro de la misma transacción en la que se agrega** — si una migración futura necesita agregar un valor de enum y usarlo en el mismo paso, partirla en dos migraciones separadas, como se hizo en `[31.1]`.
- **`Reflector.getAllAndOverride` prioriza la metadata del handler (método) sobre la de la clase** — patrón usado en `[31.2]`/`[31.4]` para sobreescribir un `@Roles(Role.ADMIN)` de clase en un endpoint puntual.
- **Cualquier comparación de rol en el frontend debe usar `isAdminOrAbove`/`isSuperAdmin` de `frontend/src/lib/roles.ts`, nunca `rol === 'ADMIN'` a mano.**
- **Cuando el backend cambia el contrato de un endpoint (ej. `userId` → `shipId`), revisar TODOS los formularios/pantallas frontend que lo consumen en la misma pasada, no solo el que se reportó como roto** — patrón repetido en esta sesión: `AdminDonationForm` se reportó roto tras `[32.1]`, pero `FinesPage`/`ReturnsPage` tenían exactamente el mismo problema latente y no se habían reportado todavía. Al tocar un contrato compartido (`Donation`/`Retorno`), grepear todos los consumidores frontend antes de dar la tarea por cerrada.
- **Si la usuaria pide desplegar a producción (Railway):** las migraciones de la Etapa 23, `[31.1]` y `20260726171813_donation_retorno_by_ship` (`[32.1]`) tienen backfill pensado para datos reales pero **ninguna fue probada contra producción**, solo local. Recomendar backup antes de aplicar cualquiera en Railway.
- **Credenciales de Cloudinary inválidas en `backend/.env`** (`CLOUDINARY_API_KEY`) — detectado en `[17.2]`, sigue sin resolver.
- **Bug de build local de backend:** si `npm run build` "termina bien" pero `backend/dist/` queda desactualizado, borrar `backend/tsconfig.build.tsbuildinfo` y `backend/tsconfig.tsbuildinfo` antes de reconstruir.
- **El typecheck de Docker (`tsc -b` en `frontend/Dockerfile`) es más estricto que `tsc --noEmit` suelto.**
- **Matar procesos locales por PID de forma confiable en este entorno:** usar `netstat -ano | grep :<puerto> | grep LISTENING` para obtener el PID real antes de `Stop-Process`, no confiar en `$!`.
- **Limitación de entorno: no hay navegador headless disponible.** Verificar siempre con tests de componente + revisión de código.
- **Docker Desktop en Windows y `--network host`:** no funciona como en Linux — mapear puerto explícito y usar `--add-host=host.docker.internal:host-gateway`. El `Dockerfile` está en la raíz del repo.
- **`docker run --env-file .env` no interpreta comillas:** pasar secretos sin comillas con `-e VAR=valor`.
- **Docker Desktop / Postgres local:** `clanes-postgres` corriendo al cierre de esta sesión, con datos reales.
- **Servidores de desarrollo locales:** backend con `node dist/main.js` (puerto 3000) y frontend con Vite (puerto 5173). **`npm run start:dev` falla en este entorno.**
- **Generar un JWT de prueba sin pasar por Google:** `node -e` con `jsonwebtoken`, firmando `{ sub: '<userId>' }` con el `JWT_SECRET` real del entorno.
- **`psql` no está en el PATH del host, pero sí dentro del contenedor `clanes-postgres`:** usar `docker exec clanes-postgres psql -U clanes -d clanes -c "..."`.
- **Trabajo en curso fuera del plan (configuración de dominio):** migración DNS de `clanes.site` a Cloudflare — sin tocar en sesiones recientes.
- **Fixes puntuales fuera del orden del plan** (documentados en `tareas_realizadas.md`, sin ítem propio en `plan_de_trabajo.md`): ver historial completo ahí.
- **Análisis de mercado (no es una tarea del plan):** `.docs/analisis_agentes/comparativa_mercado.md`.
- **Commit/push:** al momento de escribir esto, **`[32.2]` y el fix urgente de `AdminDonationForm` (turno anterior) siguen sin commitear**, junto con las actualizaciones de `plan_de_trabajo.md`/`tareas_realizadas.md`/este archivo. `[32.1]` y todo lo anterior ya está commiteado (verificado con `git log`). **No asumir el estado de commits sin correr `git status`/`git log` primero** — este repo se commitea también por fuera de la conversación con Claude entre turnos.
