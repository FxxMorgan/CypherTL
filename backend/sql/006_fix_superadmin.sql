SET NAMES utf8mb4;

-- Reset superadmin password to 'admin123' using fresh bcryptjs hash
UPDATE admins
SET password_hash = '$2b$10$.fWZg2w6dKqne//pFsNGn.x0r9dJHQFiUrinPPcLT6KxvFVRNn1ea',
    role = 'superadmin',
    is_active = 1
WHERE email = 'admin@cypher.test';

-- If not exists, insert
INSERT IGNORE INTO admins (email, password_hash, role, is_active)
VALUES ('admin@cypher.test', '$2b$10$.fWZg2w6dKqne//pFsNGn.x0r9dJHQFiUrinPPcLT6KxvFVRNn1ea', 'superadmin', 1);
