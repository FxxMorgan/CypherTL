-- Migration: Add reportes_capitulos table and extend progreso_lectura
-- Run this manually if upgrading an existing database.

CREATE TABLE IF NOT EXISTS reportes_capitulos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  capitulo_id INT NOT NULL,
  usuario_id INT NULL,
  tipo_issue VARCHAR(50) NOT NULL,
  descripcion TEXT NULL,
  creado_en DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_capitulo (capitulo_id)
);

-- Add columns to progreso_lectura if they don't exist (MariaDB-safe)
-- If ALTER fails because columns already exist, that's OK.
ALTER TABLE progreso_lectura 
  ADD COLUMN IF NOT EXISTS pagina_actual INT NULL,
  ADD COLUMN IF NOT EXISTS scroll_posicion INT NULL;
