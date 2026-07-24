## Próxima tarea: [10.4] Checklist final de despliegue en Railway

**Descripción (de `plan_de_trabajo.md`):** variables de entorno de producción (Google OAuth, Cloudinary, DB), dominio final, verificación de que el deploy automático desde `main` funciona.

**Verificación esperada:** deploy en Railway accesible públicamente, login con Google funcionando en producción, subida de imagen de evidencia llegando a Cloudinary desde el entorno productivo.

**Prueba unitaria:** no aplica.

**Definición de hecho de la Etapa 10** (se cierra con esta tarea, y con ella el plan completo de 10 etapas): aplicación desplegada en Railway, con dark/light funcional, vistas críticas usables en mobile, y checklist de producción completo.

### ⚠️ Acción externa pendiente de `[10.3]`, bloqueante para esta tarea

**El agente movió el `Dockerfile`/`.dockerignore`/`railway.json` de `backend/` a la raíz del repo** (`[10.3]`, para poder buildear frontend+backend en una sola imagen). El servicio de Railway sigue configurado con **Root Directory = `backend/`** — una configuración del dashboard de Railway que el agente no puede cambiar. **Antes de poder verificar cualquier cosa de esta tarea contra el deploy real, alguien con acceso al dashboard de Railway tiene que:**
1. Cambiar el Root Directory del servicio a la raíz del repositorio (vacío o `.`).
2. Confirmar que Railway detecta el `railway.json`/`Dockerfile` en la nueva ubicación.
3. Redeployar y revisar `railway logs --build` de punta a punta antes de asumir que funcionó (ver `.docs/errores_constantes/railway-backend-deploy-npm-ci-y-dist-main.md` — "no dar por resueltos estos bugs solo con verificación local").

Sin este paso, el deploy en Railway va a seguir corriendo la versión vieja (backend suelto, sin `/api`, sin servir el frontend) o va a fallar el build por no encontrar el Dockerfile — confirmar con el usuario en qué estado está esto antes de avanzar.

### Estado actual del proyecto

- **Variables de entorno ya identificadas a lo largo de la sesión** (ver `backend/.env`/`.env.example` como referencia de nombres, sin copiar valores reales): `DATABASE_URL` (ya debería estar en Railway desde `[0.4]`), `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL` (**en producción tiene que apuntar al dominio público de Railway, sin `/api` ya que `[10.3]` excluyó esa ruta del prefijo — y ese mismo valor hay que agregarlo como Authorized redirect URI en Google Cloud Console, dato ya documentado como incidente pasado en `errores_constantes`**), `JWT_SECRET`, `FRONTEND_URL` (con `[10.3]` unificando todo en un solo servicio, revisar si este valor debería pasar a ser el mismo dominio de Railway en vez de una URL de frontend separada — impacta el `redirect` que hace `AuthController.googleAuthCallback` después del login), `CLOUDINARY_CLOUD_NAME`/`CLOUDINARY_API_KEY`/`CLOUDINARY_API_SECRET`.
- **`VITE_API_URL` del frontend** (`frontend/.env`/`.env.example`) — en producción, con todo unificado bajo el mismo dominio (`[10.3]`), debería poder quedar **vacío** (mismo origen, `apiFetch` ya antepone `/api` internamente) en vez de apuntar a una URL de backend separada. Esto es una variable de **build-time** de Vite (`VITE_*` se inyecta en tiempo de build, no de runtime) — revisar cómo pasarla al build de Docker (`ARG`/`ENV` en el stage `frontend-build` del `Dockerfile` de la raíz) si hace falta un valor distinto al del `.env` local commiteado.
- **Bootstrap del primer admin en producción**: sigue sin automatizarse en ningún punto de la sesión (siempre se hizo manual por `psql`/Prisma Studio contra la DB local) — esta tarea es el momento de resolverlo para la DB de producción, ya sea documentando el procedimiento manual contra la DB de Railway o agregando algún mecanismo (seed, comando CLI) si el tiempo lo permite.
- **Dominio final**: Railway asigna uno por defecto (`*.up.railway.app`, ya usado en incidentes pasados: `backend-production-f7069.up.railway.app`) — confirmar si el plan espera un dominio custom o si el de Railway alcanza para el prototipo.
- Esta es la **última tarea del plan completo** (cierra Etapa 10 y las 10 etapas). Verificarla con el mismo rigor que toda tarea de infraestructura de esta sesión: no confiar en "el build no tiró error", confirmar `railway status` en `Online` + requests reales a la URL pública.

### Pendientes/dudas heredadas de etapas anteriores (relevantes para esta tarea)

- **Verificación visual real en navegador:** ninguna pantalla del proyecto se probó visualmente en un browser real en esta sesión (agente sin herramienta de browser) — el login con Google en producción y la subida de imagen a Cloudinary son verificaciones que, en última instancia, alguien tiene que confirmar visualmente/manualmente contra la URL pública real.
- **Regla de `agents.md` (deploy):** esta tarea ES la verificación de deploy final — no hay "chequeo secundario", es el objetivo completo de la tarea.
- **`psql` no está en el PATH de este entorno local:** para inspeccionar la DB de producción de Railway, usar `railway connect` o las credenciales de `railway variables` con un cliente disponible (no necesariamente el mismo truco de `node -e` + `pg` usado localmente, aunque serviría igual si hay conectividad).
- **Ver `.docs/errores_constantes/`** (incluida la actualización de `[10.3]`) antes de re-investigar cualquier fallo de deploy — ya hay 2 incidentes reales documentados con causas raíz específicas de este proyecto.
- **Pendiente de commit/push:** `[3.3]` a `[10.3]` quedan sin commitear al cierre de esta sesión — confirmar con el usuario antes de subir (regla de `agents.md`, autorización explícita cada vez). Solo `[2.3]`, el fix de CORS, `[3.1]` y `[3.2]` ya están subidos. **Dado que `[10.3]` cambia el Root Directory necesario en Railway, probablemente convenga coordinar el push con el cambio de configuración en el dashboard, no antes.**
