-- Test Script untuk IoT Authentication Matching Database
-- Script ini berisi test cases untuk memvalidasi database berfungsi dengan benar

-- ==============================================
-- 1. BASIC CONNECTIVITY TEST
-- ==============================================

DO $$
BEGIN
    RAISE NOTICE '==============================================';
    RAISE NOTICE 'Starting Database Tests';
    RAISE NOTICE '==============================================';
    RAISE NOTICE 'Database: %', current_database();
    RAISE NOTICE 'User: %', current_user;
    RAISE NOTICE 'Timestamp: %', now();
    RAISE NOTICE '==============================================';
END $$;

-- ==============================================
-- 2. TABLE EXISTENCE TEST
-- ==============================================

DO $$
DECLARE
    table_count INTEGER;
    expected_tables TEXT[] := ARRAY['master_vendor', 'warehouse_rm', 'line_produksi', 'scanner_kamera', 'audit_log'];
    table_name TEXT;
BEGIN
    RAISE NOTICE 'Testing table existence...';
    
    FOREACH table_name IN ARRAY expected_tables
    LOOP
        SELECT COUNT(*) INTO table_count
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = table_name;
        
        IF table_count = 1 THEN
            RAISE NOTICE '✓ Table % exists', table_name;
        ELSE
            RAISE NOTICE '✗ Table % NOT found!', table_name;
        END IF;
    END LOOP;
END $$;

-- ==============================================
-- 3. FOREIGN KEY CONSTRAINTS TEST
-- ==============================================

DO $$
DECLARE
    fk_count INTEGER;
    expected_fks INTEGER := 4; -- Expected number of foreign keys
BEGIN
    RAISE NOTICE 'Testing foreign key constraints...';
    
    SELECT COUNT(*) INTO fk_count
    FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu
        ON tc.constraint_name = kcu.constraint_name
    WHERE tc.constraint_type = 'FOREIGN KEY'
    AND tc.table_schema = 'public';
    
    IF fk_count >= expected_fks THEN
        RAISE NOTICE '✓ Foreign key constraints: % (expected: %)', fk_count, expected_fks;
    ELSE
        RAISE NOTICE '✗ Foreign key constraints: % (expected: %)', fk_count, expected_fks;
    END IF;
END $$;

-- ==============================================
-- 4. INDEXES TEST
-- ==============================================

DO $$
DECLARE
    index_count INTEGER;
    expected_indexes INTEGER := 15; -- Expected minimum number of indexes
BEGIN
    RAISE NOTICE 'Testing indexes...';
    
    SELECT COUNT(*) INTO index_count
    FROM pg_indexes
    WHERE schemaname = 'public';
    
    IF index_count >= expected_indexes THEN
        RAISE NOTICE '✓ Indexes: % (expected: %)', index_count, expected_indexes;
    ELSE
        RAISE NOTICE '✗ Indexes: % (expected: %)', index_count, expected_indexes;
    END IF;
END $$;

-- ==============================================
-- 5. VIEWS TEST
-- ==============================================

DO $$
DECLARE
    view_count INTEGER;
    expected_views TEXT[] := ARRAY['v_authenticity_tracking', 'v_vendor_summary'];
    view_name TEXT;
BEGIN
    RAISE NOTICE 'Testing views...';
    
    FOREACH view_name IN ARRAY expected_views
    LOOP
        SELECT COUNT(*) INTO view_count
        FROM information_schema.views 
        WHERE table_schema = 'public' 
        AND table_name = view_name;
        
        IF view_count = 1 THEN
            RAISE NOTICE '✓ View % exists', view_name;
        ELSE
            RAISE NOTICE '✗ View % NOT found!', view_name;
        END IF;
    END LOOP;
END $$;

-- ==============================================
-- 6. FUNCTIONS TEST
-- ==============================================

DO $$
DECLARE
    func_count INTEGER;
    expected_functions TEXT[] := ARRAY['add_vendor_authenticity', 'transfer_from_warehouse', 'add_scanning_data'];
    func_name TEXT;
BEGIN
    RAISE NOTICE 'Testing functions...';
    
    FOREACH func_name IN ARRAY expected_functions
    LOOP
        SELECT COUNT(*) INTO func_count
        FROM information_schema.routines 
        WHERE routine_schema = 'public' 
        AND routine_name = func_name
        AND routine_type = 'FUNCTION';
        
        IF func_count = 1 THEN
            RAISE NOTICE '✓ Function % exists', func_name;
        ELSE
            RAISE NOTICE '✗ Function % NOT found!', func_name;
        END IF;
    END LOOP;
