## Estado: hay tareas pendientes en `plan_de_trabajo.md` — próxima: `[33.2]`

Etapa 32 quedó **completa**. Etapa 33 está en curso: `[33.1]` ya está `[x]` Hecho. Queda `[33.2]` y luego la Etapa 34. Confirmado con `grep "\[ \] Pendiente" plan_de_trabajo.md` (2 resultados: `[33.2]`, `[34.1]`).

**Antes de arrancar, releer `plan_de_trabajo.md` — sección "Etapa 33" completa** — esto es solo un índice de estado.

### Próxima tarea a ejecutar: `[33.2]` Frontend — acción "Asociar a un barco" en la pantalla de reglas de donación

Puntos clave (detalle completo en el plan):

- **El endpoint ya existe y está probado:** `POST /donation-rules/:id/aplicar` (body `{ shipId }`), admin-only. Devuelve la `Donation` creada, o 404 (regla/barco inexistente) o 400 (ya aplicada a ese barco / el barco no cumple la condición) con mensajes explícitos listos para mostrar tal cual.
- **`DonationRulesPage.tsx`:** cada fila de la tabla de reglas gana una acción (ej. botón "Asociar a un barco") que abre un selector de barcos (reutilizar `GET /players`, ya usado en otras pantallas de esta etapa) y llama al endpoint. Confirmación previa vía `ConfirmDialog` (genera una obligación de pago real). Mostrar el error del backend tal cual en un `Alert` si se rechaza (duplicado o no calificado).
- **Tests:** nuevo caso en `DonationRulesPage.test.tsx` (la acción llama al endpoint con el `shipId` elegido; muestra el error del backend si el barco no califica o ya tiene la regla aplicada).
- **Verificación:** como admin, declarar un barco nuevo, ir a Reglas de donación, asociarle una regla existente que califica, y confirmar que aparece la donación pendiente en "Donaciones". Intentar asociar una regla ya aplicada al mismo barco y confirmar que se ve el error del backend.

Después sigue la **Etapa 34** (mover "pendientes de acción" de "Historial" a "Donaciones").

### Última tarea cerrada: `[33.1]` Backend — endpoint para aplicar una regla existente a un barco puntual

- **`donation-rules.service.ts#aplicarReglaABarco(reglaId, shipId)`:** valida regla/barco existentes, rechaza duplicados (`donationRuleId`+`shipId`), evalúa la condición reutilizando el mismo criterio que `[32.2]` (`cumpleCondicion` extraído como método compartido), genera la `Donation` y notifica al dueño del barco.
- **Endpoint:** `POST /donation-rules/:id/aplicar` (body `{ shipId }`), admin-only.
- **Verificado en vivo contra la base local real:** rechazo por no calificar (mensaje con el nivel exacto), rechazo por duplicado, y generación exitosa bajando temporalmente el nivel de un barco de prueba y confirmando la donación — todo revertido al finalizar.
- `docker build --no-cache -f Dockerfile .` exitoso. Suite backend 256/256, `tsc -b --force` limpio.
- Archivos tocados: `backend/src/donation-rules/{donation-rules.service.ts,donation-rules.controller.ts,donation-rules.service.spec.ts}`.
- **Sin commitear todavía** — ver nota de "Commit/push" al final.

### Resumen de Etapa 32 (completa, para referencia rápida)

- `[32.1]`: `Donation`/`Retorno` migrados de `userId` a `shipId` (migración con backfill, mismo patrón que la Etapa 23).
- `[32.2]`: `donation-rules.service.ts`/`fines.service.ts`/`returns.service.ts` evalúan y generan por barco, no por jugador; `GET /donations/me` expone el nombre del barco.
- `[32.3]`: `RequestDonationForm.tsx` deja elegir el barco cuando el jugador tiene 2+ cuentas.
- **Fix urgente fuera de orden** (entre `[32.1]` y `[32.2]`): `AdminDonationForm.tsx` estaba roto tras `[32.1]` (seguía enviando `userId`), corregido de inmediato.

### Resumen de Etapa 33 (en curso) y Etapa 34 (sin empezar)

- **Etapa 33** — un admin puede aplicar retroactivamente una regla de donación obligatoria ya existente a un barco declarado después de que la regla se creó. `[33.1]` endpoint (hecho), `[33.2]` UI en `DonationRulesPage.tsx` (pendiente).
- **Etapa 34** — una donación obligatoria recién generada no debe aparecer en "Mi historial de donaciones" hasta que el jugador suba evidencia o el admin la apruebe/rechace directamente; mientras tanto debe verse y poder actuarse desde "Donaciones". `[34.1]` mueve la sección "Pendientes" de `MyDonationsPage.tsx` a `DonationsPage.tsx` y filtra el historial.

### Pendientes/dudas heredadas (siguen relevantes, no bloquean nada puntual)

