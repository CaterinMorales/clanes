# Recomendación de stack tecnológico

Contexto de la decisión: sistema web responsive, con persistencia de datos y de imágenes (evidencias de donación), despliegue en Railway, prioridad de costo mínimo, soporte de modo dark/light, y notificaciones dentro de la plataforma. Backend en NestJS (preferencia dada) y SASS para los estilos (preferencia dada).

## 1. Backend — NestJS

- **Framework:** NestJS (Node.js + TypeScript).
- **Justificación:** ya es la preferencia indicada. Además encaja bien con este proyecto porque el dominio tiene módulos claros y desacoplables (auth, jugadores, donaciones, reglas, eventos, enemigos, notificaciones), y la arquitectura modular de Nest (módulos/providers/guards/interceptors) mapea 1:1 con esa estructura. Los `Guards` son ideales para el control de acceso admin/jugador y el filtro de "aprobado", y los `DTOs` con `class-validator` dan validación de formularios (donaciones, reglas, multas) sin librerías extra.
- **ORM:** **Prisma**.
  - Justificación: con NestJS + Postgres, Prisma da migraciones simples (`prisma migrate`), tipado automático de principio a fin (menos bugs en donaciones/montos) y un cliente liviano. Alternativa válida es TypeORM (más "nativo" de Nest), pero Prisma reduce tiempo de desarrollo y errores en un equipo chico, que es lo que más pesa en un proyecto de bajo costo (el costo caro no es el hosting, es el tiempo de mantenimiento).
- **Autenticación:** `@nestjs/passport` + `passport-google-oauth20` + JWT.
  - Justificación: cumple el requisito de login solo con Google, sin registro manual. JWT evita depender de sesiones en servidor/DB (menos infraestructura = menos costo). El estado "pendiente/aprobado" de cada jugador se guarda como un campo en la tabla de usuarios y se valida con un `Guard` propio.
- **Manejo de archivos:** `@nestjs/platform-express` + `Multer` para recibir la imagen de evidencia, subiéndola de inmediato a un storage externo (ver punto 4) en vez de guardar en disco local.
  - Justificación: Railway no garantiza disco persistente barato/confiable entre deploys si no se paga un volumen; subir directo a un storage de imágenes externo evita ese costo y ese riesgo.

## 2. Base de datos — PostgreSQL (Railway addon)

- **Justificación:** el dominio es completamente relacional (jugadores ↔ barcos ↔ donaciones ↔ reglas ↔ eventos ↔ diseños ↔ ganadores), con integridad referencial importante (una donación siempre pertenece a un jugador, una regla genera solicitudes reales, etc.). Postgres es el motor "gratis/barato" mejor soportado nativamente por Railway (se agrega como plugin dentro del mismo proyecto, comparte el mismo plan) y evita pagar un servicio de DB externo aparte.
- Escala esperada (un clan, decenas/pocos cientos de jugadores) está muy por debajo de cualquier límite de Postgres, así que no se necesita nada más sofisticado (ni Mongo, ni servicios de DB serverless de pago por request).

## 3. Frontend — React + Vite + SASS

- **Framework:** React con **Vite** (no Next.js).
  - Justificación: no hay necesidad de SSR/SEO (es una herramienta interna de clan, detrás de login), así que Next.js agregaría complejidad y costo de hosting sin beneficio real. Vite compila a archivos estáticos puros (HTML/JS/CSS), que son los más baratos de servir que existen.
- **Estilos:** **SASS puro** (preferencia dada), organizado con partials (`_variables.scss`, `_mixins.scss`, `_themes.scss`) y **CSS Custom Properties** para los colores.
  - Justificación del modo dark/light: en vez de duplicar reglas SASS por tema, se definen las paletas como variables CSS (`--color-bg`, `--color-text`, etc.) dentro de `:root` y `[data-theme="dark"]`, y SASS solo se usa para estructura, mixins de breakpoints (`@mixin respond-to`) y anidamiento. Esto permite alternar tema con un simple atributo en el `<html>` sin recompilar CSS, y es compatible 100% con SASS.
  - Responsive: mixins SASS con breakpoints estándar (mobile-first) para las tablas (jugadores, donaciones) que son las vistas más densas y las que más sufren en mobile.
- **Componentes headless (opcional pero recomendado):** **Radix UI** (o React Aria) solo para las piezas con lógica de accesibilidad compleja (modales de aprobar/rechazar, dropdowns de filtros, tabs), dejando que todo el diseño visual siga siendo SASS propio.
  - Justificación: Radix no impone estilos (no compite con SASS) y es gratis; ahorra bugs de accesibilidad/foco en modales sin comprarse una librería de UI completa (evitando Material UI/Ant, que traen su propio sistema de estilos y chocan con la preferencia de SASS).
- **Data fetching / estado servidor:** **TanStack Query**.
  - Justificación: maneja cache, loading/error states y reintentos con muy poco código; sirve también como mecanismo simple de "notificaciones" vía *polling* (ver punto 5) sin infraestructura adicional.
