SET NAMES utf8mb4;

-- Fix: match actual column types
-- usuarios.id = INT(10) UNSIGNED
-- series.id = BIGINT(20) UNSIGNED
-- capitulos.id = BIGINT(20) UNSIGNED

CREATE TABLE IF NOT EXISTS favoritos (
  usuario_id INT UNSIGNED NOT NULL,
  serie_id BIGINT UNSIGNED NOT NULL,
  fecha_agregado DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (usuario_id, serie_id),
  KEY idx_favoritos_serie (serie_id),
  CONSTRAINT fk_favoritos_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT fk_favoritos_serie FOREIGN KEY (serie_id) REFERENCES series(id) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS comentarios (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  capitulo_id BIGINT UNSIGNED NOT NULL,
  usuario_id INT UNSIGNED NULL,
  contenido TEXT NOT NULL,
  es_anonimo TINYINT(1) NOT NULL DEFAULT 0,
  es_aprobado TINYINT(1) NOT NULL DEFAULT 1,
  fecha_creacion DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_comentarios_capitulo_aprobado (capitulo_id, es_aprobado, fecha_creacion),
  KEY idx_comentarios_usuario (usuario_id),
  CONSTRAINT fk_comentarios_capitulo FOREIGN KEY (capitulo_id) REFERENCES capitulos(id) ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT fk_comentarios_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS progreso_lectura (
  usuario_id INT UNSIGNED NOT NULL,
  capitulo_id BIGINT UNSIGNED NOT NULL,
  porcentaje TINYINT UNSIGNED NOT NULL DEFAULT 0,
  ultima_actualizacion DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (usuario_id, capitulo_id),
  KEY idx_progreso_ultima_actualizacion (ultima_actualizacion),
  CONSTRAINT fk_progreso_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT fk_progreso_capitulo FOREIGN KEY (capitulo_id) REFERENCES capitulos(id) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
