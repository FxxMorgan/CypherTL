# Arquitectura Cypher

## 1. Visión General
Cypher es una plataforma de contenido (novelas, manga, webtoon, anime) basada en una arquitectura Headless CMS. Separa completamente el backend (API) del frontend (SPA estático) para maximizar el rendimiento en un entorno de hosting compartido (cPanel) con límite de recursos (Entry Processes).

## 2. Stack Tecnológico
### Frontend (Cliente)
- **Framework:** React + Vite.
- **Estrategia de Renderizado:** Client-Side Rendering (CSR) 100% estático. **Cero SSR (Server-Side Rendering)**.
- **Capa de Datos / Caché:** SWR o React Query para fetching y validación de caché en cliente.
- **Despliegue:** Archivos estáticos servidos directamente por el servidor web (Apache/LiteSpeed en cPanel).

### Backend (API)
- **Framework:** Node.js + Express.
- **Base de Datos Principal:** MariaDB (Relacional).
- **Sistema de Caché:** Redis.
- **Formato de Respuesta:** Exclusivamente JSON.

### Almacenamiento de Media (CDN)
- **Proveedor:** Almacenamiento compatible con S3 (ej. Cloudflare R2, Scaleway Object Storage, Garage).
- **Regla Estricta:** Ningún asset (imágenes de manga, portadas, videos m3u8) se sirve ni se sube al almacenamiento local del backend/hosting. El backend provee URLs absolutas del CDN.

## 3. Patrones y Estrategias a Nivel de Datos
### Caché (Backend con Redis)
- **Cache-aside (GET):** Toda petición GET a endpoints públicos se lee primero de Redis. Si hay miss, va a MariaDB, se guarda en Redis con un TTL, y se devuelve.
- **Invalidación (POST/PUT/DELETE):** Cualquier operación de escritura invalida los keys de Redis asociados (por patrón `SCAN` y `DEL` manual asegurando los keys) para mantener consistencia.
- **Tiempo de Vida (TTL):** Adaptativo según el tipo de recurso (ej. endpoints del catálogo tienen TTL largo, detalles de capítulos/progreso tienen TTL corto o están exentos si requieren datos vivos por usuario).

### Base de Datos (MariaDB)
- **Consultas Livianas:** Se evitarán los JOIN masivos. Las tablas principales tienen índices por ID, Obra y Fecha para agilizar la lectura de catálogos y capítulos.
- **Paginación:** Obligatoria en todos los listados (`LIMIT`, `OFFSET` o cursores basados en cursor/id) para prevenir sobrecarga de memoria o timeouts procesando hileras muy grandes.

## 4. Patrones de Seguridad
- **Autenticación Unificada (RBAC):** Existe una única tabla `usuarios`. El acceso al panel de administración está determinado exclusivamente por la columna `rol` (`user`, `editor`, `admin`, `superadmin`). Se usa un único JWT (`cypher_user_token`) en toda la plataforma.
- **CORS:** Políticas estrictas de orígenes permitidos limitadas a los dominios del frontend y el panel de administración.
- **Sanitización:** Debido a que algunos campos pueden usar formato HTML/Markdown (ej. contenido de novela), todas las entradas por POST/PUT se sanitizan (xss, dompurify) en un backend intermediario y previo almacenamiento.
- **Rate Limiting:** Protección básica por IP y Usuario (usando Redis o un limitador intermedio) para prevenir ataques DDoS locales y abusos.

## 5. Distribución de Componentes Físicos en Despliegue
1. **Dominio Principal (`cypher.xxx`):** Sirve exclusivamente los estáticos generados por Vite (HTML, JS, CSS básicos).
2. **Subdominio API (`api.cypher.xxx`):** Corre el server de Express (`node backend/src/server.js`) a través de un proxy inverso del WebServer en cPanel (Passenger/Proxy).
3. **Subdominio CDN / Storage Bounding (`media.cypher.xxx` o directo `s3.xx...`):** Entrega estáticos pesados usando un Storage S3 compatible.

## 6. Ecosistema Comunitario (Scans)
- **Scan Groups:** Entidades independientes que representan grupos de traducción/edición. Cada grupo tiene un `owner`, puede invitar `editors` y `members`. Solo `editors` y `owners` pueden subir series y crear capítulos.
- **Moderación:** Las series subidas por scans ingresan con `es_publica=0, aprobada=0`. Un administrador de la plataforma las revisa desde el panel admin (`ScanModeration.jsx`) y las aprueba o rechaza.
- **Capítulos del Scan:** Los endpoints de creación de capítulos (`/v1/scans/series/:id/chapters/*`) verifican membresía al scan (no requieren rol admin). Soportan novela (texto Markdown), manga (array de URLs) y anime (URL de video HLS/MP4).
- **Perfiles de Scan:** Cada scan tiene una página pública (`/scan/:slug`) mostrando sus miembros, estado de verificación y todas sus series aprobadas.

## 7. Sistema de Temas (Dark Mode)
- **CSS Variables:** La UI se controla mediante variables CSS definidas en `:root` y overrideadas en `:root[data-theme="dark"]`. Tokens principales: `--pp-bg`, `--pp-surface`, `--pp-surface-soft`, `--pp-ink`, `--pp-muted`, `--pp-border`, `--pp-primary`, `--pp-primary-strong`, `--pp-primary-fog`.
- **Persistencia:** La preferencia de tema se almacena en `localStorage` y opcionalmente se sincroniza con la BD del usuario (`tema_preferido`). El hook `useTheme` maneja la lógica de resolución `light > dark > system`.
- **Sistema:** Cuando el tema es "system", se escucha `prefers-color-scheme: dark` del navegador y se refleja automáticamente.

## 8. Sistema de Insignias (Badges)
- **Badges Ganables:** Los usuarios obtienen insignias al cumplir desafíos (minutos leídos, comentarios realizados, etc.). Las insignias disponibles se definen en `CHALLENGES` en el frontend.
- **Badge Equipada:** Cada usuario puede elegir una de sus insignias ganadas como `badge_equipada`. Esta se muestra junto a su nombre en comentarios y en su perfil público.
- **Persistencia:** El campo `badge_equipada` se almacena en la tabla `usuarios` y se envía como parte del JWT/sesión para renderizado inmediato.

## 9. Procedimiento de Migración de Base de Datos
- Las migraciones de MariaDB estarán controladas mediante scripts SQL organizados por carpetas versionadas en `backend/sql/`. Es inmutable.
