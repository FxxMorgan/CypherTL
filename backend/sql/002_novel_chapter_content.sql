SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS capitulo_texto (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  capitulo_id BIGINT UNSIGNED NOT NULL,
  formato ENUM('plain','markdown','html') NOT NULL DEFAULT 'markdown',
  contenido LONGTEXT NOT NULL,
  palabras INT UNSIGNED NOT NULL DEFAULT 0,
  minutos_lectura INT UNSIGNED NOT NULL DEFAULT 1,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_capitulo_texto_capitulo (capitulo_id),
  KEY idx_capitulo_texto_minutos (minutos_lectura),
  CONSTRAINT fk_capitulo_texto_capitulo
    FOREIGN KEY (capitulo_id) REFERENCES capitulos(id)
    ON DELETE CASCADE
    ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