- **Formularios:** **React Hook Form** + **Zod**.
  - Justificación: los formularios del proyecto son varios y no triviales (filas dinámicas de barcos, reglas de donación condicionadas por nivel, multas a selección de jugadores). RHF minimiza renders y Zod comparte validaciones de forma similar a los DTOs de Nest, manteniendo consistencia de reglas entre front y back.

## 4. Almacenamiento de imágenes — Cloudinary (plan gratuito)

- **Justificación:** las imágenes de evidencia de donación son el único contenido binario del sistema. Guardarlas en Postgres (bytea) o en disco de Railway es más caro y más lento de servir que un storage de imágenes dedicado. Cloudinary tiene un plan gratuito generoso (~25 créditos/mes de storage+ancho de banda+transformaciones), CDN incluido, y SDK oficial para Node, lo que permite subir la imagen desde el backend NestJS con pocas líneas y guardar solo la URL resultante en la base de datos.
- Alternativa descartada: Supabase Storage (free tier más chico, 1GB) o un bucket S3 (gratis solo 12 meses, después cobra) — Cloudinary da más margen gratuito a largo plazo para este volumen de uso.

## 5. Notificaciones dentro de la plataforma

- **Enfoque recomendado: tabla `notifications` + polling con TanStack Query**, no WebSockets.
  - Justificación: dado el tamaño del clan (decenas/cientos de usuarios, no miles concurrentes), mantener conexiones WebSocket persistentes en Railway consume recursos (y por ende costo) de forma constante aunque nadie esté generando eventos. Un polling liviano (por ejemplo cada 30–60s) contra un endpoint `GET /notifications/unread` logra el mismo resultado percibido por el usuario (ver notificaciones de solicitudes aprobadas/rechazadas, nuevas reglas, etc.) con muchísimo menor consumo de cómputo.
  - Eventos que generan notificación: aprobación/rechazo de ingreso, aprobación/rechazo de solicitud de donación, nueva multa/regla obligatoria asignada, nuevo diseño de evento disponible.
  - **Camino de mejora futuro (no necesario ahora):** si el proyecto crece, se puede migrar el mismo módulo a `@nestjs/websockets` con Socket.io sin rediseñar el dominio, ya que las notificaciones ya estarían persistidas en tabla.

## 6. Despliegue — Railway (mínimo costo)

- **Opción recomendada: un solo servicio Railway.** NestJS sirve el build estático de React (`@nestjs/serve-static` apuntando al `dist` de Vite) además de exponer la API bajo `/api`. Se agrega el plugin de Postgres en el mismo proyecto.
  - Justificación: Railway cobra por uso de cómputo por servicio activo. Un solo servicio (backend+frontend combinados) en vez de dos reduce el consumo de recursos facturable a la mitad frente a separar frontend y backend en dos servicios distintos, y sigue siendo perfectamente responsive para el usuario final (el navegador solo ve archivos estáticos + llamadas API).
  - Postgres como plugin dentro del mismo proyecto Railway comparte el plan, sin necesidad de contratar una DB gestionada aparte.
- **Alternativa si se prefiere separar por prolijidad de arquitectura:** frontend en Vercel/Netlify/Cloudflare Pages (planes free permanentes para sitios estáticos) y solo el backend+DB en Railway. Es más barato aún que la opción anterior, a costa de tener dos plataformas que mantener/desplegar en vez de una. Se menciona como alternativa porque el enunciado pide explícitamente que el despliegue sea en Railway; si eso es estricto, usar la opción de un solo servicio.
- **CI/CD:** despliegue automático de Railway conectado al repo de GitHub (push a `main` = deploy), sin necesidad de configurar pipelines pagos aparte.

## 7. Resumen

| Capa | Tecnología | Motivo principal |
|---|---|---|
| Backend | NestJS + TypeScript | Preferencia dada; modularidad calza con el dominio |
| ORM | Prisma | Tipado end-to-end, migraciones simples, menos tiempo de desarrollo |
| Auth | Passport (Google OAuth2) + JWT | Login solo Google, sin sesiones en servidor |
| Base de datos | PostgreSQL (plugin Railway) | Dominio relacional, mismo plan que el backend |
| Imágenes | Cloudinary (free tier) | CDN + storage gratuito, evita costo/latencia de guardar binarios en DB o disco |
| Frontend | React + Vite | Sin necesidad de SSR, build 100% estático y barato de servir |
| Estilos | SASS + CSS variables por tema | Preferencia dada; permite dark/light sin duplicar reglas |
| Componentes accesibles | Radix UI (opcional) | Accesibilidad en modales/dropdowns sin imponer estilos propios |
| Data fetching | TanStack Query | Cache + reintentos + base para polling de notificaciones |
| Formularios | React Hook Form + Zod | Formularios dinámicos y validados, reglas compartibles con el backend |
| Notificaciones | Tabla `notifications` + polling | Igual experiencia que WebSockets, sin costo de conexiones persistentes |
| Despliegue | Railway (1 servicio: Nest sirve el build de React) + Postgres plugin | Minimiza cantidad de servicios facturables |
