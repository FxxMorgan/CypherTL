SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- Unified users schema compatibility layer
ALTER TABLE usuarios
	ADD COLUMN IF NOT EXISTS rol ENUM('user', 'superadmin', 'admin', 'editor') NOT NULL DEFAULT 'user' AFTER password_hash,
	ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(1024) NULL DEFAULT NULL AFTER nombre_visible,
	ADD COLUMN IF NOT EXISTS badge_equipada VARCHAR(50) DEFAULT NULL AFTER avatar_url,
	ADD COLUMN IF NOT EXISTS tema_preferido ENUM('light','dark','system') NOT NULL DEFAULT 'system' AFTER badge_equipada;

-- Keep legacy admin accounts in sync with unified usuarios table when the old table exists
SET @admins_exists := (
	SELECT COUNT(*)
	FROM information_schema.TABLES
	WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'admins'
);
SET @admins_sql := IF(@admins_exists > 0,
	'INSERT INTO usuarios (email, password_hash, rol, nombre_visible, is_active) SELECT email, password_hash, role, CONCAT(''Admin_'', SUBSTRING_INDEX(email, ''@'', 1)), is_active FROM admins ON DUPLICATE KEY UPDATE rol = VALUES(rol), password_hash = VALUES(password_hash), is_active = VALUES(is_active)',
	'SELECT 1'
);
PREPARE stmt_admins FROM @admins_sql;
EXECUTE stmt_admins;
DEALLOCATE PREPARE stmt_admins;

-- Comment threading compatibility
ALTER TABLE comentarios
	ADD COLUMN IF NOT EXISTS parent_id BIGINT UNSIGNED DEFAULT NULL AFTER capitulo_id;

