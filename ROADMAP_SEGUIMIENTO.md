# Seguimiento Roadmap Cypher

Fuente oficial del plan:
- ROADMAP_MAESTRO_CYPHER.md

## Estado global (2026-04-27)
- Fase 0: completed
- Fase 1: completed
- Fase 2: completed
- Fase 3: completed
- Fase 4: not-started
- Fase 5: in-progress
- Fase 10 (Unificación Auth/Admin): completed
- Fase 11 (Community/Scans/Dark Mode): completed

## Sprint 1 (completado)
Objetivo del sprint:
- Cerrar Fase 0.
- Avanzar backend en auth admin + RBAC.
- Crear base frontend productivo.

Tareas:
- [x] Documento arquitectura final.
- [x] Contrato API v1 consolidado.
- [x] Matriz MVP vs Post-MVP.
- [x] Auth admin login + middleware permisos.
- [x] Endpoint sesion admin.
- [x] Scaffold frontend React + Vite.
- [x] Setup capa de datos (SWR o React Query).

Criterio de cierre:
- [x] Fase 0 completa y validada.
- [x] Backend auth admin operativo en local.
- [x] Frontend productivo compila en build estatico.

## Sprint 2 (completado)
Objetivo del sprint:
- Integrar dashboard real con API.

Tareas:
- [x] Vista Login Admin UI.
- [x] Router y Autenticacion en Frontend.
- [x] Layout Dashboard.
- [x] Lista de obras con filtros.
- [x] Crear/editar serie desde dashboard.
- [x] Integrar editor de novela a endpoint admin.
- [x] Flujo publicar capitulo validado en staging.

## Sprint 3 (completado)
Objetivo del sprint:
- Integrar creación de capítulos y publicacion.
- Finalizar panel admin para capítulos de novela.

## Sprint 4 (completado)
Objetivo del sprint:
- Gestor de Capítulos para Cómics (Manga/Webtoon) con inserción de URLs.
- Listado de capítulos consolidado para todos los tipos de obra.
- Soporte para subida masiva de páginas mediante endpoint Admin.

Tareas:
- [x] Endpoints admin para manga: crear/editar capítulos por chapterId.
- [x] Endpoints admin para novela: edición por chapterId.
- [x] Endpoints admin para series: get por id, update, delete.
- [x] Endpoints admin para capítulos: get por id, delete.
- [x] Lista de capítulos con acciones Editar/Eliminar.
- [x] Formularios de edición con carga de estado real (publicado/borrador).
- [x] Subida de portada/banner desde PC (archivo local, sin URL manual).

## Sprint 5 (completado)
Objetivo del sprint:
- Cerrar calidad funcional y contractual de lo implementado en admin/frontend.

Tareas:
- [x] Validar flujo completo en UI admin: crear -> editar -> eliminar serie/capítulo (novela/manga).
- [x] Verificar invalidación cache en todas las mutaciones admin (deleteByPatterns en todos los controllers).
- [x] Actualizar api-contract-v1 con rutas nuevas GET/PUT/DELETE admin + social + user auth.
- [x] Ajustar mensajes de error/estados de carga en formularios de admin.
- [x] Fix bug portada: componentes públicos ahora usan portada_url real.
- [x] Fix bug comentarios: es_aprobado cambiado de 0 a 1 para visibilidad inmediata.
- [x] Fix login superadmin: hash bcrypt regenerado con bcryptjs del container.
- [x] Integrar auth de usuarios: registro, login, favoritos, comentarios reales en API.
- [x] Lector novela: selector de fuente (Newsreader/Lora/Inter/Georgia) + controles de tamaño.
- [ ] Ejecutar Lighthouse mobile en páginas clave y documentar score >= 80.

Observaciones:
- Lighthouse pendiente para siguiente iteración.

## Sprint 6 (completado)
Objetivo del sprint:
- Seguridad, rate limiting, health checks y hardening de headers.

