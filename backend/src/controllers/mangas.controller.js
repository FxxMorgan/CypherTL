import { pool } from "../db/mysql.js";
import { deleteByPatterns, getOrSetCache } from "../utils/cache.js";
import { slugify } from "../utils/slug.js";

const CACHE_TTL_MANGA_LIST = 3600;
const CACHE_TTL_MANGA_DETAIL = 1800;
const CACHE_TTL_MANGA_CHAPTERS = 900;

const VALID_TYPES = new Set(["novela", "manga", "anime"]);
const VALID_ESTADOS = new Set(["en_emision", "finalizada", "pausada", "cancelada"]);

function parsePositiveInt(value, fallback, max) {
  const parsed = Number.parseInt(String(value ?? ""), 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }
  return Math.min(parsed, max);
}

function normalizeType(value) {
  if (!value) {
    return null;
  }
  const normalized = String(value).toLowerCase().trim();
  return VALID_TYPES.has(normalized) ? normalized : null;
}

function normalizeEstado(value) {
  if (!value) {
    return "en_emision";
  }
  const normalized = String(value).toLowerCase().trim();
  return VALID_ESTADOS.has(normalized) ? normalized : "en_emision";
}

async function resolveUniqueSlug(baseSlug) {
  let slug = baseSlug || "serie";
  let suffix = 1;

  while (true) {
    const [rows] = await pool.query("SELECT id FROM series WHERE slug = ? LIMIT 1", [slug]);
    if (rows.length === 0) {
      return slug;
    }
    suffix += 1;
    slug = `${baseSlug}-${suffix}`;
  }
}

