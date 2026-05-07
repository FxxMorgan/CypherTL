SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- 1. Añadir el rol a la tabla usuarios
ALTER TABLE usuarios ADD COLUMN rol ENUM('user', 'superadmin', 'admin', 'editor') NOT NULL DEFAULT 'user' AFTER password_hash;

-- Nota: Ya que insertamos 'admin' de forma temporal como texto en una query anterior en algunos entornos, 
-- el ENUM lo forzará correctamente si no lo estaba. Si había un varchar, la conversión puede fallar si no estaba mapeado,
-- pero usuarios.rol no existía originalmente en el schema.

-- Migrar de la tabla admins antigua a la tabla usuarios (si existen correos unicos)
-- Si el correo del admin ya existe en usuarios (desde la cuenta shadow), simplemente actualizamos su rol.
-- Si no existe, lo insertamos.
INSERT INTO usuarios (email, password_hash, rol, nombre_visible, is_active)
SELECT email, password_hash, role COLLATE utf8mb4_unicode_ci, CONCAT('Admin_', SUBSTRING_INDEX(email, '@', 1)), is_active
FROM admins
ON DUPLICATE KEY UPDATE 
    rol = VALUES(rol), 
    password_hash = VALUES(password_hash),
    is_active = VALUES(is_active);

-- Opcional: Para evitar conflictos en futuras lecturas si mantenemos el schema, no se borra la tabla inmediatamente 
-- pero se recomienda DROPPearla en producción. Aquí no la dropearemos por seguridad de logs antiguos,
-- pero la ignoraremos a nivel de backend.

SET FOREIGN_KEY_CHECKS = 1;