END $$;

-- ==============================================
-- 7. DATA INTEGRITY TEST
-- ==============================================

DO $$
DECLARE
    master_count INTEGER;
    warehouse_count INTEGER;
    line_count INTEGER;
    scanner_count INTEGER;
BEGIN
    RAISE NOTICE 'Testing data integrity...';
    
    -- Count records in each table
    SELECT COUNT(*) INTO master_count FROM master_vendor;
    SELECT COUNT(*) INTO warehouse_count FROM warehouse_rm;
    SELECT COUNT(*) INTO line_count FROM line_produksi;
    SELECT COUNT(*) INTO scanner_count FROM scanner_kamera;
    
    RAISE NOTICE 'Master Vendor records: %', master_count;
    RAISE NOTICE 'Warehouse RM records: %', warehouse_count;
    RAISE NOTICE 'Line Produksi records: %', line_count;
    RAISE NOTICE 'Scanner Kamera records: %', scanner_count;
    
    -- Test foreign key relationships
    IF warehouse_count <= master_count THEN
        RAISE NOTICE '✓ Warehouse records <= Master records';
    ELSE
        RAISE NOTICE '✗ Warehouse records > Master records (FK violation possible)';
    END IF;
    
    IF scanner_count <= line_count THEN
        RAISE NOTICE '✓ Scanner records <= Line records';
    ELSE
        RAISE NOTICE '✗ Scanner records > Line records (FK violation possible)';
    END IF;
END $$;

-- ==============================================
-- 8. FUNCTIONALITY TEST
-- ==============================================

DO $$
DECLARE
    test_authenticity VARCHAR(100) := 'TEST_AUTH_001';
    test_roll VARCHAR(50) := 'TEST_ROLL_001';
    test_vendor VARCHAR(100) := 'Test Vendor';
    new_id INTEGER;
BEGIN
    RAISE NOTICE 'Testing functionality...';
    
    -- Test add_vendor_authenticity function
    BEGIN
        SELECT add_vendor_authenticity(
            test_roll,
            test_authenticity,
            'TEST_MC',
            CURRENT_DATE,
            test_vendor
        ) INTO new_id;
        
        IF new_id > 0 THEN
            RAISE NOTICE '✓ add_vendor_authenticity function works (ID: %)', new_id;
        ELSE
            RAISE NOTICE '✗ add_vendor_authenticity function failed';
        END IF;
        
        -- Clean up test data
        DELETE FROM master_vendor WHERE authenticity = test_authenticity;
        
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE '✗ add_vendor_authenticity function error: %', SQLERRM;
    END;
END $$;

-- ==============================================
-- 9. VIEW FUNCTIONALITY TEST
-- ==============================================

DO $$
DECLARE
    tracking_count INTEGER;
    summary_count INTEGER;
BEGIN
    RAISE NOTICE 'Testing view functionality...';
    
    -- Test v_authenticity_tracking view
    BEGIN
        SELECT COUNT(*) INTO tracking_count FROM v_authenticity_tracking;
        RAISE NOTICE '✓ v_authenticity_tracking view works (% records)', tracking_count;
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE '✗ v_authenticity_tracking view error: %', SQLERRM;
    END;
    
    -- Test v_vendor_summary view
    BEGIN
        SELECT COUNT(*) INTO summary_count FROM v_vendor_summary;
        RAISE NOTICE '✓ v_vendor_summary view works (% records)', summary_count;
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE '✗ v_vendor_summary view error: %', SQLERRM;
    END;
END $$;

-- ==============================================
-- 10. PERFORMANCE TEST
-- ==============================================

DO $$
DECLARE
    start_time TIMESTAMP;
    end_time TIMESTAMP;
    duration INTERVAL;
BEGIN
    RAISE NOTICE 'Testing performance...';
    
    -- Test query performance
    start_time := clock_timestamp();
    
    PERFORM COUNT(*) 
    FROM master_vendor mv
    LEFT JOIN warehouse_rm wr ON mv.authenticity = wr.authenticity
    LEFT JOIN line_produksi lp ON wr.authenticity = lp.first_authenticity_code 
        OR wr.authenticity = lp.last_authenticity_code
    LEFT JOIN scanner_kamera sk ON lp.manufacture_id = sk.manufacture_id;
    
    end_time := clock_timestamp();
    duration := end_time - start_time;
    
    IF duration < INTERVAL '1 second' THEN
        RAISE NOTICE '✓ Complex join query performance: % (Good)', duration;
    ELSE
        RAISE NOTICE '⚠ Complex join query performance: % (Slow)', duration;
    END IF;
