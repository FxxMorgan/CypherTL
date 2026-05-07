-- CypherTL - Migration 008
-- Community & Gamification (Phase 8 Post-MVP)

-- 1. Respuestas anidadas en comentarios
-- Solo se permitirá un nivel de profundidad (reply_to)
ALTER TABLE `comentarios` ADD COLUMN `parent_id` BIGINT UNSIGNED DEFAULT NULL AFTER `capitulo_id`;
ALTER TABLE `comentarios` ADD CONSTRAINT `fk_comentarios_parent` FOREIGN KEY (`parent_id`) REFERENCES `comentarios`(`id`) ON DELETE CASCADE;

-- 2. Perfiles de usuario (Exhibidor)
CREATE TABLE `perfiles` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `usuario_id` INT UNSIGNED NOT NULL,
  `biografia` VARCHAR(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `exhibidor_ids` JSON DEFAULT NULL, -- Array de series_id que muestra con orgullo
  `creado_en` TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `actualizado_en` TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `usuario_id` (`usuario_id`),
  FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Interacciones en perfiles
CREATE TABLE `perfil_comentarios` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `perfil_id` BIGINT UNSIGNED NOT NULL,
  `autor_id` INT UNSIGNED NOT NULL,
  `contenido` TEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `creado_en` TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  FOREIGN KEY (`perfil_id`) REFERENCES `perfiles`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`autor_id`) REFERENCES `usuarios`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `perfil_likes` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `perfil_id` BIGINT UNSIGNED NOT NULL,
  `autor_id` INT UNSIGNED NOT NULL,
  `creado_en` TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_perfil_like` (`perfil_id`, `autor_id`),
  FOREIGN KEY (`perfil_id`) REFERENCES `perfiles`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`autor_id`) REFERENCES `usuarios`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Sistema de Progreso (Gamificación)
CREATE TABLE `usuario_estadisticas` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `usuario_id` INT UNSIGNED NOT NULL,
  `minutos_leidos` INT UNSIGNED DEFAULT 0,
  `capitulos_leidos` INT UNSIGNED DEFAULT 0,
  `obras_biblioteca` INT UNSIGNED DEFAULT 0,
  `comentarios_realizados` INT UNSIGNED DEFAULT 0,
  `actualizado_en` TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `usuario_id` (`usuario_id`),
  FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `insignias` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(50) NOT NULL,
  `nombre` VARCHAR(100) NOT NULL,
  `descripcion` VARCHAR(255) NOT NULL,
  `icono_url` VARCHAR(255) DEFAULT NULL,
  `condicion_tipo` VARCHAR(50) NOT NULL, -- Ej: 'MINUTOS_LEIDOS', 'OBRAS_BIBLIOTECA'
  `condicion_valor` INT UNSIGNED NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `usuario_insignias` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `usuario_id` INT UNSIGNED NOT NULL,
  `insignia_id` INT UNSIGNED NOT NULL,
  `obtenida_en` TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_usuario_insignia` (`usuario_id`, `insignia_id`),
  FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`insignia_id`) REFERENCES `insignias`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insertar insignias de muestra
INSERT INTO `insignias` (`slug`, `nombre`, `descripcion`, `condicion_tipo`, `condicion_valor`) VALUES
('lector-novato', 'Lector Novato', 'Has leído tus primeros 10 capítulos', 'CAPITULOS_LEIDOS', 10),
('lector-voraz', 'Lector Voraz', 'Has leído más de 100 capítulos', 'CAPITULOS_LEIDOS', 100),
('bibliotecario', 'Bibliotecario', 'Has guardado 5 obras en tu biblioteca', 'OBRAS_BIBLIOTECA', 5),
('comentarista', 'Analista', 'Has dejado 10 comentarios', 'COMENTARIOS_REALIZADOS', 10);
