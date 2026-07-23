## Próxima tarea: [0.4] Proyecto Railway + plugin Postgres

**Descripción (de `plan_de_trabajo.md`):** crear el proyecto en Railway, agregar el addon de PostgreSQL, configurar variables de entorno (`DATABASE_URL`, etc.) y conectar el repo de GitHub para deploy automático.

**Verificación esperada:** un primer deploy manual del backend "hello world" responde correctamente en la URL pública de Railway.

**Prueba unitaria:** no aplica.

**Definición de hecho de la Etapa 0** (una vez completada esta tarea): ambos proyectos corren localmente, Prisma conecta a Postgres, Jest corre en ambos paquetes, y existe un deploy inicial funcionando en Railway. Con [0.4] se cierra la Etapa 0 completa.

### Estado actual del proyecto (tras [0.1], [0.2] y [0.3])

- `backend/`: NestJS con ESLint + Prettier + Jest funcionando (`npm run start:dev` en `http://localhost:3000`, `npm run test` en verde). Prisma instalado y conectado a Postgres local (`prisma/schema.prisma` sin modelos todavía).
- `frontend/`: Vite + React + TS con ESLint + Prettier + Vitest + Testing Library funcionando (`npm run dev` en `http://localhost:5173`, `npm run test` en verde).
- **Base de datos local:** Postgres vía Docker Compose (`docker-compose.yml` en la raíz, servicio `clanes-postgres`, DB/usuario/password `clanes`/`clanes`/`clanes_dev`, puerto 5432). Se levanta con `docker compose up -d` desde la raíz.
- Etapa 0 completa salvo esta última tarea [0.4], que es la única que toca infraestructura **externa** (Railway) en vez de local.
- El grafo de conocimiento (`codebase-memory-mcp`) tiene una UI de visualización en vivo aparte del binario que usa Claude Code: `C:\Users\Windows\AppData\Local\codebase-memory-mcp-ui\codebase-memory-mcp.exe --ui=true --port=9749`, se levanta a mano en una terminal y se accede en `http://127.0.0.1:9749`. No es parte del producto, es herramienta de apoyo al desarrollo.
- Para tareas de Prisma, consultar primero `backend/.agents/skills/` (regla agregada en `agents.md`).

### Decisiones relevantes de `desiciones.md` para [0.4]

- **Un solo servicio en Railway**: NestJS sirve tanto la API como el build estático del frontend (vía `@nestjs/serve-static`) — pero ese build unificado es la tarea [10.3], **posterior**. Para [0.4] alcanza con desplegar el backend "hello world" tal cual está ahora (aún no sirve el frontend).
- **PostgreSQL como addon/plugin dentro del mismo proyecto Railway**, no como servicio gestionado aparte.
- **Costo mínimo por sobre escalabilidad**: usar el plan gratuito/más económico de Railway.
- Variables de entorno de producción (Google OAuth, Cloudinary) todavía no aplican en esta tarea — esas se configuran en etapas posteriores (Etapa 1 y 3). Para [0.4] la variable relevante es `DATABASE_URL` del addon de Postgres de Railway.

### Pendientes/dudas a resolver antes de continuar — **bloqueo real**

- **Esta tarea requiere una cuenta de Railway y credenciales/acceso que el agente no tiene por su cuenta.** No se puede ejecutar de forma autónoma como las tareas anteriores (todas eran 100% locales). El agente que continúe debe:
  1. Confirmar con el usuario si ya tiene una cuenta de Railway creada, o si hay que crearla primero (fuera del alcance de un agente de código).
  2. Preguntar si el usuario prefiere hacer la creación del proyecto/addon manualmente desde el dashboard de Railway (más simple, sin CLI) o vía Railway CLI (`railway login`, `railway init`, etc., que requiere autenticación interactiva del usuario).
  3. Conectar el repositorio de GitHub a Railway para deploy automático requiere que el repo ya esté en GitHub — **verificar primero si `clanes` tiene un remoto de GitHub configurado** (al momento de escribir esto, no se ha confirmado; el repo es local con `main` como única rama).
- No proceder a ejecutar comandos de Railway CLI ni a crear recursos de facturación sin que el usuario esté presente y confirme cada paso, dado que implica una cuenta externa y potencial costo.
