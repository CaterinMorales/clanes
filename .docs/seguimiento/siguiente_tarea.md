## Estado: hay tareas pendientes en `plan_de_trabajo.md` — próxima: `[34.1]`

Etapas 32 y 33 quedaron **completas**. Solo queda la Etapa 34 (una única sub-tarea). Confirmado con `grep "\[ \] Pendiente" plan_de_trabajo.md` (1 resultado: `[34.1]`).

**Antes de arrancar, releer `plan_de_trabajo.md` — sección "Etapa 34" completa** (tiene el diseño ya decidido) — esto es solo un índice de estado.

### Próxima tarea a ejecutar: `[34.1]` Frontend — mover "pendientes de acción" de "Historial" a "Donaciones", y filtrar el historial

Puntos clave (detalle completo en el plan):

- **Objetivo:** una donación obligatoria recién generada no debe aparecer en "Mi historial de donaciones" (`/mis-donaciones`, `MyDonationsPage.tsx`) hasta que el jugador suba evidencia o un admin la apruebe/rechace directamente. Mientras tanto, debe verse y poder actuarse desde "Donaciones" (`/donaciones`, `DonationsPage.tsx`), donde hoy un jugador (no admin) solo ve el formulario `RequestDonationForm` sin ningún listado de "lo que le falta pagar".
- **Extraer** la tabla "Pendientes" de `MyDonationsPage.tsx` (con su control de subir evidencia, y con la columna "Barco" agregada en `[32.2]`/`[32.3]`) a un componente reutilizable, montado en `DonationsPage.tsx` para el rol jugador (junto a `RequestDonationForm`, análogo a como `PendingDonationsReview`/`DonationsList` se montan solo para admin en esa misma página).
- **`MyDonationsPage.tsx`** filtra su listado para excluir donaciones `PENDIENTE` sin `evidenciaUrl` — solo muestra ahí las que ya tienen evidencia cargada (aunque sigan `PENDIENTE`, esperando revisión del admin) o que ya están `APROBADA`/`RECHAZADA`.
- **Sin cambios de backend necesarios en principio** — `GET /donations/me` ya devuelve `evidenciaUrl`/`estado`, alcanza con filtrar en el frontend.
- **Tests:** actualizar `MyDonationsPage.test.tsx` (una donación `PENDIENTE` sin evidencia no aparece en ninguna sección; una `PENDIENTE` con evidencia sí aparece en "Pendientes") y nuevo caso donde corresponda en `DonationsPage.test.tsx`/el componente extraído (un jugador ve sus donaciones pendientes de acción y puede subir evidencia desde ahí).
- **Verificación:** como jugador, generar (vía regla o multa) una donación obligatoria y confirmar que **no** aparece en "Mi historial de donaciones" pero sí en "Donaciones", con el control para subir evidencia. Subir la evidencia y confirmar que a partir de ahí sí aparece también en el historial. Aprobarla como admin y confirmar que sigue apareciendo en el historial, ahora en "Ya aprobadas".

Con esto se completaría todo el trabajo pendiente conocido hasta el momento (no hay ninguna Etapa 35 propuesta todavía).

### Última tarea cerrada: `[33.2]` Acción "Asociar a un barco" en la pantalla de reglas de donación — cierra Etapa 33

- **`DonationRulesPage.tsx`:** cada fila de la tabla de reglas gana un selector de barco + botón "Asociar" (con `ConfirmDialog`), que llama a `POST /donation-rules/:id/aplicar` (ya existente desde `[33.1]`). Éxito refresca la tabla (contador "Generadas" actualizado) y muestra un `Alert`; error muestra el mensaje del backend tal cual.
- Suite frontend 84/84, `tsc -b --force`/`npm run build` limpios. Sin cambios de backend, no aplicó el gate de Docker (el endpoint ya se había verificado en vivo en `[33.1]`).
- **Etapa 33 completa** (`[33.1]` + `[33.2]`).
- Archivos tocados: `frontend/src/features/donationRules/api.ts`, `frontend/src/pages/DonationRulesPage/{DonationRulesPage.tsx,DonationRulesPage.module.scss,DonationRulesPage.test.tsx}`.
- **Sin commitear todavía** — ver nota de "Commit/push" al final.

### Resumen de Etapas 32 y 33 (completas, para referencia rápida)

- **Etapa 32:** `[32.1]` `Donation`/`Retorno` migrados a `shipId`. `[32.2]` evaluación/generación por barco en reglas/multas/retornos. `[32.3]` selector de barco en `RequestDonationForm.tsx`.
- **Etapa 33:** `[33.1]` endpoint para aplicar retroactivamente una regla a un barco. `[33.2]` UI en `DonationRulesPage.tsx`.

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
- **Commit/push:** verificado con `git log`/`git status` en este turno — **la Etapa 32 completa y `[33.1]` ya están commiteados** (`9932a26`, `e53a5d5`, `52c0e3a`, `2c0a3ec`), commiteados por fuera de esta conversación entre turnos. **`[33.2]` de esta sesión (frontend + tests) sigue sin commitear**, junto con las actualizaciones de `plan_de_trabajo.md`/`tareas_realizadas.md`/este archivo. **No asumir el estado de commits sin correr `git status`/`git log` primero.**
