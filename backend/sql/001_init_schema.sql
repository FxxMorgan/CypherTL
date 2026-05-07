SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS series (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug VARCHAR(180) NOT NULL,
  titulo VARCHAR(220) NOT NULL,
  tipo ENUM('novela','manga','anime') NOT NULL,
  estado ENUM('en_emision','finalizada','pausada','cancelada') NOT NULL DEFAULT 'en_emision',
  sinopsis MEDIUMTEXT NULL,
  portada_url VARCHAR(1024) NULL,
  banner_url VARCHAR(1024) NULL,
  generos_json LONGTEXT NULL CHECK (generos_json IS NULL OR JSON_VALID(generos_json)),
  idioma CHAR(5) NOT NULL DEFAULT 'es',
  es_publica TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_series_slug (slug),
  KEY idx_series_tipo_publica_updated (tipo, es_publica, updated_at),
  KEY idx_series_estado_updated (estado, updated_at),
  KEY idx_series_titulo (titulo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS capitulos (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  serie_id BIGINT UNSIGNED NOT NULL,
  numero_capitulo DECIMAL(8,2) NOT NULL,
  numero_volumen INT UNSIGNED NULL,
  titulo VARCHAR(220) NOT NULL,
  resumen TEXT NULL,
  es_publicado TINYINT(1) NOT NULL DEFAULT 1,
  fecha_publicacion DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  payload_json LONGTEXT NULL CHECK (payload_json IS NULL OR JSON_VALID(payload_json)),
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_capitulo_serie_numero (serie_id, numero_capitulo),
  KEY idx_capitulos_serie_publicado_numero (serie_id, es_publicado, numero_capitulo),
  KEY idx_capitulos_serie_publicado_fecha (serie_id, es_publicado, fecha_publicacion),
  KEY idx_capitulos_fecha_publicacion (fecha_publicacion),
  CONSTRAINT fk_capitulos_serie
    FOREIGN KEY (serie_id) REFERENCES series(id)
    ON DELETE CASCADE
    ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS capitulo_assets (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  capitulo_id BIGINT UNSIGNED NOT NULL,
  tipo_asset ENUM('imagen','video_hls','video_mp4','audio','subtitulo','thumbnail','otro') NOT NULL,
  url VARCHAR(1024) NOT NULL,
  posicion INT UNSIGNED NOT NULL DEFAULT 1,
  mime_type VARCHAR(100) NULL,
  duracion_segundos DECIMAL(10,3) NULL,
  ancho INT UNSIGNED NULL,
  alto INT UNSIGNED NULL,
  metadata_json LONGTEXT NULL CHECK (metadata_json IS NULL OR JSON_VALID(metadata_json)),
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_asset_capitulo_tipo_posicion (capitulo_id, tipo_asset, posicion),
  KEY idx_assets_capitulo_posicion (capitulo_id, posicion),
  KEY idx_assets_tipo (tipo_asset),
  CONSTRAINT fk_assets_capitulo
    FOREIGN KEY (capitulo_id) REFERENCES capitulos(id)
    ON DELETE CASCADE
    ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
