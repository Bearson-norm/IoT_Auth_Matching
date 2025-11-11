-- Database Configuration untuk IoT Authentication Matching System
-- File ini berisi konfigurasi dan settings untuk optimasi database

-- ==============================================
-- 1. DATABASE SETTINGS
-- ==============================================

-- Set timezone
SET timezone = 'Asia/Jakarta';

-- Set date format
SET datestyle = 'ISO, DMY';

-- Set locale
SET lc_messages = 'en_US.UTF-8';
SET lc_monetary = 'en_US.UTF-8';
SET lc_numeric = 'en_US.UTF-8';
SET lc_time = 'en_US.UTF-8';

-- ==============================================
-- 2. PERFORMANCE SETTINGS
-- ==============================================

-- Memory settings (sesuaikan dengan kapasitas server)
-- shared_buffers = 256MB (untuk server dengan RAM 1GB)
-- effective_cache_size = 1GB (untuk server dengan RAM 1GB)
-- work_mem = 4MB
-- maintenance_work_mem = 64MB

-- Connection settings
-- max_connections = 100
-- listen_addresses = 'localhost'

-- ==============================================
-- 3. LOGGING SETTINGS
-- ==============================================

-- Enable query logging untuk monitoring
-- log_statement = 'mod'  -- Log INSERT, UPDATE, DELETE
-- log_min_duration_statement = 1000  -- Log queries > 1 second
-- log_line_prefix = '%t [%p]: [%l-1] user=%u,db=%d,app=%a,client=%h '

-- ==============================================
-- 4. SECURITY SETTINGS
-- ==============================================

-- Password encryption
-- password_encryption = scram-sha-256

-- SSL settings
-- ssl = on
-- ssl_cert_file = 'server.crt'
-- ssl_key_file = 'server.key'

-- ==============================================
-- 5. MAINTENANCE SETTINGS
-- ==============================================

-- Auto vacuum settings
-- autovacuum = on
-- autovacuum_max_workers = 3
-- autovacuum_naptime = 1min

-- Checkpoint settings
-- checkpoint_completion_target = 0.9
-- wal_buffers = 16MB

-- ==============================================
-- 6. APPLICATION SPECIFIC SETTINGS
-- ==============================================

-- Set default transaction isolation level
SET default_transaction_isolation = 'read committed';

-- Enable row level security jika diperlukan
-- ALTER TABLE master_vendor ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE warehouse_rm ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE line_produksi ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE scanner_kamera ENABLE ROW LEVEL SECURITY;

-- ==============================================
-- 7. MONITORING QUERIES
-- ==============================================

-- Query untuk monitoring database size
CREATE OR REPLACE VIEW v_database_size AS
SELECT 
    pg_database.datname as database_name,
    pg_size_pretty(pg_database_size(pg_database.datname)) as size
FROM pg_database
WHERE pg_database.datname = current_database();

-- Query untuk monitoring table sizes
CREATE OR REPLACE VIEW v_table_sizes AS
SELECT 
    schemaname,
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size,
    pg_size_pretty(pg_relation_size(schemaname||'.'||tablename)) as table_size,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename) - pg_relation_size(schemaname||'.'||tablename)) as index_size
FROM pg_tables 
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;

-- Query untuk monitoring active connections
CREATE OR REPLACE VIEW v_active_connections AS
SELECT 
    datname as database_name,
    usename as username,
    application_name,
    client_addr,
    state,
    query_start,
    state_change
FROM pg_stat_activity 
WHERE datname = current_database()
    AND state = 'active'
ORDER BY query_start;

-- Query untuk monitoring slow queries
CREATE OR REPLACE VIEW v_slow_queries AS
SELECT 
    query,
    calls,
    total_time,
    mean_time,
    rows
FROM pg_stat_statements 
WHERE query NOT LIKE '%pg_stat_statements%'
ORDER BY mean_time DESC
LIMIT 10;

-- ==============================================
-- 8. BACKUP CONFIGURATION
-- ==============================================

-- Script untuk backup harian (contoh)
/*
-- Backup script untuk Windows (backup_daily.bat)
@echo off
set BACKUP_DIR=C:\backup\iot_auth_matching
set DB_NAME=iot_auth_matching
set DB_USER=postgres
set DATE=%date:~-4,4%%date:~-10,2%%date:~-7,2%

if not exist %BACKUP_DIR% mkdir %BACKUP_DIR%

pg_dump -h localhost -U %DB_USER% -d %DB_NAME% -f %BACKUP_DIR%\backup_%DATE%.sql
pg_dump -h localhost -U %DB_USER% -d %DB_NAME% --schema-only -f %BACKUP_DIR%\schema_%DATE%.sql
pg_dump -h localhost -U %DB_USER% -d %DB_NAME% --data-only -f %BACKUP_DIR%\data_%DATE%.sql

echo Backup completed: %DATE%
*/

