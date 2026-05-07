# Contrato API v1 - Cypher
Esta especificación consolida todos los endpoints esenciales para el proyecto Cypher (v1).

## 1. Autenticación Unificada (`/v1/auth`)

- **`POST /register`** — Registro de usuario. Body: `{ email, password, display_name? }`. Response: `{ success, token, user }`.
- **`POST /login`** — Login central. Body: `{ email, password }`. Response: `{ success, token, user: { id, email, role } }`.
- **`GET /admin/session`** — Valida JWT actual y devuelve datos del nivel de acceso si el role lo permite.

## 2. Obras / Series - Pública (`/v1/mangas`)

- **`GET /`** — Listado paginado. Query: `?page&limit&type&status&search&sort`. Cache: 1800s.
- **`GET /:id`** — Detalle de obra. Cache: 1800s.
- **`GET /:seriesId/chapters`** — Capítulos paginados. Query: `?limit&page`. Cache: 600s.

## 3. Capítulos - Pública (`/v1/chapters`)

- **`GET /:id`** — Contenido del capítulo (texto novela, assets manga, m3u8 anime). Cache: 600s.

## 4. Admin - Series (`/v1/admin/series`) — Auth: JWT admin

- **`GET /`** — Listado admin con filtros. Roles: cualquier admin.
- **`GET /:seriesId`** — Detalle admin. Roles: cualquier admin.
- **`POST /`** — Crear serie (multipart: portada, banner, metadata). Roles: superadmin, admin, editor. Invalida: `v1:mangas:list:*`.
- **`PUT /:seriesId`** — Editar serie (multipart). Roles: superadmin, admin, editor. Invalida: lista + detalle + capítulos.
- **`DELETE /:seriesId`** — Eliminar serie. Roles: superadmin, admin, editor. Invalida: lista + detalle + capítulos.

## 5. Admin - Capítulos (`/v1/admin`) — Auth: JWT admin

### Novelas
- **`POST /novels/:novelId/chapters`** — Crear capítulo novela. Body: `{ chapter_number, volume_number?, title?, summary?, content, content_format?, is_published? }`. Roles: superadmin, admin, editor.
- **`PUT /novels/:novelId/chapters/:chapterId`** — Editar capítulo novela. Mismo body.

### Comics (Manga/Webtoon)
- **`POST /comics/:comicId/chapters`** — Crear capítulo cómic. Body: `{ chapter_number, volume_number?, title?, summary?, images[], is_published? }`.
- **`PUT /comics/:comicId/chapters/:chapterId`** — Editar capítulo cómic.

### Anime
- **`POST /anime/:animeId/episodes`** — Crear episodio. Body: `{ episode_number, title?, summary?, m3u8_url, duration?, thumbnail_url?, is_published? }`.

### General
- **`GET /series/:seriesId/chapters`** — Listado capítulos admin.
- **`GET /series/:seriesId/chapters/:chapterId`** — Detalle capítulo admin.
- **`DELETE /series/:seriesId/chapters/:chapterId`** — Eliminar capítulo. Invalida: listas + detalle.

## 6. Perfiles y Usuarios (`/v1/profiles`)

- **`GET /:userId`** — Detalle de perfil y estadísticas (Público).
- **`POST /settings`** — Configuración de perfil (Biografía, Exhibidor). Auth: user.
- **`POST /avatar`** — Subida de foto de perfil (multipart). Auth: user.
- **`POST /:userId/like`** — Dejar like en perfil. Auth: user.
- **`POST /:userId/comments`** — Comentar en perfil. Auth: user.

## 7. Admin - Usuarios (`/v1/admin/users`) — Auth: JWT (superadmin)

- **`GET /`** — Listado admin users.
- **`GET /:userId`** — Detalle.
- **`POST /`** — Crear admin/user elevado. Body: `{ email, password, role }`.
- **`PUT /:userId`** — Editar admin/user.
- **`DELETE /:userId`** — Eliminar usuario admin (no self-delete).

## 7. Social / Comunidad (`/v1`)

### Comentarios
- **`GET /chapters/:chapterId/comments`** — Listado público (solo aprobados). Query: `?page&limit`.
- **`POST /chapters/:chapterId/comments`** — Crear comentario. Auth: user. Body: `{ content, is_anonymous? }`.

### Admin Comentarios
- **`PUT /admin/comments/:commentId/approve`** — Aprobar comentario. Auth: admin.
- **`DELETE /admin/comments/:commentId`** — Eliminar comentario. Auth: admin.

