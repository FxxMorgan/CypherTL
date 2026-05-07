import { pool } from "../db/mysql.js";

const SITE_URL = "https://cypher.cl";

let sitemapModule = null;

async function getSitemapModule() {
  if (!sitemapModule) {
    try {
      sitemapModule = await import("sitemap");
    } catch {
      return null;
    }
  }
  return sitemapModule;
}

export async function getSitemap(req, res, next) {
  const mod = await getSitemapModule();
  if (!mod) {
    return res.status(501).json({ error: "Sitemap no disponible" });
  }

  const { SitemapStream, streamToPromise } = mod;

  try {
    const smStream = new SitemapStream({ hostname: SITE_URL });

    smStream.write({ url: "/", changefreq: "daily", priority: 1.0 });
    smStream.write({ url: "/catalog", changefreq: "daily", priority: 0.9 });

    const [series] = await pool.query(
      `SELECT id, slug, tipo, updated_at
       FROM series
       WHERE es_publica = 1
       ORDER BY updated_at DESC`
    );

    for (const serie of series) {
      smStream.write({
        url: `/serie/${serie.slug}/${serie.id}`,
        changefreq: "weekly",
        priority: 0.8,
        lastmod: serie.updated_at?.toISOString?.() || undefined,
      });
    }

    const [chapters] = await pool.query(
      `SELECT c.id, c.serie_id, c.numero_capitulo, c.updated_at, s.slug, s.tipo
       FROM capitulos c
       INNER JOIN series s ON s.id = c.serie_id
       WHERE c.es_publicado = 1 AND s.es_publica = 1
       ORDER BY c.updated_at DESC`
    );

    for (const cap of chapters) {
      const readerPath = cap.tipo === "novela" ? "novela" : cap.tipo === "anime" ? "anime" : "manga";
      smStream.write({
        url: `/${readerPath}/${cap.slug}/${cap.serie_id}/${cap.numero_capitulo}`,
        changefreq: "monthly",
        priority: 0.6,
        lastmod: cap.updated_at?.toISOString?.() || undefined,
      });
    }

    smStream.end();
    const sitemap = await streamToPromise(smStream);

    res.setHeader("Content-Type", "application/xml");
    res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=3600");
    res.send(sitemap);
  } catch (error) {
    return next(error);
  }
}
