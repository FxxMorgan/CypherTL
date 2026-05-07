SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS admins (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('superadmin', 'admin', 'editor') NOT NULL DEFAULT 'editor',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_admins_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insertar un admin por defecto (contraseña: admin123)
-- hash bcrypt de 'admin123'
INSERT IGNORE INTO admins (email, password_hash, role, is_active)
VALUES ('admin@cypher.test', '$2a$10$wE8s4bM0vLh6Q20hDPOtPezq7R1.wKqXJ7FjZcK3y.92Lg.6xR6Bq', 'superadmin', 1);

SET FOREIGN_KEY_CHECKS = 1;