Tareas:
- [x] Rate limiting Redis-backed por tipo de ruta (auth: 15/5min, write: 30/min, api: 120/min).
- [x] Health check mejorado: verifica conectividad a DB + Redis.
- [x] Logging estructurado JSON para requests lentos (>2s) y errores 5xx.
- [x] Helmet ya configurado (headers de seguridad).
- [x] CORS ya configurado con whitelist de orígenes.

## Sprint 7 (completado - 2026-04-26)
Objetivo del sprint:
- Fase 10: Unificar la arquitectura separada entre Administradores y Usuarios.

Tareas:
- [x] Migrar tabla `admins` dentro de `usuarios` usando ENUM `rol`.
- [x] Unificar Controller de Login y eliminar AuthAdmin.
- [x] Eliminar `/admin/login` del Frontend. El dropdown del Perfil inyecta la redirección al admin dashboard dinámicamente si el `user.role` lo permite.
- [x] Implementar endpoint Multer `POST /v1/profiles/avatar` con persistencia de foto.
- [x] Mejorar UI/UX de ProfilSettings con Navbar interactiva y live preview de la imagen subida.

## Sprint 8 (completado - 2026-04-27)
Objetivo del sprint:
- Estabilizar post-unificacion, social y scans.
- Asegurar UX consistente en panel admin y accesos visibles a scans.

Tareas:
- [x] Fix rehidratacion en edicion de capitulos (novela y manga) tras cancelar.
- [x] Normalizar UI admin a tema claro (formularios y login admin).
- [x] CRUD de usuarios admin completo (backend + frontend + menu).
- [x] Token unificado con sync inmediato multi-tab (storage events) y `/auth/admin/me`.
- [x] Rutas social montadas con middleware correcto y tablas alineadas a INT UNSIGNED.
- [x] Rutas scans abiertas a usuarios (`requireUser`) + build estable de moderacion.
- [x] Migracion 013 compat idempotente y ejecucion manual en volumen persistente.
- [x] Acceso a Scans en navbar (desktop, dropdown y mobile).
- [x] Validaciones de build y smoke checks (/health, /v1/scans).

## Sprint 9 (completado - 2026-04-27)
Objetivo del sprint:
- Habilitar creación de capítulos para scans.
- Corregir el modo oscuro de la plataforma.
- Actualizar documentación integral del proyecto.

Tareas:
- [x] Backend: Crear `scan-chapters.controller.js` (novel/comic/anime) con verificación de membresía.
- [x] Backend: Registrar 4 nuevas rutas en `scans.routes.js`.
- [x] Frontend: Crear `ScanChapterManager.jsx` con formulario adaptativo por tipo de serie.
- [x] Frontend: Conectar botón "Gestionar Capítulos" en `ScanDashboard.jsx` (era un `<button>` muerto).
- [x] Frontend: Registrar ruta `/scan/dashboard/series/:seriesId/chapters` en `App.jsx`.
- [x] CSS: Migrar `.pp-glass`, `.pp-frost`, `.pp-card-shadow`, `.pp-soft-shadow` a CSS variables.
- [x] CSS: Añadir overrides `:root[data-theme="dark"]` para sombras.
- [x] Frontend: Migrar `Navbar.jsx` completo a CSS variables (header, dropdown, mobile nav).
- [x] Frontend: Migrar `Catalog.jsx` (sidebar, filtros, cards, paginación).
- [x] Frontend: Migrar `SeriesDetail.jsx` (portada, estadísticas, sinopsis, capítulos).
- [x] Frontend: Migrar `ProfileSettings.jsx` (formularios, secciones).
- [x] Frontend: Migrar `PublicProfile.jsx` (backgrounds).
- [x] Docs: Actualizar `CAMBIOS_IMPLEMENTADOS.md`, `api-contract-v1.md`, `ARCHITECTURE.md`, `readme.md`, `ROADMAP_SEGUIMIENTO.md`.

## Bloqueos y riesgos abiertos
- Definir entorno staging cPanel exacto para pruebas previas a go-live.
- Lighthouse mobile pendiente de medición.

## Regla de actualizacion
- Actualizar este archivo al cierre de cada sprint.
- No cambiar estado de una fase sin checklist de salida completado.