SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ═══════════════════════════════════════════════════════
-- Phase 11: Scans, Badge Equipment & Theme Preference
-- ═══════════════════════════════════════════════════════

-- 1. Scans (Translation / Fan Groups)
CREATE TABLE IF NOT EXISTS scans (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug VARCHAR(100) NOT NULL,
  nombre VARCHAR(200) NOT NULL,
  descripcion TEXT,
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

-- 2. Scan membership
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

-- 3. Link series to scans + moderation flag
ALTER TABLE series ADD COLUMN IF NOT EXISTS scan_id BIGINT UNSIGNED DEFAULT NULL;
ALTER TABLE series ADD COLUMN IF NOT EXISTS aprobada TINYINT(1) NOT NULL DEFAULT 1;

-- Safe FK: only add if not exists (MariaDB 10.5+)
-- We use a conditional approach
SET @fk_exists = (SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
  WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = 'series' AND CONSTRAINT_NAME = 'fk_series_scan');
SET @sql = IF(@fk_exists = 0,
  'ALTER TABLE series ADD CONSTRAINT fk_series_scan FOREIGN KEY (scan_id) REFERENCES scans(id) ON DELETE SET NULL',
  'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 4. Badge equipment on user profile
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS badge_equipada VARCHAR(50) DEFAULT NULL;

-- 5. Theme preference
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS tema_preferido ENUM('light','dark','system') NOT NULL DEFAULT 'system';

SET FOREIGN_KEY_CHECKS = 1;