export async function listMangas(req, res, next) {
  try {
    const type = normalizeType(req.query.type);
    const estado = req.query.estado ? normalizeEstado(req.query.estado) : null;
    const search = String(req.query.search || req.query.q || "").trim();
    const genero = String(req.query.genero || req.query.genre || "").trim();
    const page = parsePositiveInt(req.query.page, 1, 100000);
    const limit = parsePositiveInt(req.query.limit, 20, 100);
    const offset = (page - 1) * limit;

    const cacheKey = [
      "v1:mangas:list",
      `type=${type || "all"}`,
      `estado=${estado || "all"}`,
      `search=${search ? encodeURIComponent(search.toLowerCase()) : "none"}`,
      `genero=${genero ? encodeURIComponent(genero.toLowerCase()) : "none"}`,
      `page=${page}`,
      `limit=${limit}`,
    ].join(":");

    const { data } = await getOrSetCache(cacheKey, CACHE_TTL_MANGA_LIST, async () => {
      const whereParts = ["s.es_publica = 1"];
      const params = [];

      if (type) {
        whereParts.push("s.tipo = ?");
        params.push(type);
      }

      if (estado) {
        whereParts.push("s.estado = ?");
        params.push(estado);
      }

      if (search) {
        whereParts.push("(s.titulo LIKE ? OR s.sinopsis LIKE ?)");
        const like = `%${search}%`;
        params.push(like, like);
      }

      if (genero) {
        // generos_json is stored as JSON string in many setups; LIKE works reliably across MySQL/MariaDB types.
        whereParts.push("LOWER(COALESCE(s.generos_json, '')) LIKE ?");
        params.push(`%\"${genero.toLowerCase()}\"%`);
      }

      const whereClause = `WHERE ${whereParts.join(" AND ")}`;

      const [rows] = await pool.query(
        `
          SELECT
            s.id,
            s.slug,
            s.titulo,
            s.tipo,
            s.estado,
            s.sinopsis,
            s.portada_url,
            s.banner_url,
            s.idioma,
            s.updated_at,
            sc.nombre AS scan_nombre,
            sc.slug AS scan_slug
          FROM series s
          LEFT JOIN scans sc ON sc.id = s.scan_id
          ${whereClause}
          ORDER BY s.updated_at DESC
          LIMIT ? OFFSET ?
        `,
        [...params, limit, offset]
      );

      const [countRows] = await pool.query(
        `SELECT COUNT(*) AS total FROM series s ${whereClause}`,
        params
      );

      return {
        page,
        limit,
        total: Number(countRows[0]?.total || 0),
        items: rows,
      };
    });

    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
}

export async function getMangaById(req, res, next) {
  try {
    const mangaId = Number.parseInt(req.params.id, 10);
    if (!Number.isFinite(mangaId) || mangaId <= 0) {
      return res.status(400).json({ error: "id invalido" });
    }

    const isAdmin = Boolean(req.user?.role && req.user.role !== "user");
    const visibilityFilter = isAdmin ? "" : "AND s.es_publica = 1";

    const cacheKey = `v1:mangas:${mangaId}:admin=${isAdmin}`;
    const { data } = await getOrSetCache(cacheKey, CACHE_TTL_MANGA_DETAIL, async () => {
      const [rows] = await pool.query(
        `
          SELECT
            s.id,
            s.slug,
            s.titulo,
            s.tipo,
            s.estado,
            s.sinopsis,
            s.portada_url,
            s.banner_url,
            s.generos_json,
            s.idioma,
            s.updated_at,
            sc.nombre AS scan_nombre,
            sc.slug AS scan_slug,
            (
              SELECT COUNT(*)
              FROM capitulos c
              WHERE c.serie_id = s.id ${isAdmin ? "" : "AND c.es_publicado = 1"}
            ) AS total_chapters
          FROM series s
          LEFT JOIN scans sc ON sc.id = s.scan_id
          WHERE s.id = ? ${visibilityFilter}
          LIMIT 1
        `,
        [mangaId]
      );

      if (rows.length === 0) {
        return null;
      }

      const item = rows[0];
      let generos = [];
      if (item.generos_json) {
        try {
          const parsed = JSON.parse(item.generos_json);
          if (Array.isArray(parsed)) {
            generos = parsed;
          }
        } catch {
          generos = [];
        }
      }

      delete item.generos_json;
      return { ...item, generos };
    });

    if (!data) {
      return res.status(404).json({ error: "Manga no encontrado" });
    }

    return res.status(200).json(data);
  } catch (error) {
    return next(error);
  }
}

export async function listMangaChapters(req, res, next) {
  try {
    const mangaId = Number.parseInt(req.params.id, 10);
    if (!Number.isFinite(mangaId) || mangaId <= 0) {
      return res.status(400).json({ error: "id invalido" });
    }

    const page = parsePositiveInt(req.query.page, 1, 100000);
    const limit = parsePositiveInt(req.query.limit, 30, 100);
    const offset = (page - 1) * limit;

    const isAdmin = Boolean(req.user?.role && req.user.role !== "user");
    const visibilityFilter = isAdmin ? "" : "AND c.es_publicado = 1";

    const cacheKey = `v1:mangas:${mangaId}:chapters:page=${page}:limit=${limit}:admin=${isAdmin}`;

    const { data } = await getOrSetCache(cacheKey, CACHE_TTL_MANGA_CHAPTERS, async () => {
      const [rows] = await pool.query(
        `
          SELECT
            c.id,
            c.serie_id,
            c.numero_capitulo,
            c.numero_volumen,
            c.titulo,
            c.resumen,
            c.fecha_publicacion,
            (
              SELECT LEFT(t.contenido, 220)
              FROM capitulo_texto t
              WHERE t.capitulo_id = c.id
              LIMIT 1
            ) AS preview_text,
            (
              SELECT a.url
              FROM capitulo_assets a
              WHERE a.capitulo_id = c.id AND a.tipo_asset = 'imagen'
              ORDER BY a.posicion ASC
              LIMIT 1
            ) AS cover_page_url
          FROM capitulos c
          WHERE c.serie_id = ? ${visibilityFilter}
          ORDER BY c.numero_capitulo ASC
          LIMIT ? OFFSET ?
        `,
        [mangaId, limit, offset]
      );

      const [countRows] = await pool.query(
        `
          SELECT COUNT(*) AS total
          FROM capitulos c
          WHERE c.serie_id = ? ${visibilityFilter}
        `,
        [mangaId]
      );

      return {
        manga_id: mangaId,
        page,
        limit,
        total: Number(countRows[0]?.total || 0),
        items: rows,
      };
    });

    return res.status(200).json(data);
  } catch (error) {
    return next(error);
  }
}

export async function createManga(req, res, next) {
  try {
    const title = String(req.body.title || "").trim();
    if (!title) {
      return res.status(400).json({ error: "title es obligatorio" });
    }

    const type = normalizeType(req.body.type) || "manga";
    const estado = normalizeEstado(req.body.estado);
    const synopsis = req.body.synopsis ? String(req.body.synopsis) : null;
    const idioma = req.body.idioma ? String(req.body.idioma).slice(0, 5) : "es";

    const status = String(req.body.status || "published").toLowerCase();
    const esPublica = status === "published" ? 1 : 0;

    const inputSlug = req.body.slug ? String(req.body.slug) : title;
    const baseSlug = slugify(inputSlug) || `serie-${Date.now()}`;
    const slug = await resolveUniqueSlug(baseSlug);

    const [result] = await pool.query(
      `
        INSERT INTO series (
          slug, titulo, tipo, estado, sinopsis, idioma, es_publica
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
      [slug, title, type, estado, synopsis, idioma, esPublica]
    );

    await deleteByPatterns(["v1:mangas:list:*"]);

    return res.status(201).json({
      id: result.insertId,
      slug,
      title,
      type,
      estado,
      synopsis,
      status: esPublica ? "published" : "draft",
    });
  } catch (error) {
    return next(error);
  }
}