SET @fk_exists := (
	SELECT COUNT(*)
	FROM information_schema.TABLE_CONSTRAINTS
	WHERE CONSTRAINT_SCHEMA = DATABASE()
		AND TABLE_NAME = 'comentarios'
		AND CONSTRAINT_NAME = 'fk_comentarios_parent'
);
SET @sql := IF(@fk_exists = 0,
	'ALTER TABLE comentarios ADD CONSTRAINT fk_comentarios_parent FOREIGN KEY (parent_id) REFERENCES comentarios(id) ON DELETE CASCADE',
	'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Profile system used by PublicProfile and ProfileSettings
CREATE TABLE IF NOT EXISTS perfiles (
	id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
	usuario_id INT UNSIGNED NOT NULL,
	biografia VARCHAR(500) DEFAULT NULL,
	exhibidor_ids JSON DEFAULT NULL,
	creado_en TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	actualizado_en TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
	PRIMARY KEY (id),
	UNIQUE KEY uq_perfiles_usuario (usuario_id),
	CONSTRAINT fk_perfiles_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS perfil_comentarios (
	id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
	perfil_id BIGINT UNSIGNED NOT NULL,
	autor_id INT UNSIGNED NOT NULL,
	contenido TEXT NOT NULL,
	creado_en TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	PRIMARY KEY (id),
	KEY idx_perfil_comentarios_perfil (perfil_id, creado_en),
	CONSTRAINT fk_perfil_comentarios_perfil FOREIGN KEY (perfil_id) REFERENCES perfiles(id) ON DELETE CASCADE,
	CONSTRAINT fk_perfil_comentarios_autor FOREIGN KEY (autor_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS perfil_likes (
	id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
	perfil_id BIGINT UNSIGNED NOT NULL,
	autor_id INT UNSIGNED NOT NULL,
	creado_en TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	PRIMARY KEY (id),
	UNIQUE KEY uk_perfil_like (perfil_id, autor_id),
	CONSTRAINT fk_perfil_likes_perfil FOREIGN KEY (perfil_id) REFERENCES perfiles(id) ON DELETE CASCADE,
	CONSTRAINT fk_perfil_likes_autor FOREIGN KEY (autor_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS usuario_estadisticas (
	id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
	usuario_id INT UNSIGNED NOT NULL,
	minutos_leidos INT UNSIGNED DEFAULT 0,
	capitulos_leidos INT UNSIGNED DEFAULT 0,
	obras_biblioteca INT UNSIGNED DEFAULT 0,
	comentarios_realizados INT UNSIGNED DEFAULT 0,
	actualizado_en TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
	PRIMARY KEY (id),
	UNIQUE KEY uq_usuario_estadisticas_usuario (usuario_id),
	CONSTRAINT fk_usuario_estadisticas_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Badge system
CREATE TABLE IF NOT EXISTS insignias (
	id INT UNSIGNED NOT NULL AUTO_INCREMENT,
	slug VARCHAR(50) NOT NULL,
	nombre VARCHAR(100) NOT NULL,
	descripcion VARCHAR(255) NOT NULL,
	icono_url VARCHAR(255) DEFAULT NULL,
	condicion_tipo VARCHAR(50) NOT NULL,
	condicion_valor INT UNSIGNED NOT NULL,
	PRIMARY KEY (id),
	UNIQUE KEY uq_insignias_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS usuario_insignias (
	id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
	usuario_id INT UNSIGNED NOT NULL,
	insignia_id INT UNSIGNED NOT NULL,
	obtenida_en TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	PRIMARY KEY (id),
	UNIQUE KEY uk_usuario_insignia (usuario_id, insignia_id),
	CONSTRAINT fk_usuario_insignias_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
	CONSTRAINT fk_usuario_insignias_insignia FOREIGN KEY (insignia_id) REFERENCES insignias(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO insignias (slug, nombre, descripcion, condicion_tipo, condicion_valor) VALUES
('lector-novato', 'Lector Novato', 'Has leído tus primeros 10 capítulos', 'CAPITULOS_LEIDOS', 10),
('lector-voraz', 'Lector Voraz', 'Has leído más de 100 capítulos', 'CAPITULOS_LEIDOS', 100),
('bibliotecario', 'Bibliotecario', 'Has guardado 5 obras en tu biblioteca', 'OBRAS_BIBLIOTECA', 5),
('comentarista', 'Analista', 'Has dejado 10 comentarios', 'COMENTARIOS_REALIZADOS', 10);

-- Scan groups
CREATE TABLE IF NOT EXISTS scans (
	id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
	slug VARCHAR(100) NOT NULL,
	nombre VARCHAR(200) NOT NULL,
	descripcion TEXT DEFAULT NULL,
	logo_url VARCHAR(1024) DEFAULT NULL,
	banner_url VARCHAR(1024) DEFAULT NULL,
	sitio_web VARCHAR(500) DEFAULT NULL,
	creador_id INT UNSIGNED NOT NULL,
	es_verificado TINYINT(1) NOT NULL DEFAULT 0,
	created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
	PRIMARY KEY (id),
	UNIQUE KEY uq_scans_slug (slug),
	KEY idx_scans_creador (creador_id),
	CONSTRAINT fk_scans_creador FOREIGN KEY (creador_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS scan_miembros (
	scan_id BIGINT UNSIGNED NOT NULL,
	usuario_id INT UNSIGNED NOT NULL,
	rol ENUM('owner','editor','member') NOT NULL DEFAULT 'member',
	unido_en DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	PRIMARY KEY (scan_id, usuario_id),
	KEY idx_scan_miembros_usuario (usuario_id),
	CONSTRAINT fk_scanm_scan FOREIGN KEY (scan_id) REFERENCES scans(id) ON DELETE CASCADE,
	CONSTRAINT fk_scanm_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE series
	ADD COLUMN IF NOT EXISTS scan_id BIGINT UNSIGNED DEFAULT NULL AFTER es_publica,
	ADD COLUMN IF NOT EXISTS aprobada TINYINT(1) NOT NULL DEFAULT 1 AFTER scan_id;

SET @series_fk_exists := (
	SELECT COUNT(*)
	FROM information_schema.TABLE_CONSTRAINTS
	WHERE CONSTRAINT_SCHEMA = DATABASE()
		AND TABLE_NAME = 'series'
		AND CONSTRAINT_NAME = 'fk_series_scan'
);
SET @series_sql := IF(@series_fk_exists = 0,
	'ALTER TABLE series ADD CONSTRAINT fk_series_scan FOREIGN KEY (scan_id) REFERENCES scans(id) ON DELETE SET NULL',
	'SELECT 1'
);
PREPARE stmt2 FROM @series_sql;
EXECUTE stmt2;
DEALLOCATE PREPARE stmt2;

SET FOREIGN_KEY_CHECKS = 1;
