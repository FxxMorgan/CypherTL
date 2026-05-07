import { pool } from "../db/mysql.js";
import { evaluateAndGrantBadges } from "../utils/badge-engine.js";

/**
 * Ensures a `perfiles` row exists for the given userId.
 * Returns the perfil_id (either existing or newly created).
 */
async function ensureProfileRow(userId, conn = pool) {
  const [rows] = await conn.query("SELECT id FROM perfiles WHERE usuario_id = ?", [userId]);
  if (rows.length > 0) return rows[0].id;
  const [ins] = await conn.query("INSERT INTO perfiles (usuario_id) VALUES (?)", [userId]);
  return ins.insertId;
}

// GET /v1/profiles/:userId
export async function getProfile(req, res, next) {
  try {
    const userId = parseInt(req.params.userId);
    if (isNaN(userId) || userId <= 0) return res.status(400).json({ error: "userId inválido" });

    // If the user is viewing their OWN profile, evaluate badges first
    // and ensure a profile row exists
    if (req.user?.id === userId) {
      await ensureProfileRow(userId);
      await evaluateAndGrantBadges(userId);
    }

    // Buscar usuario base
    const [userRows] = await pool.query(
      `SELECT u.id, u.nombre_visible, u.avatar_url, u.badge_equipada, u.tema_preferido, u.created_at as fecha_creacion,
              p.id as perfil_id, p.biografia, p.exhibidor_ids,
              (SELECT GROUP_CONCAT(i.slug SEPARATOR ',') FROM usuario_insignias ui JOIN insignias i ON ui.insignia_id = i.id WHERE ui.usuario_id = ?) as insignias,
              (SELECT i2.nombre FROM insignias i2 WHERE i2.slug = u.badge_equipada LIMIT 1) as badge_nombre
       FROM usuarios u
       LEFT JOIN perfiles p ON u.id = p.usuario_id
       WHERE u.id = ?`,
      [userId, userId]
    );

    if (userRows.length === 0) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    const data = userRows[0];

    // Estadísticas calculadas en vivo desde las tablas reales
    const [[statsRow]] = await pool.query(
      `SELECT
        COALESCE((SELECT SUM(porcentaje) FROM progreso_lectura WHERE usuario_id = ?), 0) as minutos_leidos,
        COALESCE((SELECT COUNT(*) FROM progreso_lectura WHERE usuario_id = ? AND porcentaje >= 90), 0) as capitulos_leidos,
        COALESCE((SELECT COUNT(*) FROM favoritos WHERE usuario_id = ?), 0) as obras_biblioteca,
        COALESCE((SELECT COUNT(*) FROM comentarios WHERE usuario_id = ?), 0) +
        COALESCE((SELECT COUNT(*) FROM perfil_comentarios WHERE autor_id = ?), 0) as comentarios_realizados`,
      [userId, userId, userId, userId, userId]
    );

    // Likes count
    let likesCount = 0;
    if (data.perfil_id) {
      const [[lc]] = await pool.query("SELECT COUNT(*) as cnt FROM perfil_likes WHERE perfil_id = ?", [data.perfil_id]);
      likesCount = lc.cnt;
    }

    let exhibidorObras = [];

    // Si tiene exhibidor_ids JSON, traer datos resumen de las series
    if (data.exhibidor_ids) {
      let ids;
      try {
        ids = typeof data.exhibidor_ids === 'string' ? JSON.parse(data.exhibidor_ids) : data.exhibidor_ids;
      } catch (e) {
        ids = [];
      }

      if (Array.isArray(ids) && ids.length > 0) {
        // Sanitise: only allow numeric IDs, cap at 5
        const safeIds = ids.filter(id => Number.isInteger(id) && id > 0).slice(0, 5);
        if (safeIds.length > 0) {
          const placeholders = safeIds.map(() => '?').join(',');
          const [obrasRows] = await pool.query(
            `SELECT id, titulo, portada_url, tipo FROM series WHERE id IN (${placeholders})`,
            safeIds
          );
          exhibidorObras = obrasRows;
        }
      }
    }

    // Traer comentarios del perfil (including equipped badge)
    const [comentariosRows] = await pool.query(
      `SELECT pc.id, pc.contenido, pc.creado_en, u.nombre_visible, u.id as autor_id, u.avatar_url,
              u.badge_equipada,
              (SELECT i2.nombre FROM insignias i2 WHERE i2.slug = u.badge_equipada LIMIT 1) as badge_nombre,
              (SELECT GROUP_CONCAT(isg.slug SEPARATOR ',') FROM usuario_insignias ui JOIN insignias isg ON ui.insignia_id = isg.id WHERE ui.usuario_id = u.id) as insignias
       FROM perfil_comentarios pc
       JOIN usuarios u ON pc.autor_id = u.id
       WHERE pc.perfil_id = ?
       ORDER BY pc.creado_en DESC LIMIT 20`,
      [data.perfil_id || 0]
    );

    // Revisar si yo le di like
    let userLiked = false;
    if (req.user?.id && data.perfil_id) {
       const [likesRows] = await pool.query("SELECT 1 FROM perfil_likes WHERE perfil_id = ? AND autor_id = ?", [data.perfil_id, req.user.id]);
       userLiked = likesRows.length > 0;
    }

    // Build all badge details for the frontend
    let badgeDetails = [];
    if (data.insignias) {
      const slugs = data.insignias.split(",");
      if (slugs.length > 0) {
        const ph = slugs.map(() => '?').join(',');
        const [badgeRows] = await pool.query(
          `SELECT slug, nombre, descripcion, icono_url, condicion_tipo, condicion_valor FROM insignias WHERE slug IN (${ph})`,
          slugs
        );
        badgeDetails = badgeRows;
      }
    }

    // Also fetch ALL available badges for the challenges section
    const [allBadges] = await pool.query(
      `SELECT slug, nombre, descripcion, icono_url, condicion_tipo, condicion_valor FROM insignias ORDER BY condicion_valor ASC`
    );

    res.json({
      success: true,
      profile: {
        user_id: userId,
        nombre_visible: data.nombre_visible,
        avatar_url: data.avatar_url || null,
        fecha_creacion: data.fecha_creacion,
        biografia: data.biografia || "",
        estadisticas: {
          minutos_leidos: statsRow.minutos_leidos || 0,
          capitulos_leidos: statsRow.capitulos_leidos || 0,
          obras_biblioteca: statsRow.obras_biblioteca || 0,
          comentarios_realizados: statsRow.comentarios_realizados || 0,
        },
        insignias: data.insignias ? data.insignias.split(",") : [],
        insignias_detalle: badgeDetails,
        desafios: allBadges,
        badge_equipada: data.badge_equipada || null,
        badge_nombre: data.badge_nombre || null,
        exhibidor: exhibidorObras,
        likes_count: likesCount,
        user_liked: userLiked
      },
      comments: comentariosRows.map(c => ({
        ...c,
        insignias: c.insignias ? c.insignias.split(",") : [],
      }))
    });

  } catch (error) {
    next(error);
  }
}

