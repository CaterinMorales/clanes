## Decisiones tomadas

### Arquitectura

- **Un solo servicio desplegado en Railway**: NestJS expone la API y además sirve el build estático del frontend (React/Vite). Se evita separar frontend y backend en dos servicios para no duplicar el costo de cómputo facturable.
- **Despliegue del frontend integrado al backend, no en un hosting estático aparte**: se descarta desplegar el frontend en un servicio externo (Vercel/Netlify/Cloudflare Pages), aun siendo más barato, porque el requerimiento es que todo el sistema esté en Railway. NestJS sirve el `dist` de Vite mediante `@nestjs/serve-static` bajo el mismo dominio y servicio que la API.
- **Base de datos como plugin dentro del mismo proyecto Railway**: PostgreSQL se agrega como addon del proyecto, sin contratar un servicio de base de datos gestionado aparte.
- **Notificaciones por polling, no WebSockets**: el módulo de notificaciones persiste registros en tabla y el frontend consulta periódicamente. Se descarta mantener conexiones persistentes por el bajo volumen de usuarios esperado (un clan) y el consumo de recursos constante que implicarían.
- **Imágenes fuera de la base de datos**: las evidencias de donación no se guardan como binario en Postgres ni en disco del servidor; se suben a un storage externo y solo se persiste la URL resultante.

### Diseño

- **SASS puro como sistema de estilos**, sin librerías de UI con estilos propios (se descarta Material UI/Ant u otras que impongan su propio motor visual).
- **Modo dark/light mediante CSS Custom Properties**, alternado con un atributo en el `<html>` (`data-theme`), evitando duplicar reglas SASS por tema.
- **Mobile-first / responsive con mixins SASS** de breakpoints, priorizando las vistas más densas (tabla de jugadores, tabla de donaciones) como caso crítico de adaptación.
- **Componentes headless (Radix UI) solo donde hay lógica de accesibilidad compleja** (modales, dropdowns), dejando el 100% del aspecto visual a cargo de SASS propio.
- **Paleta de color con temática pirata/naval**, definida como tokens (CSS Custom Properties) para reutilizarse consistentemente en ambos modos y componentes:

  | Rol | Nombre del color | Código HEX | Concepto visual |
  |---|---|---|---|
  | Fondo Principal | Abismo Marino | `#0D1B2A` | Azul muy oscuro, evoca la noche profunda en el mar. |
  | Fondo Secundario | Madera de Caoba | `#1B263B` | Tono navío oscuro para tarjetas, paneles y barras laterales. |
  | Superficie / Lectura | Pergamino Viejo | `#EAE0D5` | Fondo claro para zonas de texto denso o listas de inventario. |
  | Acento Primario (CTA) | Oro de Doblón | `#C68B59` | Dorado mate/cálido para botones de acción principal e hitos. |
  | Acento Secundario | Rojo Bóveda / Banderola | `#A72636` | Rojo intenso para avisos, combate, salud o barras críticas. |
  | Texto Principal | Marfil Navío | `#F4F1DE` | Blanco cálido para alta legibilidad sobre fondos oscuros. |
  | Texto Secundario | Arena de Isla | `#A39A8B` | Gris/arena apagado para subtítulos, fechas o etiquetas secundarias. |
  | Peligro / Error | Fuego de Cañón | `#E63946` | Rojo encendido para confirmaciones destructivas o errores. |
  | Éxito / Recompensa | Esmeralda de Botín | `#2A9D8F` | Verde místico para confirmaciones, tesoros hallados o salud. |

- **DataTable estandarizado para toda tabla del sistema**: se define un componente único de tabla que todas las vistas tabulares (jugadores, donaciones, barcos, multas, enemigos, etc.) deben usar, con estas capacidades habilitadas por defecto en todas sus columnas:
  - Ordenamiento (ascendente/descendente) por columna.
  - Búsqueda por texto libre que filtra sobre todas las columnas visibles, no solo una.
  - Exportar a Excel (`.xlsx`).
  - Exportar a PDF.

  Se evita reimplementar estas capacidades por pantalla; cualquier tabla nueva debe construirse sobre el componente DataTable común en lugar de un `<table>` ad-hoc.

- **Confirmación obligatoria para acciones destructivas o de cambio de estado**: toda acción de activar/desactivar o eliminar (jugadores, barcos, reglas, multas, enemigos, etc.) debe mostrar un modal de confirmación de seguridad antes de ejecutarse, pidiendo al usuario confirmar que está seguro de realizar la acción. Se implementa como un único componente de diálogo de confirmación reutilizable (sobre Radix UI), en lugar de confirmaciones ad-hoc por pantalla.

### Negocio

- **Costo mínimo por sobre escalabilidad**: todas las decisiones de infraestructura priorizan planes gratuitos o de menor costo posible, asumiendo el volumen de uso de un clan (decenas/pocos cientos de jugadores), no de una aplicación masiva.
- **Se acepta degradación antes que sobrecosto**: para el storage de imágenes se prefiere un proveedor que bloquee el servicio al superar la cuota gratuita (Cloudinary) antes que uno que facture automáticamente por excedente (Google Cloud Storage / AWS S3), para evitar facturas inesperadas sin monitoreo activo.
- **Notificaciones limitadas al interior de la plataforma**: no se contemplan notificaciones push externas (email, SMS, push mobile) en esta etapa, solo un centro de notificaciones dentro de la propia aplicación.

### Tecnologías

| Tecnología | Responsabilidad |
|---|---|
| **NestJS** | Backend: API REST, autenticación, validación de datos (DTOs), reglas de negocio de donaciones/eventos/enemigos, servir el build estático del frontend. |
| **Prisma** | ORM: definición de esquema, migraciones de base de datos y acceso tipado a Postgres desde NestJS. |
| **PostgreSQL (plugin Railway)** | Persistencia principal: jugadores, barcos, donaciones, reglas, multas, eventos, diseños, enemigos y notificaciones. |
| **Passport + Google OAuth2 + JWT** | Autenticación exclusiva vía cuenta de Google y manejo de sesión sin estado (sin almacenar sesiones en servidor). |
| **Cloudinary (free tier)** | Almacenamiento y entrega (CDN) de las imágenes de evidencia adjuntadas en solicitudes de donación. |
| **React + Vite** | Frontend: interfaz de usuario como build estático, sin necesidad de servidor de renderizado. |
| **SASS + CSS Custom Properties** | Sistema de estilos, responsive (mixins de breakpoints) y soporte de modo dark/light. |
| **Radix UI** | Accesibilidad y comportamiento de componentes complejos (modales, dropdowns) sin imponer estilos visuales. |
| **TanStack Query** | Manejo de estado del servidor en el frontend: cache, reintentos, y mecanismo de polling para notificaciones. |
| **React Hook Form + Zod** | Formularios dinámicos (alta de barcos, reglas de donación, multas) y validación en el cliente, alineada con las validaciones del backend. |
| **TanStack Table** | Componente headless base del DataTable común: ordenamiento por columna y búsqueda de texto global sobre todas las columnas. |
| **SheetJS (xlsx)** | Exportación de las DataTable a formato Excel (`.xlsx`) desde el cliente. |
| **jsPDF + jspdf-autotable** | Exportación de las DataTable a PDF desde el cliente. |
| **Railway** | Hosting único de backend + frontend + base de datos, con despliegue automático desde el repositorio de GitHub. |
