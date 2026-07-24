# Deploy del backend en Railway: errores que ya se repitieron más de una vez

Estos errores aparecieron por primera vez en la tarea **[0.4] Proyecto Railway + plugin Postgres** (ver `seguimiento/tareas_realizadas.md`) y **volvieron a aparecer** en el deploy posterior a **[2.1] Modelo `Ship` en Prisma**, con el mismo síntoma exacto. Documentado acá para no perder tiempo re-diagnosticando la próxima vez.

**Resumen para el futuro:** si el deploy de `backend` crashea con `Cannot find module '.../internal/class.ts'` o `Cannot find module '/app/dist/main'`, ir directo a la sección "Error 2" de este documento. La causa es el `rootDir` de TypeScript, pero **el fix de `rootDir` explícito por sí solo no alcanza** — se comprobó que el bug de extensión (`.ts` en vez de `.js`) puede aparecer en la infraestructura de build de Railway aunque en local (misma imagen base, mismo `package-lock.json`, `docker build --no-cache`) compile perfecto. Por eso además hay un **script de seguridad post-build** (`backend/scripts/fix-prisma-dist-extensions.js`, enganchado en `npm run build`) que corrige cualquier `.ts` colado en el `dist/generated/prisma/` compilado, sin importar la causa exacta. Si este error reaparece, lo primero es confirmar que ese script sigue en el pipeline de build (`package.json` → `"build": "nest build && node scripts/fix-prisma-dist-extensions.js"`) antes de re-investigar desde cero.

**Nota:** si después de arreglar el build el servicio sigue en `Crashed`, revisar también `railway variables` — puede ser simplemente que falten variables de entorno en el servicio de Railway (`JWT_SECRET`, `GOOGLE_CLIENT_ID`/`SECRET`, `GOOGLE_CALLBACK_URL`, `FRONTEND_URL`), que no tiene nada que ver con el build. Esto pasó en este mismo incidente: una vez resuelto el bug de compilación, el server seguía crasheando porque solo `DATABASE_URL` estaba seteada en Railway. `GOOGLE_CALLBACK_URL` en producción tiene que apuntar al dominio público de Railway (no a `localhost`), y ese mismo valor hay que agregarlo a mano como Authorized redirect URI en Google Cloud Console.

Cómo diagnosticar rápido cuando el deploy de `backend` en Railway falla:

```bash
railway status                                    # ver si es "Deploy failed" (build) o "Crashed" (runtime)
railway deployment list                           # ver el ID del deployment más reciente
railway logs --build <deployment-id> --lines 200   # logs de build (npm ci, npm run build, etc.)
railway logs --latest --lines 100                  # logs de runtime del deployment más reciente (incluso si falló)
```

---

## Error 1: `npm ci` falla — "Missing: @emnapi/core, @emnapi/runtime from lock file"

### Síntoma en `railway logs --build`

```
npm error `npm ci` can only install packages when your package.json and package-lock.json
npm error or npm-shrinkwrap.json are in sync. Please update your lock file with `npm install`
npm error before continuing.
npm error
npm error Missing: @emnapi/core@X.X.X from lock file
npm error Missing: @emnapi/runtime@X.X.X from lock file
```

### Causa raíz

`backend/package-lock.json` se generó corriendo `npm install` **en Windows**. Algunas dependencias (transitivas de paquetes con binarios nativos/optional deps por plataforma) solo agregan las entradas del lockfile correspondientes a Linux cuando el `npm install` se corre **en un entorno Linux** — en Windows, npm no resuelve ni escribe esas entradas opcionales. El contenedor de build de Railway (`node:22-slim`, Linux) corre `npm ci`, que es estricto: si el lockfile no tiene exactamente las entradas que el `package.json` requiere para esa plataforma, falla en vez de instalar igual.

**Importante:** este error puede reaparecer sin que nadie haya tocado `package.json` — cualquier `npm install` posterior corrido en Windows local vuelve a sobrescribir `package-lock.json` y borra las entradas de Linux otra vez, aunque el archivo ya estuviera arreglado.

### Solución

Regenerar el lockfile **desde un contenedor Linux**, nunca con `npm install` en Windows:

