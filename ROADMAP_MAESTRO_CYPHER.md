# Roadmap Maestro Cypher (Frontend + Backend + Operacion)

Estado actual al 2026-04-26:
- Backend Express + MariaDB + Redis operativo en local/Docker.
- Frontend productivo React + Vite implementado (landing, catalogo, detalle, lectores, anime, perfil de usuario unificado).
- Sistema de Autenticación Unificado: Login centralizado donde el rol (`user`, `admin`, `superadmin`) dictamina el panel de navegación.
- Dashboard admin funcional con crear/editar/eliminar series y capitulos (novela/manga).
- Soporte de subida de media desde PC (portadas, avatars).
- Pendiente: Ajustar Lighthouse mobile >= 80, staging cPanel.

Objetivo final:
- Plataforma funcional end-to-end para novelas, manga, webtoon y anime.
- Frontend CSR estatico en cPanel.
- API headless optimizada para limite de procesos (30 entry processes).
- Flujo de publicacion operativo desde uploader y dashboard.

## Principios no negociables
- Cero SSR.
- Cache-aside obligatorio en rutas GET.
- Invalida cache en POST/PUT/DELETE.
- Backend devuelve solo JSON.
- Media siempre en CDN S3 compatible (Garage/R2), nunca en hosting.

## Fase 0 - Alineacion tecnica y baseline (2-3 dias)
Objetivo:
- Congelar stack y reglas de arquitectura para evitar retrabajo.

Entregables:
- Documento de arquitectura final (frontend, backend, DB, Redis, CDN, auth).
- Contrato API v1 congelado (OpenAPI o markdown de endpoints).
- Matriz de prioridades MVP vs Post-MVP.

Checklist de salida:
- Estan definidos todos los endpoints minimos del MVP.
- Estan definidas estrategias de cache por endpoint.
- Estan definidas reglas CORS y dominios finales.

## Fase 1 - Backend MVP completo (1-2 semanas)
Objetivo:
- Completar API necesaria para operar sitio y panel admin.

Incluye:
- Auth admin y permisos por rol (admin, editor).
- CRUD de series (novela/manga/anime).
- CRUD de capitulos de novela.
- CRUD de capitulos de manga/webtoon (assets por pagina).
- CRUD de episodios anime (m3u8, metadata, duracion).
- Comentarios basicos y moderacion.
- Bookmarks/favoritos.
- Progreso de lectura por usuario.

Redis y rendimiento:
- TTL por tipo de endpoint (catalogo, detalle, lectura).
- Invalidacion por patrones al publicar o editar.
- Query plan revisado para consultas pesadas.

Checklist de salida:
- Endpoints MVP responden en < 300 ms promedio en cache hit.
- Endpoints criticos tienen pruebas de integracion.
- No hay endpoint GET sin cache-aside.

Estado parcial actual:
- CRUD admin de series y capitulos (novela/manga) implementado.
- CRUD lectura publica de series/capitulos implementado.
- Falta cerrar: comentarios/bookmarks/progreso en UI publica y pruebas de integracion automatizadas.

## Fase 2 - Frontend base productivo (2 semanas)
Objetivo:
- Crear app frontend real (React + Vite) con export estatico.

Incluye:
- Inicializacion proyecto frontend productivo.
- Sistema de design tokens derivado de los mockups.
- Layout principal desktop + mobile.
- Capa de datos con SWR/React Query y cache cliente fuerte.
- Manejo de errores 508/503 con retry y UI suave.

Paginas MVP:
- Home/landing.
- Biblioteca.
- Detalle de obra.
- Lector novela.
- Lector manga/webtoon.
- Reproductor anime.
- Login admin.

Checklist de salida:
- build estatico generado correctamente.
- Lighthouse mobile >= 80 en paginas clave.
- Sin uso de SSR ni dependencias de server rendering.

Estado parcial actual:
- Build estatico OK y sin SSR.
- Vistas MVP implementadas y conectadas a endpoints reales.
- Falta cerrar: medicion Lighthouse y optimizaciones puntuales mobile.

## Fase 3 - Dashboard admin real (1-2 semanas)
Objetivo:
- Reemplazar mockups por panel funcional conectado a la API.

Incluye:
- Login admin + refresh token (si aplica).
- Tabla de obras con filtros, estado y acciones.
- Editor de capitulo novela (ya prototipado) integrado.
- Editor de metadata para manga/webtoon/anime.
- Publicar, despublicar, editar y versionar.

