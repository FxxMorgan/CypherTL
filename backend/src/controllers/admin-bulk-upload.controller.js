import { pool } from "../db/mysql.js";
import { deleteByPatterns } from "../utils/cache.js";

/**
 * POST /v1/admin/novels/:novelId/chapters/bulk-txt
 *
 * Accepts multipart/form-data with field "files" (multiple .txt files).
 *
 * Expected TXT format:
 *   Line 1:  # Series Title               (ignored — series is identified by URL param)
 *   Line 2:  (blank)
 *   Line 3:  ## Capitulo N - Chapter Title
 *   Line 4+: Chapter content (plain text / markdown)
 *
 * Each file produces one chapter. The chapter number and title are parsed
 * from line 3. " - español" is appended to the title automatically.
 * Files that fail parsing are reported in the response but don't block others.
 */

function parseTxtChapter(textContent, fileName) {
  const lines = textContent.replace(/\r\n/g, "\n").split("\n");
  if (lines.length < 4) {
    return { error: `Archivo "${fileName}" tiene muy pocas líneas (mín. 4).` };
  }

  // Line 1 (index 0): # Series Title  →  "Series Title - español"
  const seriesTitleRaw = lines[0].replace(/^#+\s*/, "").trim();
  const seriesTitle = seriesTitleRaw
    ? `${seriesTitleRaw} - español`
    : null;

  // Line 3 (index 2): ## Capitulo N - Chapter Name
  const chapterLine = lines[2].trim();
  const match = chapterLine.match(
    /^##?\s*(?:Cap[ií]tulo)\s+(\d+(?:\.\d+)?)\s*[-–—:]\s*(.+)$/i
  );

  if (!match) {
    return {
      error: `No se pudo parsear la línea del capítulo en "${fileName}". Esperado: "## Capitulo N - Título". Encontrado: "${chapterLine.slice(0, 80)}"`,
    };
  }

  const chapterNumber = parseFloat(match[1]);
  // Chapter title is exactly as written — no " - español" added here
  const title = match[2].trim();

  // Content: everything from line 4 (index 3) onward, trimmed
  const content = lines.slice(3).join("\n").trim();

  if (!content) {
    return { error: `Archivo "${fileName}" no tiene contenido después del encabezado.` };
  }

  return { chapterNumber, title, seriesTitle, content };
}

function estimateWords(content) {
  return content.replace(/\s+/g, " ").trim().split(" ").filter(Boolean).length;
}

export async function bulkUploadTxtChapters(req, res, next) {
  try {
    const novelId = parseInt(req.params.novelId);
    if (!novelId || novelId <= 0) {
      return res.status(400).json({ error: "novelId inválido" });
    }

    const files = req.files;
    if (!files || files.length === 0) {
      return res.status(400).json({ error: "No se recibieron archivos .txt" });
    }

    // Validate series exists and is a novel
    const [seriesRows] = await pool.query(
      "SELECT id, tipo, titulo FROM series WHERE id = ? LIMIT 1",
      [novelId]
    );
    if (seriesRows.length === 0) {
      return res.status(404).json({ error: "Novela no encontrada" });
    }
    if (seriesRows[0].tipo !== "novela") {
      return res.status(400).json({ error: "La serie indicada no es de tipo novela" });
    }

    const results = [];
    let successCount = 0;
    let errorCount = 0;

    for (const file of files) {
      const textContent = file.buffer.toString("utf-8");
      const parsed = parseTxtChapter(textContent, file.originalname);

      if (parsed.error) {
        results.push({ file: file.originalname, success: false, error: parsed.error });
        errorCount++;
        continue;
      }

      const { chapterNumber, title, content } = parsed;
      const words = estimateWords(content);
      const readingMinutes = Math.max(1, Math.ceil(words / 220));
      const payloadJson = JSON.stringify({
        source: "bulk-txt",
        kind: "novel_chapter",
        text_format: "markdown",
      });

      let connection;
      try {
        connection = await pool.getConnection();
        await connection.beginTransaction();

        // Check if chapter already exists
        const [existing] = await connection.query(
          "SELECT id FROM capitulos WHERE serie_id = ? AND numero_capitulo = ? LIMIT 1 FOR UPDATE",
          [novelId, chapterNumber]
        );

        let chapterId;
        let created = false;

        if (existing.length > 0) {
          chapterId = existing[0].id;
          await connection.query(
            `UPDATE capitulos SET titulo = ?, es_publicado = 1, fecha_publicacion = NOW(), payload_json = ? WHERE id = ?`,
            [title, payloadJson, chapterId]
          );
        } else {
          const [insertResult] = await connection.query(
            `INSERT INTO capitulos (serie_id, numero_capitulo, titulo, es_publicado, fecha_publicacion, payload_json) VALUES (?, ?, ?, 1, NOW(), ?)`,
            [novelId, chapterNumber, title, payloadJson]
          );
          chapterId = insertResult.insertId;
          created = true;
        }

        await connection.query(
          `INSERT INTO capitulo_texto (capitulo_id, formato, contenido, palabras, minutos_lectura) VALUES (?, 'markdown', ?, ?, ?)
           ON DUPLICATE KEY UPDATE formato = 'markdown', contenido = VALUES(contenido), palabras = VALUES(palabras), minutos_lectura = VALUES(minutos_lectura)`,
          [chapterId, content, words, readingMinutes]
        );

        await connection.commit();

        results.push({
          file: file.originalname,
          success: true,
          chapter_id: chapterId,
          chapter_number: chapterNumber,
          title,
          series_title_parsed: parsed.seriesTitle,
          words,
          reading_minutes: readingMinutes,
          created,
        });
        successCount++;
      } catch (err) {
        if (connection) {
          try { await connection.rollback(); } catch { /* noop */ }
        }
        results.push({
          file: file.originalname,
          success: false,
          error: err.code === "ER_DUP_ENTRY"
            ? `Ya existe un capítulo ${chapterNumber}`
            : (err.message || "Error de base de datos"),
        });
        errorCount++;
      } finally {
        if (connection) connection.release();
      }
    }

    // Bust cache
    await deleteByPatterns([
      "v1:mangas:list:*",
      `v1:mangas:${novelId}`,
      `v1:mangas:${novelId}:chapters:*`,
      `v1:chapters:by-series:${novelId}:*`,
    ]);

    return res.json({
      success: true,
      novel_id: novelId,
      novel_title: seriesRows[0].titulo,
      total: files.length,
      uploaded: successCount,
      errors: errorCount,
      results,
    });
  } catch (error) {
    return next(error);
  }
}
