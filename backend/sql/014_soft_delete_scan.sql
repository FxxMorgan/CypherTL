-- Migration 014: Soft delete para capítulos gestionados por scans y banderas de edición en series

ALTER TABLE capitulos 
ADD COLUMN eliminado_por_scan TINYINT(1) DEFAULT 0;

ALTER TABLE series 
ADD COLUMN editado_por_scan_pendiente TINYINT(1) DEFAULT 0;
