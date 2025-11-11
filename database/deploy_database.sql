-- Deployment Script untuk IoT Authentication Matching Database
-- Script ini akan membuat database, user, dan menjalankan semua setup yang diperlukan

-- ==============================================
-- 1. SETUP DATABASE DAN USER
-- ==============================================

-- Membuat database (jika belum ada)
-- Note: Jalankan sebagai superuser (postgres)
SELECT 'CREATE DATABASE iot_auth_matching'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'iot_auth_matching')\gexec

-- Membuat user untuk aplikasi (optional - sesuaikan dengan kebutuhan)
-- CREATE USER iot_app_user WITH PASSWORD 'secure_password_here';
-- GRANT CONNECT ON DATABASE iot_auth_matching TO iot_app_user;

-- ==============================================
-- 2. CONNECT KE DATABASE
-- ==============================================

\c iot_auth_matching;

-- ==============================================
-- 3. GRANT PERMISSIONS (jika menggunakan user khusus)
-- ==============================================

-- GRANT USAGE ON SCHEMA public TO iot_app_user;
-- GRANT CREATE ON SCHEMA public TO iot_app_user;
-- GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO iot_app_user;
-- GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO iot_app_user;
-- GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public TO iot_app_user;

-- ==============================================
-- 4. ENABLE EXTENSIONS (jika diperlukan)
-- ==============================================

-- Enable UUID extension jika diperlukan
-- CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enable pgcrypto untuk hashing jika diperlukan
-- CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==============================================
-- 5. VERIFY SETUP
-- ==============================================

-- Cek apakah database berhasil dibuat
SELECT current_database() as database_name;

-- Cek apakah user berhasil dibuat (jika menggunakan user khusus)
-- SELECT current_user as current_user;

-- Cek extensions yang tersedia
SELECT extname, extversion FROM pg_extension;

-- ==============================================
-- 6. SETUP COMPLETION MESSAGE
-- ==============================================

DO $$
BEGIN
    RAISE NOTICE '==============================================';
    RAISE NOTICE 'IoT Authentication Matching Database Setup';
    RAISE NOTICE '==============================================';
    RAISE NOTICE 'Database: %', current_database();
    RAISE NOTICE 'User: %', current_user;
    RAISE NOTICE 'Timestamp: %', now();
    RAISE NOTICE '==============================================';
    RAISE NOTICE 'Setup completed successfully!';
    RAISE NOTICE 'Next steps:';
    RAISE NOTICE '1. Run database_schema.sql to create tables';
    RAISE NOTICE '2. Run sample_data_and_queries.sql for testing';
    RAISE NOTICE '==============================================';
END $$;