```bash
# Desde backend/, con Docker Desktop corriendo
docker run --rm -v "//c/ruta/al/repo/backend:/app" -w /app node:22-slim npm install
```

(En Git Bash con Docker Desktop en Windows, hay que anteponer `MSYS_NO_PATHCONV=1` al comando o usar `//c/...` en la ruta del volumen — si no, Git Bash traduce mal la ruta del `-v`.)

Verificar que quedó bien **antes de commitear**, simulando exactamente lo que hace el Dockerfile de producción:

```bash
docker run --rm -v "//c/ruta/al/repo/backend:/app" -w /app node:22-slim sh -c "rm -rf node_modules generated src/generated && npm ci --omit=dev"
```

Si esto corre sin el error de `EUSAGE`/`Missing: ...`, el lockfile está bien.

### Regla para no repetir esto

- Después de arreglar el lockfile con el contenedor Linux, **para reinstalar localmente en Windows usar `npm ci`, nunca `npm install`**. `npm ci` no reescribe `package-lock.json`; `npm install` sí, y puede volver a romperlo.
- Si hace falta agregar/actualizar una dependencia real (eso sí requiere `npm install`), correrlo, y después re-verificar con el contenedor Linux (`npm ci --omit=dev`) antes de pushear, por si el `npm install` en Windows volvió a tocar las entradas de plataforma.

---

## Error 2: el contenedor arranca y crashea con `Cannot find module '/app/dist/main'`

### Síntoma en `railway logs --latest` (runtime, no build)

```
node:internal/modules/cjs/loader:1433
  throw err;
Error: Cannot find module '/app/dist/main'
    ...
    code: 'MODULE_NOT_FOUND',
```

El build (`npm run build` dentro del Dockerfile) puede terminar **sin ningún error visible** — el problema es que no generó `dist/main.js` en la raíz de `dist/`, que es lo que pide el `CMD ["node", "dist/main"]` del Dockerfile.

### Causa raíz (dos variantes distintas, ambas vistas ya)

**Variante A — rootDir mal inferido por TypeScript** (causa original en [0.4], y la que reapareció después de [1.4]/[2.1]):

`tsc` infiere el `rootDir` del build como el ancestro común de **todos los archivos que termina compilando**, no solo los que matchean `include`. Si algún archivo bajo `src/` hace `import` de un archivo que vive **fuera** de `src/` (ej. el cliente de Prisma generado en `backend/generated/prisma/`), ese archivo generado se suma al cálculo de `rootDir` aunque esté en el `exclude` del tsconfig — el `exclude` solo evita que TypeScript lo tome como "root file" por descubrimiento automático, no evita que lo compile si otro archivo incluido lo importa. Resultado: `rootDir` termina siendo `backend/` (el padre común de `src/` y `generated/`) en vez de `backend/src/`, y todo el output cae en `dist/src/...` y `dist/generated/...` en lugar de `dist/...`.

**Solución aplicada:**
1. Mover el output del generator de Prisma a **adentro de `src/`**: en `schema.prisma`, `generator client { output = "../src/generated/prisma" }` (antes `"../generated/prisma"`). Así el cliente generado queda bajo el mismo árbol que `rootDir`, sin importar imports cruzados.
2. Actualizar todos los imports en `src/` que apuntaban a `../../generated/prisma/...` (dos niveles) para que apunten a `../generated/prisma/...` (un nivel menos, porque ahora `generated/` está directamente bajo `src/`).
3. Fijar `rootDir` **explícitamente** en `tsconfig.build.json` (no en el `tsconfig.json` base, para no romper el type-checking de ESLint/editor sobre `test/` y `prisma.config.ts`, que sí necesitan seguir fuera de `rootDir` del build):
   ```jsonc
   // tsconfig.build.json
   {
     "extends": "./tsconfig.json",
     "compilerOptions": { "rootDir": "./src" },
     "exclude": ["node_modules", "test", "dist", "prisma.config.ts", "**/*spec.ts"]
   }
   ```