### Favoritos/Bookmarks
- **`GET /series/:seriesId/bookmark`** — Estado de bookmark (opcional user). Response: `{ bookmarked }`.
- **`POST /series/:seriesId/bookmark`** — Guardar en favoritos. Auth: user.
- **`DELETE /series/:seriesId/bookmark`** — Quitar de favoritos. Auth: user.
- **`GET /users/me/bookmarks`** — Listado de favoritos del usuario. Auth: user.

### Progreso de Lectura
- **`PUT /chapters/:chapterId/progress`** — Actualizar progreso. Auth: user. Body: `{ percentage }`.
- **`GET /chapters/:chapterId/progress`** — Obtener progreso. Auth: user.
- **`GET /users/me/progress`** — Historial de lectura. Auth: user.

## 8. Scans — Grupos Independientes (`/v1/scans`) — Auth: user (requireUser)

### Consulta Pública
- **`GET /`** — Listado de scans.
- **`GET /:slug`** — Perfil público de un scan (miembros, series publicadas, verificación).

### Autenticado
- **`GET /my`** — Obtener el scan del usuario actual. Response: `{ data: scan }` o `null`.
- **`POST /`** — Crear scan. Body: `{ nombre, descripcion?, logo_upload?, banner_upload? }`. Límite: 1 scan por usuario.
- **`PUT /:scanId`** — Editar scan (solo owner).
- **`POST /:scanId/members`** — Invitar miembro. Body: `{ email, rol: 'member'|'editor' }`. Solo owner.
- **`DELETE /:scanId/members/:memberId`** — Remover miembro. Solo owner.

### Series del Scan
- **`POST /:scanId/series`** — Enviar serie a moderación. Auto-set `es_publica=0, aprobada=0`. Body: `{ titulo, tipo, sinopsis?, generos_json?, idioma?, portada_upload?, banner_upload? }`. Solo `editor`/`owner`.
- **`GET /:scanId/series`** — Listar series del scan (incluye pendientes). Solo miembros.

### Capítulos del Scan (Membership-Verified)
- **`GET /series/:seriesId/chapters`** — Listar capítulos de una serie del scan. Solo miembros editor/owner.
- **`POST /series/:seriesId/chapters/novel`** — Crear capítulo novela. Body: `{ chapter_number, title?, summary?, content, content_format?, status? }`.
- **`POST /series/:seriesId/chapters/comic`** — Crear capítulo manga. Body: `{ chapter_number, title?, summary?, images[], status? }`.
- **`POST /series/:seriesId/chapters/anime`** — Crear episodio anime. Body: `{ episode_number, title?, summary?, video_url|m3u8_url, thumbnail_url?, status? }`.

## 9. Admin — Moderación de Scans (`/v1/admin`) — Auth: JWT admin

- **`GET /pending`** — Series pendientes de aprobación (con info del scan). Roles: cualquier admin.
- **`PUT /series/:seriesId/approve`** — Aprobar y publicar serie. Roles: superadmin, admin.
- **`PUT /series/:seriesId/reject`** — Rechazar y eliminar serie pendiente. Roles: superadmin, admin.
- **`PUT /scans/:scanId/verify`** — Verificar/desverificar un scan. Roles: superadmin.

## 10. Perfiles — Personalización (`/v1/profiles`) — Auth: user

- **`PUT /badge`** — Equipar una insignia ganada. Body: `{ badge_slug }`.
- **`PUT /theme`** — Guardar preferencia de tema. Body: `{ theme: 'light'|'dark'|'system' }`.

## 11. Sistema (`/v1/sys`)

- **`GET /health`** — Estado de API, Redis y MariaDB. Response: `200 OK`.

## Consideraciones Globales
- **Formato:** Éxito: `{ data?, success, ... }`. Error: `{ error: "msg" }`.
- **CORS:** Solo dominios en variables de entorno.
- **Cache-Control:** Respuestas cacheadas envían `X-Cache: HIT|MISS`.
- **Cache-aside:** Todo GET público usa Redis. TTL: catálogo 1800s, detalle 1800s, lectura 600s.
- **Invalidación:** Todo POST/PUT/DELETE admin invalida patrones Redis correspondientes.
- **Temas:** El frontend soporta light/dark/system. Las variables CSS `--pp-*` controlan los colores de toda la UI.
