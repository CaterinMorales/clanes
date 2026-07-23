# Deploy del backend en Railway: dos errores que ya se repitieron 2 veces

Estos dos errores aparecieron por primera vez en la tarea **[0.4] Proyecto Railway + plugin Postgres** (ver `seguimiento/tareas_realizadas.md`) y **volvieron a aparecer** en el deploy posterior a **[2.1] Modelo `Ship` en Prisma**, con el mismo síntoma exacto. Documentado acá para no perder tiempo re-diagnosticando la tercera vez.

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

- Cualquier output que Prisma (u otra herramienta) genere fuera de `src/` y que después se importe desde `src/` es un riesgo de romper `rootDir`. Preferir generar siempre adentro de `src/` desde el principio.
- `*.tsbuildinfo` **siempre** en `.gitignore` y `.dockerignore` en cualquier proyecto con `"incremental": true` en el tsconfig — si no, es una bomba de tiempo que puede reaparecer con cualquier cambio futuro al pipeline de build.
- No confiar en "el build no tiró error" como prueba de que el deploy va a funcionar. Verificar el contenido real de `dist/` y, si se puede, correr el contenedor.
