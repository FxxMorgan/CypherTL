# MATRIZ MVP vs POST-MVP

| Funcionalidad / Módulo | MVP (Minimo Viable Product) | Post-MVP (Iteraciones Futuras) |
|-------------------------|------------------------------|--------------------------------|
| **Usuarios** | Auth Unificada (RBAC), Perfiles & Avatares, Badges Equipables, Dark Mode | Recompensas Gamificadas Avanzadas, Notificaciones Push |
| **Series / Obras** | CRUD Novelas, Manga, Webtoon, Anime (Título, Tipo, Metadata básica) | Tags Dinámicos, Búsqueda Avanzada |
| **Capítulos** | CRUD Capítulos (Texto HTML para Novela, URLs Imagen para Manga, URL m3u8 Anime) | Editor Avanzado, Historial de Ediciones, Drafts |
| **Contenido Media** | Subida vía Python Uploader/S3 (El Backend guarda URLs del CDN) | Soporte Multipart/Streaming Form desde el UI admin, Watermarks automáticos |
| **Caché** | Cache-aside en Redis. Soft invalidation por patrón en POST/PUT/DELETE. Obligatorio. | Purga granular CDN al instante, TTL IA predictivo |
| **CORS / Seguridad** | Hardening básico, whitelisting. Rate limiter en rutas sensibles (Login). | GeoIP Blocking Avanzado, Cloudflare WAF Integrado |
| **Lectura/UI Frontend**| Home, Catálogo, Lector (Novela/Manga/Anime), SWR caché de red. Estático CSR. Dark Mode. | Marcadores, Notificaciones Push, Continuar Leyendo, A/B Testing |
| **Admin Dashboard** | React Panel: CRUD Series/Caps/Users, Moderación de Scans, Publicar Obras. CSR Estático. | Analíticas de Lectura, Panel de Errores Logs, Bulk Actions Visual |
| **Scan Groups** | Creación de scans, gestión de miembros, subida/moderación de series, creación de capítulos | Notificaciones al scan, estadísticas de lectura por scan, suscripción a scans |
| **Infraestructura** | Docker (Nginx + API + MariaDB + Redis), Migraciones SQL versionadas. | CI/CD Automático Github Actions, Staging Server 1:1, Pruebas E2E |