-- ==============================================
-- 9. MAINTENANCE PROCEDURES
-- ==============================================

-- Function untuk cleanup data lama (jika diperlukan)
CREATE OR REPLACE FUNCTION cleanup_old_data(days_to_keep INTEGER DEFAULT 90)
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER := 0;
BEGIN
    -- Contoh: hapus audit log yang lebih dari 90 hari
    DELETE FROM audit_log 
    WHERE timestamp < CURRENT_DATE - INTERVAL '%s days' % days_to_keep;
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    
    RAISE NOTICE 'Deleted % old audit log records', deleted_count;
    
    -- Update statistics
    ANALYZE;
    
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Function untuk reindex database
CREATE OR REPLACE FUNCTION reindex_database()
RETURNS VOID AS $$
BEGIN
    RAISE NOTICE 'Starting database reindex...';
    
    -- Reindex semua tabel
    REINDEX DATABASE iot_auth_matching;
    
    -- Update statistics
    ANALYZE;
    
    RAISE NOTICE 'Database reindex completed.';
END;
$$ LANGUAGE plpgsql;

-- ==============================================
-- 10. ALERTING CONFIGURATION
-- ==============================================

-- Function untuk check database health
CREATE OR REPLACE FUNCTION check_database_health()
RETURNS TABLE(
    check_name TEXT,
    status TEXT,
    message TEXT
) AS $$
BEGIN
    -- Check database size
    RETURN QUERY
    SELECT 
        'Database Size'::TEXT,
        CASE 
            WHEN pg_database_size(current_database()) > 1073741824 -- 1GB
            THEN 'WARNING'::TEXT
            ELSE 'OK'::TEXT
        END,
        'Database size: ' || pg_size_pretty(pg_database_size(current_database()));
    
    -- Check active connections
    RETURN QUERY
    SELECT 
        'Active Connections'::TEXT,
        CASE 
            WHEN (SELECT count(*) FROM pg_stat_activity WHERE datname = current_database()) > 80
            THEN 'WARNING'::TEXT
            ELSE 'OK'::TEXT
        END,
        'Active connections: ' || (SELECT count(*) FROM pg_stat_activity WHERE datname = current_database());
    
    -- Check table sizes
    RETURN QUERY
    SELECT 
        'Table Sizes'::TEXT,
        CASE 
            WHEN EXISTS (
                SELECT 1 FROM pg_tables 
                WHERE schemaname = 'public' 
                AND pg_total_relation_size(schemaname||'.'||tablename) > 536870912 -- 512MB
            )
            THEN 'WARNING'::TEXT
            ELSE 'OK'::TEXT
        END,
        'All tables within normal size limits';
END;
$$ LANGUAGE plpgsql;

-- ==============================================
-- 11. USAGE EXAMPLES
-- ==============================================

-- Contoh penggunaan monitoring views
-- SELECT * FROM v_database_size;
-- SELECT * FROM v_table_sizes;
-- SELECT * FROM v_active_connections;
-- SELECT * FROM v_slow_queries;

-- Contoh penggunaan maintenance functions
-- SELECT cleanup_old_data(30); -- Hapus data lebih dari 30 hari
-- SELECT reindex_database();
-- SELECT * FROM check_database_health();

-- ==============================================
-- 12. CONFIGURATION COMPLETION
-- ==============================================

DO $$
BEGIN
    RAISE NOTICE '==============================================';
    RAISE NOTICE 'Database Configuration Applied';
    RAISE NOTICE '==============================================';
    RAISE NOTICE 'Timezone: %', current_setting('timezone');
    RAISE NOTICE 'Date Style: %', current_setting('datestyle');
    RAISE NOTICE 'Transaction Isolation: %', current_setting('default_transaction_isolation');
    RAISE NOTICE '==============================================';
    RAISE NOTICE 'Monitoring views created:';
    RAISE NOTICE '- v_database_size';
    RAISE NOTICE '- v_table_sizes';
    RAISE NOTICE '- v_active_connections';
    RAISE NOTICE '- v_slow_queries';
    RAISE NOTICE '==============================================';
    RAISE NOTICE 'Maintenance functions created:';
    RAISE NOTICE '- cleanup_old_data(days_to_keep)';
    RAISE NOTICE '- reindex_database()';
    RAISE NOTICE '- check_database_health()';
    RAISE NOTICE '==============================================';
END $$;
