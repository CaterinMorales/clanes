## Continuar: [1.2] Login con Google (Passport + JWT) — EN PROGRESO, no completada

**Descripción (de `plan_de_trabajo.md`):** implementar `AuthModule` con `passport-google-oauth20`, endpoint de callback que crea o recupera el `User` (estado `pendiente` por defecto en su primer login) y devuelve un JWT.

**Verificación esperada:** al loguearse por primera vez con una cuenta Google de prueba, se crea el usuario en DB con estado `pendiente`; en logins subsiguientes no se duplica.

**Prueba unitaria:** `auth.service.spec.ts` — ✅ ya escrita y en verde (3 casos: crea nuevo en PENDIENTE, retorna existente sin duplicar, firma JWT).

### Qué está hecho

- `backend/src/prisma/prisma.service.ts` + `prisma.module.ts` (global): instancia única de `PrismaClient` con el driver adapter `@prisma/adapter-pg`, `onModuleInit`/`onModuleDestroy` para conectar/desconectar.
- `backend/src/auth/auth.service.ts`: `validateGoogleUser(profile)` (busca por `googleId`, crea si no existe con estado `PENDIENTE` por default del schema) y `login(user)` (firma JWT con `sub/email/rol/estado`).
- `backend/src/auth/strategies/google.strategy.ts`: `PassportStrategy(Strategy, 'google')` leyendo `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`/`GOOGLE_CALLBACK_URL` de `process.env`.
- `backend/src/auth/auth.controller.ts`: `GET /auth/google` (redirige a Google) y `GET /auth/google/callback` (llama a `authService.login(req.user)`).
- `backend/src/auth/auth.module.ts` registrado en `AppModule` junto a `PrismaModule`.
- `main.ts` ahora carga `.env` con `import 'dotenv/config'` (antes no se cargaba en runtime, solo la CLI de Prisma lo hacía vía `prisma.config.ts`).
- Todo verificado: `npm run test` (4/4 verde), `npm run build` sin errores, `npm run start:dev` bootea y mapea las rutas correctamente.

### Qué falta — único bloqueo real

**Credenciales OAuth2 de Google Cloud Console.** El usuario confirmó que todavía no las tiene creadas. Sin esto no se puede hacer la verificación manual real (loguearse con una cuenta de Google de verdad y confirmar en DB). Pasos para desbloquear, a coordinar con el usuario:

1. Crear un proyecto en [Google Cloud Console](https://console.cloud.google.com/) (o usar uno existente).
2. Configurar la pantalla de consentimiento OAuth (tipo "External" para pruebas, o "Internal" si aplica).
3. Crear credenciales OAuth 2.0 Client ID de tipo "Web application", con estas Authorized redirect URIs:
   - Local: `http://localhost:3000/auth/google/callback`
   - Producción (Railway): `https://backend-production-f7069.up.railway.app/auth/google/callback`
4. Copiar el Client ID y Client Secret resultantes.
5. Configurarlos:
   - Local: reemplazar los placeholders en `backend/.env` (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`) y generar un `JWT_SECRET` real (ej. `openssl rand -hex 32`), no dejar `dev-only-change-me`.
   - Producción: `railway variable set 'GOOGLE_CLIENT_ID=...' --service backend`, ídem `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL=https://backend-production-f7069.up.railway.app/auth/google/callback`, y `JWT_SECRET` (un valor distinto al de local, generado aparte).
6. Con las credenciales reales, hacer la verificación manual: abrir `http://localhost:3000/auth/google` en el navegador, loguearse con una cuenta de Google de prueba, confirmar que el callback devuelve un JWT y que en la DB (`prisma studio` o `psql`) aparece el `User` nuevo con `estado = PENDIENTE`. Repetir el login y confirmar que NO se duplica (mismo `id`).
7. Recién ahí marcar `[1.2]` como `[x] Completada` en `plan_de_trabajo.md`.

### Notas técnicas no obvias (para no volver a perder tiempo)

- **Prisma 7 `prisma-client` generator emite ESM por defecto** (usa `import.meta.url`), lo cual rompe Jest/ts-jest (CommonJS). Fix: agregar `moduleFormat = "cjs"` al bloque `generator client` en `schema.prisma` y correr `npx prisma generate` de nuevo.
- **Aun en CJS, los archivos generados se importan entre sí con extensión `.js` explícita** apuntando a archivos `.ts` reales (convención de resolución NodeNext). Jest no lo resuelve solo — hace falta `moduleNameMapper: { "^(\\.{1,2}/.*)\\.js$": "$1" }` en la config de Jest (ya agregado en `backend/package.json`). Si en el futuro se rompe algo con "Cannot find module './xxx.js'" en un test, es este mismo patrón.
- El import real del client generado es `'../../generated/prisma/client'` (con `/client` al final), no `'../../generated/prisma'` a secas — el output no tiene un `index.ts`/`package.json` de barril.

### Decisiones relevantes de `desiciones.md`

- Autenticación exclusiva vía Google, JWT sin estado (sin sesiones server-side) — ya reflejado en el código actual.
- Nada de esto afecta al resto de la Etapa 1 ([1.3] Guards, [1.4] Aprobación de ingreso), que si se quiere, se puede empezar a diseñar en paralelo, pero probablemente convenga resolver primero el bloqueo de credenciales para no acumular más trabajo no verificado.