// POST /v1/profiles/settings
export async function updateProfile(req, res, next) {
  try {
    const userId = req.user.id;
    const rawBio = req.body.biografia;
    // Sanitize biography: trim, cap at 500 chars, strip control characters
    const biografia = typeof rawBio === 'string'
      ? rawBio.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '').trim().slice(0, 500) || null
      : null;
    const rawIds = req.body.exhibidor_ids;
    // Sanitize exhibidor_ids: must be an array of positive integers, max 5
    let exhibidorIds = null;
    if (Array.isArray(rawIds)) {
      exhibidorIds = rawIds
        .map(id => parseInt(id))
        .filter(id => Number.isInteger(id) && id > 0)
        .slice(0, 5);
    }

    const exhibidorJson = exhibidorIds ? JSON.stringify(exhibidorIds) : '[]';

    // Upsert perfil — use INSERT ... ON DUPLICATE KEY UPDATE
    await pool.query(
      `INSERT INTO perfiles (usuario_id, biografia, exhibidor_ids)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE biografia = VALUES(biografia), exhibidor_ids = VALUES(exhibidor_ids)`,
      [userId, biografia, exhibidorJson]
    );

    res.json({ success: true });
  } catch (error) {
    next(error);
  }
}

// POST /v1/profiles/:userId/like
export async function toggleLike(req, res, next) {
  try {
    const targetUserId = parseInt(req.params.userId);
    const likerId = req.user.id;

    if (isNaN(targetUserId) || targetUserId <= 0) return res.status(400).json({ error: "userId inválido" });
    if (likerId === targetUserId) return res.status(400).json({ error: "No puedes darte like a ti mismo" });

    const profileId = await ensureProfileRow(targetUserId);

    const [existing] = await pool.query("SELECT id FROM perfil_likes WHERE perfil_id = ? AND autor_id = ?", [profileId, likerId]);

    if (existing.length > 0) {
      await pool.query("DELETE FROM perfil_likes WHERE id = ?", [existing[0].id]);
      res.json({ success: true, liked: false });
    } else {
      await pool.query("INSERT INTO perfil_likes (perfil_id, autor_id) VALUES (?, ?)", [profileId, likerId]);
      res.json({ success: true, liked: true });
    }
  } catch (error) {
    next(error);
  }
}