4. Actualizar `.gitignore` (`/generated/prisma` → `/src/generated/prisma`) y confirmar que `.dockerignore` sigue ignorando `generated` (el patrón sin `/` inicial matchea en cualquier profundidad, así que sigue funcionando).

**Variante B — caché incremental de TypeScript stale (`*.tsbuildinfo`) colándose en la imagen de Docker:**

`tsconfig.json` tiene `"incremental": true`, lo que genera un archivo `tsconfig.build.tsbuildinfo` en `backend/` con metadata de la última compilación (hashes/timestamps de salida). Si ese archivo **no está en `.dockerignore`**, se copia al contexto de build junto con el código fuente (`COPY . .`). Cuando `nest build` corre dentro del contenedor, `tsc` en modo incremental lee ese `tsconfig.build.tsbuildinfo` "viejo" (generado en una compilación local previa, con otra config de `rootDir`/`outDir`), lo interpreta como "ya está todo compilado y al día", y **no vuelve a emitir los `.js`** — solo actualiza algunos `.d.ts`. El build termina en 2-3 segundos (sospechosamente rápido) sin errores, pero `dist/` queda sin `dist/main.js`.

**Solución aplicada:** agregar `*.tsbuildinfo` tanto a `backend/.gitignore` como a `backend/.dockerignore`, y borrar los `.tsbuildinfo` locales existentes.

**Variante C — bug real de `tsc` con `moduleResolution: nodenext` cuando `rootDir` NO está fijado explícitamente (la causa de fondo, confirmada y reproducida en local varias veces):**

Este es el hallazgo más importante y el que costó más tiempo diagnosticar, porque **el síntoma cambia** según qué tan roto esté el `rootDir`:

- Con `rootDir` sin fijar (inferido) → el output cae en `dist/src/main.js` en vez de `dist/main.js` → crashea con `Cannot find module '/app/dist/main'` (esto es la Variante A de arriba).
- Si en cambio se "arregla" el síntoma de arriba solo actualizando el `CMD` del Dockerfile a `dist/src/main` (sin fijar `rootDir` explícito) y se deja el cliente de Prisma generado **fuera** de `src/` (`backend/generated/prisma/`, como recomienda la skill `prisma-database-setup/references/prisma-client-setup.md`), aparece un **segundo síntoma, más difícil de asociar con la causa real**: el server arranca, pero crashea al instante con:
  ```
  Error: Cannot find module './internal/class.ts'
  Require stack:
  - /app/dist/generated/prisma/client.js
  ```
  Ojo con el `.ts` al final — no es un typo en el log. El archivo fuente generado por Prisma (`generated/prisma/client.ts`) importa correctamente con extensión `.js` (`import * as $Class from "./internal/class.js"`, como pide la convención `nodenext`), pero cuando `tsc` compila ese archivo **sin `rootDir` fijado explícitamente** (dejando que lo infiera automáticamente como el ancestro común de `src/` y `generated/`), el `.js` emitido queda mal reescrito como `.ts` en el `require(...)` compilado — un bug de emisión de `tsc` específico de la combinación `moduleResolution: nodenext` + inferencia automática de `rootDir` sobre archivos "traídos" al programa solo por ser importados (no por estar en `include`).

  **Esto se reprodujo de forma 100% determinística en local** (no es un problema de caché de Railway, aunque en el momento se sospechó eso primero): con `rootDir` inferido, tres builds `docker build --no-cache` seguidas dieron el mismo `.ts` roto; con `rootDir: "./src"` fijado explícitamente en `tsconfig.build.json` (más el cliente de Prisma generado **adentro** de `src/`, ver Variante A), tres builds `docker build --no-cache` seguidas dieron el `.js` correcto y el contenedor arrancó y respondió `200` las tres veces.

  **Conclusión: la solución de la Variante A (cliente de Prisma generado en `src/generated/prisma` + `rootDir: "./src"` explícito en `tsconfig.build.json`) es la única combinación verificada como estable — en local.** No alcanza con arreglar solo el `CMD`/`start:prod` para apuntar a `dist/src/main` dejando `rootDir` sin fijar — eso "arregla" el síntoma de la Variante A pero deja expuesto este bug de extensión, que es peor porque el mensaje de error (`internal/class.ts`) no da ninguna pista obvia de que el problema es el `rootDir`.