- **No todo botón sin clase debe migrarse automáticamente a `.btn-*`** — revisar primero si ya tiene un tratamiento visual bespoke intencional antes de forzar la clase genérica (visto en la Etapa 29 con el botón "Copiar TeamSpeak").
- **Selectores CSS tipo `.claseContenedora button` sin scope pueden pisar las clases `.btn-*`** por mayor especificidad — patrón recurrente en varias etapas (25, 28, 29).
- **Sin `ValidationPipe` global con `whitelist` en el backend**, cualquier endpoint que reenvíe un body de usuario no-admin hacia una función que también acepta campos admin-only corre riesgo de inyección de campos no declarados en el tipo TS (encontrado y corregido en `[28.1]`). Al escribir un endpoint nuevo, reconstruir explícitamente el payload con los campos permitidos.
- **Al implementar cascadas de borrado o checks de "registros asociados", revisar el schema actual, no solo el texto del plan** — puede haberse escrito antes de que una entidad nueva se agregara en una etapa posterior de la misma sesión.
- **Postgres no permite usar un valor de enum agregado con `ALTER TYPE ... ADD VALUE` dentro de la misma transacción en la que se agrega** — si una migración futura necesita agregar un valor de enum y usarlo en el mismo paso, partirla en dos migraciones separadas, como se hizo en `[31.1]`.
- **`Reflector.getAllAndOverride` prioriza la metadata del handler (método) sobre la de la clase** — patrón usado en `[31.2]`/`[31.4]` para sobreescribir un `@Roles(Role.ADMIN)` de clase en un endpoint puntual.
- **Cualquier comparación de rol en el frontend debe usar `isAdminOrAbove`/`isSuperAdmin` de `frontend/src/lib/roles.ts`, nunca `rol === 'ADMIN'` a mano.**
- **Cuando el backend cambia el contrato de un endpoint (ej. `userId` → `shipId`), revisar TODOS los formularios/pantallas frontend que lo consumen en la misma pasada, no solo el que se reportó como roto** — patrón repetido en la Etapa 32: `AdminDonationForm` se reportó roto tras `[32.1]`, pero `FinesPage`/`ReturnsPage` tenían el mismo problema latente sin reportar. Al tocar un contrato compartido, grepear todos los consumidores frontend antes de dar la tarea por cerrada.
- **Si la usuaria pide desplegar a producción (Railway):** las migraciones de la Etapa 23, `[31.1]` y `20260726171813_donation_retorno_by_ship` (`[32.1]`) tienen backfill pensado para datos reales pero **ninguna fue probada contra producción**, solo local. Recomendar backup antes de aplicar cualquiera en Railway.
- **Credenciales de Cloudinary inválidas en `backend/.env`** (`CLOUDINARY_API_KEY`) — detectado en `[17.2]`, sigue sin resolver (confirmado de nuevo en `[32.3]`: solo acepta imágenes reales, cualquier archivo de prueba no-imagen es rechazado por Cloudinary, no por el backend).
- **Bug de build local de backend:** si `npm run build` "termina bien" pero `backend/dist/` queda desactualizado, borrar `backend/tsconfig.build.tsbuildinfo` y `backend/tsconfig.tsbuildinfo` antes de reconstruir.
- **El typecheck de Docker (`tsc -b` en `frontend/Dockerfile`) es más estricto que `tsc --noEmit` suelto.**
- **Matar procesos locales por PID de forma confiable en este entorno:** usar `netstat -ano | grep :<puerto> | grep LISTENING` para obtener el PID real antes de `Stop-Process`, no confiar en `$!`.
- **Limitación de entorno: no hay navegador headless disponible.** Verificar siempre con tests de componente + revisión de código.
- **Docker Desktop en Windows y `--network host`:** no funciona como en Linux — mapear puerto explícito y usar `--add-host=host.docker.internal:host-gateway`. El `Dockerfile` está en la raíz del repo.
- **`docker run --env-file .env` no interpreta comillas:** pasar secretos sin comillas con `-e VAR=valor`.
- **Subir archivos con `curl -F` desde Git Bash en Windows:** usar rutas relativas (ej. `real.png` en el directorio actual), no absolutas estilo `/c/Users/...` — falla con exit code 26.
- **Docker Desktop / Postgres local:** `clanes-postgres` corriendo al cierre de esta sesión, con datos reales.
- **Servidores de desarrollo locales:** backend con `node dist/main.js` (puerto 3000) y frontend con Vite (puerto 5173). **`npm run start:dev` falla en este entorno.**
- **Generar un JWT de prueba sin pasar por Google:** `node -e` con `jsonwebtoken`, firmando `{ sub: '<userId>' }` con el `JWT_SECRET` real del entorno.
- **`psql` no está en el PATH del host, pero sí dentro del contenedor `clanes-postgres`:** usar `docker exec clanes-postgres psql -U clanes -d clanes -c "..."`.
- **Trabajo en curso fuera del plan (configuración de dominio):** migración DNS de `clanes.site` a Cloudflare — sin tocar en sesiones recientes.
- **Fixes puntuales fuera del orden del plan** (documentados en `tareas_realizadas.md`, sin ítem propio en `plan_de_trabajo.md`): ver historial completo ahí.
- **Análisis de mercado (no es una tarea del plan):** `.docs/analisis_agentes/comparativa_mercado.md`.
- **Commit/push:** verificado con `git log`/`git status` en este turno — **toda la Etapa 32 (`[32.1]` a `[32.3]`) ya está commiteada** (`9932a26`, `e53a5d5`, `52c0e3a`), commiteada por fuera de esta conversación entre turnos. **`[33.1]` de esta sesión (backend + tests) sigue sin commitear**, junto con las actualizaciones de `plan_de_trabajo.md`/`tareas_realizadas.md`/este archivo. **No asumir el estado de commits sin correr `git status`/`git log` primero.**
