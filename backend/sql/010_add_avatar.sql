SET NAMES utf8mb4;
-- Add avatar_url column to usuarios if it doesn't exist
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(1024) NULL DEFAULT NULL AFTER nombre_visible;