**Variante D — el fix de `rootDir` explícito (Variante A/C) es necesario pero, en la infraestructura de build real de Railway, no fue suficiente por sí solo:**

Con el fix completo de la Variante A ya aplicado y verificado 3 veces en local con `docker build --no-cache` (mismo digest exacto de `node:22-slim` que usa Railway, mismo `package-lock.json`, contenedor corriendo y respondiendo `200`), el deploy en Railway **volvió a crashear con el mismo `Cannot find module './internal/class.ts'`** — tanto en el deploy automático por push como probando `railway up` directo, y también después de forzar un build sin caché con `ARG CACHE_BUST` en el Dockerfile (se confirmó en los logs de build que `npm ci` corrió realmente fresco, no desde caché, y que `prisma generate` escribió en la ruta correcta `./src/generated/prisma`).

O sea: **con inputs 100% idénticos** (mismo digest de imagen base, mismo lockfile, mismo Dockerfile, mismo código fuente), `tsc` produjo el `.js` correcto en local y el `.ts` roto en el builder de Railway ("Metal builder", infraestructura propia de Railway, no Nixpacks). La hipótesis más plausible (no confirmada con certeza) es que el cálculo de `rootDir`/orden de resolución de módulos de `tsc` tiene algún punto de no-determinismo sensible al orden en que el sistema de archivos enumera entradas de directorio (`readdir`), que puede variar entre el backend de Docker Desktop en Windows (local) y el filesystem/overlay que usa el builder remoto de Railway.

**Solución aplicada (definitiva, no depende de entender la causa exacta):** un script post-build de saneamiento, `backend/scripts/fix-prisma-dist-extensions.js`, que recorre `dist/generated/prisma/**/*.js` después de `nest build` y reemplaza cualquier `require("./algo.ts")` remanente por `require("./algo.js")`. Enganchado directo en el script `build` de `package.json`:

```jsonc
// package.json
"build": "nest build && node scripts/fix-prisma-dist-extensions.js",
```

Es idempotente (si no hay nada que corregir, no toca los archivos) y no depende de en qué entorno se generó el bug — corrige el síntoma final sin importar la causa. Verificado: build limpio local (sin el bug) pasa sin cambios; build con el bug simulado a mano (`sed` reemplazando `.js` por `.ts` en el compilado) queda corregido por el script antes de que el contenedor arranque.

### Cómo verificar que el fix funciona de verdad (no confiar solo en que el build "no tira error")

El build de Docker puede terminar en verde y aun así no generar `dist/main.js` (por la Variante B). Verificar siempre extrayendo el contenido real de `dist/` de la imagen:

```bash
docker build --no-cache -t backend-test .
docker run --rm --entrypoint sh backend-test -c "ls -la /app/dist"
# tiene que aparecer dist/main.js, no solo dist/main.d.ts
```

Y, si es posible, levantar el contenedor contra una DB real y pegarle con `curl` antes de pushear:

```bash
docker run -d --name backend-test -e DATABASE_URL="..." -e JWT_SECRET="..." -p 3001:3000 backend-test
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3001/   # tiene que dar 200
docker logs backend-test   # confirmar "Nest application successfully started", sin MODULE_NOT_FOUND
```

`--no-cache` es importante: sin él, Docker puede reusar una capa `RUN npm run build` cacheada de un intento anterior fallido/exitoso y esconder si el fix realmente cambió algo.

### Regla para no repetir esto