// POST /v1/profiles/:userId/comments
export async function addProfileComment(req, res, next) {
  try {
    const targetUserId = parseInt(req.params.userId);
    const autorId = req.user.id;
    const rawContent = req.body.content || "";

    if (isNaN(targetUserId) || targetUserId <= 0) return res.status(400).json({ error: "userId inválido" });

    // Sanitize: strip control chars, trim, enforce length
    const content = rawContent.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '').trim();
    if (!content || content.length > 1000) return res.status(400).json({ error: "Contenido inválido (máx 1000 caracteres)" });

    const profileId = await ensureProfileRow(targetUserId);

    const [ins] = await pool.query("INSERT INTO perfil_comentarios (perfil_id, autor_id, contenido) VALUES (?, ?, ?)", [profileId, autorId, content]);

    res.json({ success: true, id: ins.insertId });
  } catch (error) {
    next(error);
  }
}

// POST /v1/profiles/avatar
export async function uploadAvatar(req, res, next) {
  try {
    if (!req.file) return res.status(400).json({ error: "No se recibió ningún archivo" });

    // Validate file type server-side
    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedMimes.includes(req.file.mimetype)) {
      return res.status(400).json({ error: "Tipo de archivo no permitido. Solo JPG, PNG, WebP o GIF." });
    }

    const avatarPath = `/uploads/${req.file.filename}`;
    await pool.query("UPDATE usuarios SET avatar_url = ? WHERE id = ?", [avatarPath, req.user.id]);
    res.json({ success: true, avatar_url: avatarPath });
  } catch (error) {
    next(error);
  }
}

// PUT /v1/profiles/badge — Equip/unequip a badge
export async function equipBadge(req, res, next) {
  try {
    const userId = req.user.id;
    const badgeSlug = typeof req.body.badge_slug === 'string' ? req.body.badge_slug.trim() : null;

    if (badgeSlug) {
      // Verify the user actually earned this badge
      const [owned] = await pool.query(
        `SELECT ui.id FROM usuario_insignias ui
         JOIN insignias i ON i.id = ui.insignia_id
         WHERE ui.usuario_id = ? AND i.slug = ? LIMIT 1`,
        [userId, badgeSlug]
      );
      if (owned.length === 0) {
        return res.status(400).json({ error: "No tienes esta insignia" });
      }
    }

    await pool.query("UPDATE usuarios SET badge_equipada = ? WHERE id = ?", [badgeSlug, userId]);
    return res.json({ success: true, badge_equipada: badgeSlug });
  } catch (error) {
    next(error);
  }
}

// PUT /v1/profiles/theme — Save theme preference
export async function updateTheme(req, res, next) {
  try {
    const userId = req.user.id;
    const validThemes = ["light", "dark", "system"];
    const theme = validThemes.includes(req.body.theme) ? req.body.theme : "system";
    await pool.query("UPDATE usuarios SET tema_preferido = ? WHERE id = ?", [theme, userId]);
    return res.json({ success: true, tema_preferido: theme });
  } catch (error) {
    next(error);
  }
}
