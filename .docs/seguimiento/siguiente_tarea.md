## Próxima tarea: [1.2] Login con Google (Passport + JWT)

**Descripción (de `plan_de_trabajo.md`):** implementar `AuthModule` con `passport-google-oauth20`, endpoint de callback que crea o recupera el `User` (estado `pendiente` por defecto en su primer login) y devuelve un JWT.

**Verificación esperada:** al loguearse por primera vez con una cuenta Google de prueba, se crea el usuario en DB con estado `pendiente`; en logins subsiguientes no se duplica.

**Prueba unitaria:** `auth.service.spec.ts` — crea usuario nuevo si no existe, retorna el existente si ya está, asigna estado `pendiente` en la creación.

### Estado actual del proyecto (tras [1.1])

- Modelo `User` ya existe en `backend/prisma/schema.prisma` (`id`, `email`, `nombre`, `googleId`, `rol` enum `Role` default `JUGADOR`, `estado` enum `UserStatus` default `PENDIENTE`, timestamps). Migración `20260723154838_init_user` aplicada en el Postgres local. Prisma Client generado en `backend/generated/prisma`.
- **Todavía no existe ningún `PrismaService`/integración de Prisma Client dentro de NestJS** — hasta ahora solo se usó la CLI de Prisma directamente. Esta tarea [1.2] es la primera que necesita consultar/escribir `User` desde código, así que va a requerir crear ese servicio.
- Según la skill `backend/.agents/skills/prisma-database-setup/references/prisma-client-setup.md`, el workflow estándar de Prisma 7 para SQL usa un **driver adapter**: instalar `@prisma/adapter-pg` + `pg`, e instanciar `PrismaClient` así:
  ```typescript
  import { PrismaClient } from '../generated/prisma'
  import { PrismaPg } from '@prisma/adapter-pg'
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
  const prisma = new PrismaClient({ adapter })
  ```
  Import path real en este proyecto: el generator apunta a `../generated/prisma` (no `../generated` a secas), ajustar el import en consecuencia. Mantener una única instancia de `PrismaClient` por proceso (service `@Global` o similar patrón estándar de NestJS con `onModuleInit`/`onModuleDestroy`).
- Etapa 0 completa: Postgres local (Docker Compose) y Railway (deploy backend funcionando) ambos operativos.

### Decisiones relevantes de `desiciones.md` para [1.2]

- **Autenticación exclusiva vía Google** (Passport + Google OAuth2 + JWT), sin usuario/contraseña propio — no hay pantalla de registro manual.
- **JWT sin estado** (no se almacenan sesiones en el servidor) — coherente con el stack ya elegido (`Passport + Google OAuth2 + JWT` en la tabla de tecnologías).
- El primer login de un usuario nuevo debe crear el `User` en estado `PENDIENTE` (coincide con el enum ya creado en [1.1]); logins subsiguientes deben recuperar el mismo usuario por `googleId`, no duplicarlo.

### Pendientes/dudas a resolver antes de continuar — **bloqueo real**

- **Esta tarea requiere credenciales de Google OAuth2** (Client ID + Client Secret) creadas en Google Cloud Console, que el agente no puede generar por su cuenta. Antes de implementar el `AuthModule`, hay que:
  1. Confirmar con el usuario si ya tiene un proyecto de Google Cloud / credenciales OAuth2 creadas, o si hay que crearlas primero (paso manual del usuario en la consola de Google).
  2. Definir la URL de callback autorizada (local: algo como `http://localhost:3000/auth/google/callback`; producción: `https://backend-production-f7069.up.railway.app/auth/google/callback`).
  3. Una vez obtenidas, las credenciales van como variables de entorno (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, y un secreto para firmar JWT, `JWT_SECRET`) tanto en `backend/.env` (local) como en las variables del servicio `backend` en Railway (`railway variable set`).
- Puede implementarse en paralelo el `PrismaService` (no depende de Google) para no bloquear todo el trabajo mientras se consiguen las credenciales.
