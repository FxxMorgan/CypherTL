import React from "react";
import { Helmet } from "react-helmet-async";

export default function SeoHead({ title, description, image, url, schemaData }) {
  const siteName = "Cypher";
  const defaultDesc = "Cypher — Tu portal de novelas, manga y anime. Explora nuestra creciente biblioteca curada por la comunidad.";
  const defaultImage = "https://cypher.cl/poster-global.jpg"; // Cambiar por tu dominio real
  const finalTitle = title ? `${title} | ${siteName}` : siteName;
  const finalDesc = description || defaultDesc;
  const finalImage = image || defaultImage;

  return (
    <Helmet>
      {/* Standar Meta Tags */}
      <title>{finalTitle}</title>
      <meta name="description" content={finalDesc} />

      {/* GEO / Language */}
      <html lang="es" />
      {url && <link rel="alternate" hreflang="es" href={url} />}

      {/* Open Graph / Facebook */}
      <meta property="og:type" content="website" />
      {url && <meta property="og:url" content={url} />}
      <meta property="og:title" content={finalTitle} />
      <meta property="og:description" content={finalDesc} />
      <meta property="og:image" content={finalImage} />
      <meta property="og:site_name" content={siteName} />

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      {url && <meta property="twitter:url" content={url} />}
      <meta name="twitter:title" content={finalTitle} />
      <meta name="twitter:description" content={finalDesc} />
      <meta name="twitter:image" content={finalImage} />

      {/* JSON-LD Structured Data */}
      {schemaData && (
        <script type="application/ld+json">
          {JSON.stringify(schemaData)}
        </script>
      )}
    </Helmet>
  );
}
