# Cypher Backend (Express + MariaDB + Redis)

Backend headless para Cypher, optimizado para hosting compartido con limite de procesos.

## Objetivos
- Cero SSR en backend: solo API JSON.
- Cache-aside obligatorio en rutas GET.
- Invalida cache en POST/PUT/DELETE.
- Compatible con uploader Python (POST /v1/mangas y POST /v1/chapters).

## Comandos
- Instalar dependencias: npm install
- Desarrollo: npm run dev
- Produccion: npm start
- Verificar sintaxis: npm run check

## Variables
Copia `.env.example` como `.env` y ajusta credenciales de MariaDB/Redis.

## Esquema SQL
Ejecuta el script:

- `sql/001_init_schema.sql`
- `sql/002_novel_chapter_content.sql`

## Endpoints base
- `GET /health`
- `GET /v1/mangas`
- `GET /v1/mangas/:id`
- `GET /v1/mangas/:id/chapters`
- `GET /v1/chapters/:id`
- `POST /v1/mangas` (auth opcional por Bearer)
- `POST /v1/chapters` (auth opcional por Bearer)
- `POST /v1/admin/novels/:novelId/chapters` (auth opcional por Bearer)

## Crear capitulo de novela ligera (Dashboard)
Endpoint pensado para el panel de administracion web.

Request:

```json
{
	"chapter_number": 42,
	"title": "El Eco del Vacio",
	"summary": "Kael entra al nivel prohibido.",
	"content": "Texto completo del capitulo...",
	"content_format": "markdown",
	"status": "published",
	"publish_at": "2026-04-23T22:00:00Z"
}
```

Notas:
- `content_format`: `plain`, `markdown` o `html`.
- `status`: `draft` o `published`.
- El endpoint hace upsert por `(novelId, chapter_number)` para evitar duplicados.
- Al guardar, invalida cache de listados, detalle de serie y detalle de capitulo.
