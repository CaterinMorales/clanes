## Próxima tarea: [0.2] Conexión a base de datos con Prisma

**Descripción (de `plan_de_trabajo.md`):** instalar Prisma en `backend/`, definir `schema.prisma` inicial (sin modelos todavía, solo datasource/generator) y conectar contra una instancia Postgres local (docker-compose o local install).

**Verificación esperada:** `npx prisma migrate dev` corre sin errores y crea la base vacía; `npx prisma studio` conecta y muestra la DB.

**Prueba unitaria:** no aplica (setup de infraestructura).

### Estado actual del proyecto (tras [0.1])

- `backend/`: proyecto NestJS recién generado con `@nestjs/cli new` (package manager npm), dependencias instaladas, ESLint (`eslint.config.mjs`) + Prettier (`.prettierrc`) ya configurados por el CLI. `.gitignore` agregado manualmente (no lo genera `nest new --skip-git`). Arranca con `npm run start:dev` en `http://localhost:3000`.
- `frontend/`: proyecto Vite + React + TypeScript (`npm create vite@latest -- --template react-ts`), dependencias instaladas. El template trae `oxlint` por defecto; se reemplazó por ESLint (`eslint.config.js`, flat config con `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `eslint-config-prettier`) + Prettier (`.prettierrc`, mismo estilo que backend: `singleQuote: true, trailingComma: "all"`). Scripts: `lint` (`eslint .`), `format` (`prettier --write .`). Arranca con `npm run dev` en `http://localhost:5173`.
- No hay todavía carpeta `docker` ni instancia de Postgres local configurada.
- No se ha tocado Railway todavía (eso es [0.4], tarea posterior).

### Decisiones relevantes de `desiciones.md` para [0.2]

- ORM: **Prisma** (definición de esquema, migraciones y acceso tipado).
- Base de datos: **PostgreSQL**, en producción como addon/plugin del proyecto Railway (no un servicio gestionado aparte) — pero esta tarea [0.2] es la conexión **local** de desarrollo, no la de Railway (eso es [0.4]).
- No hay decisión explícita documentada sobre si Postgres local se levanta con Docker Compose o instalación local; la tarea del plan deja ambas opciones abiertas ("docker-compose o local install"). Si el agente que continúe no tiene Docker disponible o el usuario prefiere otra vía, puede decidir libremente cuál usar, dado que no es una decisión ya tomada en `desiciones.md`.

### Pendientes/dudas a resolver antes de continuar

- Definir si se usa Docker Compose (recomendado para reproducibilidad) o instalación local de Postgres para el entorno de desarrollo — no está decidido, conviene confirmar con el usuario o proponerlo antes de ejecutar.
- Definir el nombre de la base de datos / usuario / password de desarrollo (no hay convención definida aún en la documentación).