- Cualquier output que Prisma (u otra herramienta) genere fuera de `src/` y que después se importe desde `src/` es un riesgo de romper `rootDir`. Preferir generar siempre adentro de `src/` desde el principio, con `rootDir` fijado explícito en `tsconfig.build.json` (ver Variante C) — no confiar en la inferencia automática de TypeScript.
- `*.tsbuildinfo` **siempre** en `.gitignore` y `.dockerignore` en cualquier proyecto con `"incremental": true` en el tsconfig — si no, es una bomba de tiempo que puede reaparecer con cualquier cambio futuro al pipeline de build.
- No confiar en "el build no tiró error" como prueba de que el deploy va a funcionar. Verificar el contenido real de `dist/` y, si se puede, correr el contenedor.
- Si el deploy en Railway falla o crashea con un síntoma que **ya se verificó como arreglado en local**, no asumir automáticamente que es caché de Railway — en este incidente resultó ser una diferencia real y reproducible en el output de `tsc` entre el builder local y el de Railway, con inputs 100% idénticos (mismo digest de imagen, mismo lockfile). El `ARG CACHE_BUST` del Dockerfile sirve para descartar la hipótesis de caché rápido (subir el valor y volver a pushear), pero si el error persiste incluso con build confirmadamente fresco (revisar los logs de build: `npm ci` tiene que mostrar "added N packages", no ser instantáneo), hay que asumir que es un problema de fondo del compilador/entorno y resolverlo con una corrección defensiva post-build (como el script de la Variante D) en vez de seguir iterando sobre la config de `tsc`.
- **No dar por resueltos estos bugs solo con verificación local**, por más que se haya probado con `docker build --no-cache` y el mismo digest de imagen base que Railway — este incidente demostró que eso no garantiza el mismo resultado en la infraestructura de build real de Railway. La única verificación que cuenta como definitiva es `railway status` mostrando `Online` (sin `Crashed` en el minuto siguiente) + una request real a la URL pública (`curl` a `https://backend-production-f7069.up.railway.app/`) devolviendo `200`.

---

## Actualización — [10.3] Build unificado: el `Dockerfile` se movió a la raíz del repo, y el bug del lockfile apareció también en `frontend/`

Al implementar `[10.3]` (NestJS sirviendo el build de Vite bajo el mismo servicio), el `Dockerfile`/`.dockerignore`/`railway.json` que antes vivían en `backend/` se movieron a la **raíz del repositorio** (`clanes/Dockerfile`, `clanes/railway.json`), porque el nuevo Dockerfile necesita `COPY frontend/...` además de `COPY backend/...` en el mismo build, y Docker no puede copiar archivos fuera de su build context — el contexto tiene que ser la raíz del repo, no `backend/` solo.

**Esto implica un cambio pendiente en el dashboard de Railway que el agente no puede hacer por sí mismo**: el servicio de Railway tiene configurado hoy **Root Directory = `backend/`** (heredado de cuando el Dockerfile vivía ahí). Mientras esa configuración no se cambie a la raíz del repo, Railway va a seguir buscando (y no encontrando) el Dockerfile en la ubicación vieja, o construyendo con el context equivocado. **Antes del próximo deploy real, alguien con acceso al dashboard de Railway tiene que cambiar el Root Directory del servicio a la raíz del repositorio.**

También, al instalar `@nestjs/serve-static` con `npm install` en Windows durante esta tarea, **reapareció el Error 1 de este documento** (lockfile de `backend/` con `@emnapi/core`/`@emnapi/runtime` faltantes) — nada nuevo, mismo bug, mismo fix (regenerar desde contenedor Linux). Lo nuevo es que, al hacer el build unificado con Docker por primera vez, **`frontend/package-lock.json` resultó tener el mismo problema** (independiente de esta sesión, probablemente generado en algún `npm install` anterior en Windows) — hasta ahora nunca se había notado porque el frontend nunca se había buildeado dentro de un contenedor Linux. **La regla de "nunca `npm install` en Windows, regenerar el lockfile desde un contenedor Linux si hace falta" aplica a `frontend/` exactamente igual que a `backend/`**, no es un problema exclusivo del backend como sugiere el título de este documento.

Cuidado adicional detectado: si se corre `docker run -v ... npm ci` (o `npm install`) contra un volumen montado que tiene el `node_modules` del host **corriendo un proceso activo** (ej. `npm run dev` o `nest start --watch` con el proyecto abierto), el contenedor puede fallar al borrar archivos con locks activos (`Input/output error` al hacer `rm` sobre binarios nativos tipo `@rolldown/binding-win32-x64-msvc`). Solución: borrar `node_modules` desde el host (Windows) primero, y **recién después** correr el contenedor Linux para instalar limpio.