END $$;

-- ==============================================
-- 11. SECURITY TEST
-- ==============================================

DO $$
DECLARE
    has_ssl BOOLEAN;
    has_encryption BOOLEAN;
BEGIN
    RAISE NOTICE 'Testing security settings...';
    
    -- Check SSL (if available)
    BEGIN
        SELECT ssl INTO has_ssl FROM pg_stat_ssl WHERE pid = pg_backend_pid();
        IF has_ssl THEN
            RAISE NOTICE '✓ SSL connection enabled';
        ELSE
            RAISE NOTICE '⚠ SSL connection not detected';
        END IF;
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE '⚠ SSL check failed: %', SQLERRM;
    END;
    
    -- Check password encryption
    SELECT setting INTO has_encryption 
    FROM pg_settings 
    WHERE name = 'password_encryption';
    
    IF has_encryption = 'scram-sha-256' THEN
        RAISE NOTICE '✓ Password encryption: scram-sha-256';
    ELSE
        RAISE NOTICE '⚠ Password encryption: %', has_encryption;
    END IF;
END $$;

-- ==============================================
-- 12. SAMPLE QUERIES TEST
-- ==============================================

DO $$
DECLARE
    result_count INTEGER;
BEGIN
    RAISE NOTICE 'Testing sample queries...';
    
    -- Test vendor summary query
    BEGIN
        SELECT COUNT(*) INTO result_count FROM v_vendor_summary;
        RAISE NOTICE '✓ Vendor summary query: % vendors', result_count;
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE '✗ Vendor summary query error: %', SQLERRM;
    END;
    
    -- Test authenticity tracking query
    BEGIN
        SELECT COUNT(*) INTO result_count 
        FROM v_authenticity_tracking 
        WHERE authenticity IS NOT NULL;
        RAISE NOTICE '✓ Authenticity tracking query: % records', result_count;
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE '✗ Authenticity tracking query error: %', SQLERRM;
    END;
    
    -- Test mismatch detection query
    BEGIN
        SELECT COUNT(*) INTO result_count
        FROM line_produksi lp
        JOIN scanner_kamera sk ON lp.manufacture_id = sk.manufacture_id
        WHERE lp.first_authenticity_code != sk.authenticity_first_scanned 
           OR lp.last_authenticity_code != sk.authenticity_last_scanned;
        RAISE NOTICE '✓ Mismatch detection query: % mismatches found', result_count;
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE '✗ Mismatch detection query error: %', SQLERRM;
    END;
END $$;

-- ==============================================
-- 13. TEST SUMMARY
-- ==============================================

DO $$
BEGIN
    RAISE NOTICE '==============================================';
    RAISE NOTICE 'Database Test Summary';
    RAISE NOTICE '==============================================';
    RAISE NOTICE 'All tests completed. Check results above.';
    RAISE NOTICE 'If you see ✓ marks, the test passed.';
    RAISE NOTICE 'If you see ✗ marks, the test failed.';
    RAISE NOTICE 'If you see ⚠ marks, there are warnings.';
    RAISE NOTICE '==============================================';
    RAISE NOTICE 'For detailed analysis, run individual queries';
    RAISE NOTICE 'from sample_data_and_queries.sql file.';
    RAISE NOTICE '==============================================';
END $$;

-- ==============================================
-- 14. ADDITIONAL VALIDATION QUERIES
-- ==============================================

-- Show table statistics
SELECT 
    schemaname,
    tablename,
    n_tup_ins as inserts,
    n_tup_upd as updates,
    n_tup_del as deletes,
    n_live_tup as live_tuples,
    n_dead_tup as dead_tuples
FROM pg_stat_user_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- Show index usage
SELECT 
    schemaname,
    tablename,
    indexname,
    idx_scan as scans,
    idx_tup_read as tuples_read,
    idx_tup_fetch as tuples_fetched
FROM pg_stat_user_indexes
WHERE schemaname = 'public'
ORDER BY tablename, indexname;

-- Show database size
SELECT 
    pg_size_pretty(pg_database_size(current_database())) as database_size;

-- Show current connections
SELECT 
    count(*) as total_connections,
    count(*) FILTER (WHERE state = 'active') as active_connections,
    count(*) FILTER (WHERE state = 'idle') as idle_connections
FROM pg_stat_activity
WHERE datname = current_database();