Checklist de salida:
- Flujo completo crear obra -> crear capitulo -> publicar funciona de punta a punta.
- Todas las acciones invalidan cache correctamente.
- Mensajes de error y estados de carga consistentes.

Estado parcial actual:
- Login admin, listado, crear/editar/eliminar series y capitulos funcionando.
- Editores cargan estado real (publicado/borrador) y datos existentes.
- Falta cerrar: QA E2E completo (alta -> edicion -> eliminacion -> lectura publica) y mejora de UX de errores.

## Fase 4 - Integracion pipeline de contenido (4-6 dias)
Objetivo:
- Unificar uploader Python con API y procesos editoriales.

Incluye:
- Endpoints definitivos para uploader.
- Validacion estricta de payload y firma/token.
- Hooks de invalidacion cache por serie/capitulo.
- Registro de auditoria de publicaciones.

Checklist de salida:
- Uploader publica en entorno staging sin intervencion manual.
- Errores de carga quedan registrados y trazables.

## Fase 5 - Calidad, seguridad y observabilidad (1 semana)
Objetivo:
- Reducir riesgo operativo antes del go-live.

Incluye:
- Rate limit por IP/usuario para endpoints sensibles.
- Hardening de headers y CORS.
- Sanitizacion de contenido (sobre todo si content_format=html).
- Logs estructurados para API y panel admin.
- Health checks de DB, Redis y CDN reachability.

Pruebas:
- Smoke tests backend.
- Tests de integracion de flujos criticos.
- Pruebas de carga ligera simulando limite de cPanel.

Checklist de salida:
- No hay vulnerabilidades criticas abiertas.
- Flujo principal pasa smoke test automatico.

## Fase 6 - Staging y despliegue controlado (3-5 dias)
Objetivo:
- Subir arquitectura completa a entorno staging y luego produccion.

Incluye:
- Staging en cPanel (API + frontend estatico).
- Variables de entorno separadas staging/prod.
- Migraciones SQL versionadas y repetibles.
- Procedimiento de rollback documentado.

Checklist de salida:
- Deploy reproducible en < 30 minutos.
- Rollback validado.
- Monitoreo basico post deploy activo.

## Fase 7 - Go-live y estabilizacion (7 dias)
Objetivo:
- Salida a produccion con monitoreo diario.

Incluye:
- Go-live por ventanas (catalogo primero, luego lectura, luego anime).
- Seguimiento de errores y latencia cada dia.
- Ajuste de TTL e indices segun trafico real.

Metricas de exito:
- Error rate API < 1.5%.
- P95 endpoints de lectura < 500 ms.
- 0 incidencias 508 sostenidas por mas de 5 minutos.

## Backlog Post-MVP
- Recomendaciones personalizadas.
- Busqueda avanzada con ranking.
- Modo offline parcial para novela.
- Analitica editorial avanzada por capitulo.
- A/B testing de UX de lectura.

## Orden de ejecucion recomendado (secuencial)
1. Fase 0
2. Fase 1
3. Fase 2
4. Fase 3
5. Fase 4
6. Fase 5
7. Fase 6
8. Fase 7

## Riesgos principales y mitigacion
- Riesgo: limite de procesos en cPanel.
  Mitigacion: cache fuerte en Redis + cache cliente + rutas ligeras.

- Riesgo: exceso de consultas a DB en listados.
  Mitigacion: indices compuestos + paginacion + TTL largo para catalogo.

- Riesgo: contenido HTML inseguro desde dashboard.
  Mitigacion: whitelist/sanitizador y preferencia markdown/plain.

- Riesgo: drift entre uploader y contrato API.
  Mitigacion: contrato versionado y tests de compatibilidad uploader-api.

## Plan de trabajo inmediato (siguiente iteracion)
Sprint 5 (actual):
- Validar flujo E2E admin completo (crear/editar/eliminar) para novela y manga.
- Revisar invalidacion de cache en todos los mutating endpoints admin.
- Medir Lighthouse mobile en landing/catalogo/detalle/reader y ajustar.
- Actualizar api-contract-v1 con endpoints admin nuevos (GET/PUT/DELETE series y capitulos).

Sprint 6 (siguiente):
- Despliegue staging en cPanel + variables separadas.
- Pruebas smoke y rollback documentado.
- Inicio de fase de seguridad/observabilidad (rate limit, logs estructurados, hardening).

## Regla de seguimiento
- Este roadmap se revisa al cierre de cada sprint.
- Ninguna fase avanza a la siguiente sin checklist de salida completado.
