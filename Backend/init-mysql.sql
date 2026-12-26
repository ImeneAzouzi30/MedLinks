-- MySQL initialization: create all databases needed by MedLinks microservices
CREATE DATABASE IF NOT EXISTS medicine_db    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS pharmacy_db    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS reservation_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Grant full access to root (already has it) and optionally medlinks user
GRANT ALL PRIVILEGES ON medicine_db.*    TO 'root'@'%';
GRANT ALL PRIVILEGES ON pharmacy_db.*    TO 'root'@'%';
GRANT ALL PRIVILEGES ON reservation_db.* TO 'root'@'%';
FLUSH PRIVILEGES;
