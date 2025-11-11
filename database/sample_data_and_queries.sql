-- Sample Data dan Queries untuk IoT Authentication Matching System
-- File ini berisi contoh data dan query untuk testing database

-- ==============================================
-- 1. SAMPLE DATA INSERT
-- ==============================================

-- Insert data ke master_vendor
INSERT INTO master_vendor (roll, authenticity, marketing_code, tanggal_kirim, nama_vendor) VALUES
('ROLL001', 'AUTH001', 'MC001', '2024-01-15', 'Vendor A'),
('ROLL002', 'AUTH002', 'MC002', '2024-01-16', 'Vendor A'),
('ROLL003', 'AUTH003', 'MC003', '2024-01-17', 'Vendor B'),
('ROLL004', 'AUTH004', 'MC004', '2024-01-18', 'Vendor B'),
('ROLL005', 'AUTH005', 'MC005', '2024-01-19', 'Vendor C'),
('ROLL006', 'AUTH006', 'MC006', '2024-01-20', 'Vendor A'),
('ROLL007', 'AUTH007', 'MC007', '2024-01-21', 'Vendor C'),
('ROLL008', 'AUTH008', 'MC008', '2024-01-22', 'Vendor B');

-- Insert data ke warehouse_rm
INSERT INTO warehouse_rm (transfer_id, authenticity, transfer_date) VALUES
('TRF001', 'AUTH001', '2024-01-20'),
('TRF002', 'AUTH002', '2024-01-21'),
('TRF003', 'AUTH003', '2024-01-22'),
('TRF004', 'AUTH004', '2024-01-23'),
('TRF005', 'AUTH005', '2024-01-24'),
('TRF006', 'AUTH006', '2024-01-25'),
('TRF007', 'AUTH007', '2024-01-26'),
('TRF008', 'AUTH008', '2024-01-27');

-- Insert data ke line_produksi
INSERT INTO line_produksi (manufacture_id, sku_barcode, first_authenticity_code, last_authenticity_code) VALUES
('MFG001', 'SKU001', 'AUTH001', 'AUTH002'),
('MFG002', 'SKU002', 'AUTH003', 'AUTH004'),
('MFG003', 'SKU003', 'AUTH005', 'AUTH006'),
('MFG004', 'SKU004', 'AUTH007', 'AUTH008'),
('MFG005', 'SKU005', 'AUTH001', 'AUTH003'),
('MFG006', 'SKU006', 'AUTH004', 'AUTH005');

-- Insert data ke scanner_kamera
INSERT INTO scanner_kamera (manufacture_id, authenticity_first_scanned, authenticity_last_scanned, first_scanned_at, last_scanned_at) VALUES
('MFG001', 'AUTH001', 'AUTH002', '2024-01-25 08:00:00', '2024-01-25 10:30:00'),
('MFG002', 'AUTH003', 'AUTH004', '2024-01-26 09:15:00', '2024-01-26 11:45:00'),
('MFG003', 'AUTH005', 'AUTH006', '2024-01-27 07:30:00', '2024-01-27 12:00:00'),
('MFG004', 'AUTH007', 'AUTH008', '2024-01-28 08:45:00', '2024-01-28 13:15:00'),
('MFG005', 'AUTH001', 'AUTH003', '2024-01-29 10:00:00', '2024-01-29 14:30:00');

-- ==============================================
-- 2. QUERIES UNTUK TESTING DAN REPORTING
-- ==============================================

-- Query 1: Melihat semua data tracking authenticity
SELECT 
    mv.roll,
    mv.authenticity,
    mv.nama_vendor,
    mv.tanggal_kirim,
    wr.transfer_id,
    wr.transfer_date,
    lp.manufacture_id,
    lp.sku_barcode,
    sk.first_scanned_at,
    sk.last_scanned_at
FROM master_vendor mv
LEFT JOIN warehouse_rm wr ON mv.authenticity = wr.authenticity
LEFT JOIN line_produksi lp ON wr.authenticity = lp.first_authenticity_code 
    OR wr.authenticity = lp.last_authenticity_code
LEFT JOIN scanner_kamera sk ON lp.manufacture_id = sk.manufacture_id
ORDER BY mv.tanggal_kirim;

-- Query 2: Summary per vendor
SELECT 
    nama_vendor,
    COUNT(*) as total_authenticity_codes,
    COUNT(DISTINCT roll) as total_rolls,
    MIN(tanggal_kirim) as first_delivery,
    MAX(tanggal_kirim) as last_delivery
FROM master_vendor
GROUP BY nama_vendor
ORDER BY total_authenticity_codes DESC;

-- Query 3: Tracking authenticity yang sudah di-scan
SELECT 
    mv.authenticity,
    mv.nama_vendor,
    lp.manufacture_id,
    lp.sku_barcode,
    sk.first_scanned_at,
    sk.last_scanned_at,
    EXTRACT(EPOCH FROM (sk.last_scanned_at - sk.first_scanned_at))/60 as duration_minutes
FROM master_vendor mv
JOIN warehouse_rm wr ON mv.authenticity = wr.authenticity
JOIN line_produksi lp ON wr.authenticity = lp.first_authenticity_code 
    OR wr.authenticity = lp.last_authenticity_code
JOIN scanner_kamera sk ON lp.manufacture_id = sk.manufacture_id
ORDER BY sk.first_scanned_at;

-- Query 4: Authenticity yang belum di-scan
SELECT 
    mv.authenticity,
    mv.nama_vendor,
    wr.transfer_id,
    wr.transfer_date,
    lp.manufacture_id,
    lp.sku_barcode
FROM master_vendor mv
JOIN warehouse_rm wr ON mv.authenticity = wr.authenticity
JOIN line_produksi lp ON wr.authenticity = lp.first_authenticity_code 
    OR wr.authenticity = lp.last_authenticity_code
LEFT JOIN scanner_kamera sk ON lp.manufacture_id = sk.manufacture_id
WHERE sk.manufacture_id IS NULL;

-- Query 5: Performance per hari scanning
SELECT 
    DATE(first_scanned_at) as scan_date,
    COUNT(DISTINCT manufacture_id) as total_manufacture_scanned,
    COUNT(DISTINCT authenticity_first_scanned) as total_authenticity_scanned,
    AVG(EXTRACT(EPOCH FROM (last_scanned_at - first_scanned_at))/60) as avg_duration_minutes
FROM scanner_kamera
GROUP BY DATE(first_scanned_at)
ORDER BY scan_date;

-- Query 6: Mismatch detection - authenticity yang tidak konsisten
SELECT 
    lp.manufacture_id,
    lp.first_authenticity_code as line_first_auth,
    lp.last_authenticity_code as line_last_auth,
    sk.authenticity_first_scanned as scanner_first_auth,
    sk.authenticity_last_scanned as scanner_last_auth,
    CASE 
        WHEN lp.first_authenticity_code != sk.authenticity_first_scanned 
             OR lp.last_authenticity_code != sk.authenticity_last_scanned 
        THEN 'MISMATCH'
        ELSE 'MATCH'
    END as status
FROM line_produksi lp
JOIN scanner_kamera sk ON lp.manufacture_id = sk.manufacture_id;

-- Query 7: Vendor performance analysis
SELECT 
    mv.nama_vendor,
    COUNT(DISTINCT mv.authenticity) as total_codes_supplied,
    COUNT(DISTINCT wr.transfer_id) as total_transfers,
    COUNT(DISTINCT lp.manufacture_id) as total_manufacture_used,
    COUNT(DISTINCT sk.manufacture_id) as total_manufacture_scanned,
    ROUND(
        (COUNT(DISTINCT sk.manufacture_id)::DECIMAL / 
         NULLIF(COUNT(DISTINCT lp.manufacture_id), 0)) * 100, 2
    ) as scanning_completion_rate
FROM master_vendor mv
LEFT JOIN warehouse_rm wr ON mv.authenticity = wr.authenticity
LEFT JOIN line_produksi lp ON wr.authenticity = lp.first_authenticity_code 
    OR wr.authenticity = lp.last_authenticity_code
LEFT JOIN scanner_kamera sk ON lp.manufacture_id = sk.manufacture_id
GROUP BY mv.nama_vendor
ORDER BY scanning_completion_rate DESC;

-- Query 8: Timeline tracking untuk authenticity tertentu
SELECT 
    'Vendor Delivery' as stage,
    mv.authenticity,
    mv.tanggal_kirim as event_date,
    mv.nama_vendor as details
FROM master_vendor mv
WHERE mv.authenticity = 'AUTH001'

UNION ALL

SELECT 
    'Warehouse Transfer' as stage,
    wr.authenticity,
    wr.transfer_date as event_date,
    wr.transfer_id as details
FROM warehouse_rm wr
WHERE wr.authenticity = 'AUTH001'

UNION ALL

SELECT 
    'Production Line' as stage,
    lp.first_authenticity_code as authenticity,
    lp.created_at::DATE as event_date,
    lp.manufacture_id || ' - ' || lp.sku_barcode as details
FROM line_produksi lp
WHERE lp.first_authenticity_code = 'AUTH001' OR lp.last_authenticity_code = 'AUTH001'

UNION ALL

SELECT 
    'Scanner Reading' as stage,
    sk.authenticity_first_scanned as authenticity,
    sk.first_scanned_at::DATE as event_date,
    sk.manufacture_id || ' - First: ' || sk.first_scanned_at::TIME as details
FROM scanner_kamera sk
JOIN line_produksi lp ON sk.manufacture_id = lp.manufacture_id
WHERE lp.first_authenticity_code = 'AUTH001' OR lp.last_authenticity_code = 'AUTH001'

ORDER BY event_date;

-- ==============================================
-- 3. QUERIES UNTUK MAINTENANCE DAN MONITORING
-- ==============================================

-- Query untuk melihat ukuran tabel
SELECT 
    schemaname,
    tablename,
    attname,
    n_distinct,
    correlation
FROM pg_stats
WHERE schemaname = 'public'
ORDER BY tablename, attname;

-- Query untuk melihat foreign key constraints
SELECT
    tc.table_name, 
    kcu.column_name, 
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name 
FROM 
    information_schema.table_constraints AS tc 
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name
      AND tc.table_schema = kcu.table_schema
    JOIN information_schema.constraint_column_usage AS ccu
      ON ccu.constraint_name = tc.constraint_name
      AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' 
    AND tc.table_schema='public'
ORDER BY tc.table_name;

-- Query untuk monitoring performa index
SELECT 
    indexname,
    tablename,
    indexdef
FROM pg_indexes
WHERE schemaname = 'public'
ORDER BY tablename, indexname;

-- ==============================================
-- 4. STORED PROCEDURES UNTUK OPERASI UMUM
-- ==============================================

-- Function untuk menambahkan authenticity baru dari vendor
CREATE OR REPLACE FUNCTION add_vendor_authenticity(
    p_roll VARCHAR(50),
    p_authenticity VARCHAR(100),
    p_marketing_code VARCHAR(50),
    p_tanggal_kirim DATE,
    p_nama_vendor VARCHAR(100)
)
RETURNS INTEGER AS $$
DECLARE
    new_id INTEGER;
BEGIN
    INSERT INTO master_vendor (roll, authenticity, marketing_code, tanggal_kirim, nama_vendor)
    VALUES (p_roll, p_authenticity, p_marketing_code, p_tanggal_kirim, p_nama_vendor)
    RETURNING id INTO new_id;
    
    RETURN new_id;
END;
$$ LANGUAGE plpgsql;

-- Function untuk transfer dari warehouse
CREATE OR REPLACE FUNCTION transfer_from_warehouse(
    p_transfer_id VARCHAR(50),
    p_authenticity VARCHAR(100),
    p_transfer_date DATE
)
RETURNS INTEGER AS $$
DECLARE
    new_id INTEGER;
BEGIN
    INSERT INTO warehouse_rm (transfer_id, authenticity, transfer_date)
    VALUES (p_transfer_id, p_authenticity, p_transfer_date)
    RETURNING id INTO new_id;
    
    RETURN new_id;
END;
$$ LANGUAGE plpgsql;

-- Function untuk menambahkan data scanning
CREATE OR REPLACE FUNCTION add_scanning_data(
    p_manufacture_id VARCHAR(50),
    p_authenticity_first_scanned VARCHAR(100),
    p_authenticity_last_scanned VARCHAR(100),
    p_first_scanned_at TIMESTAMP,
    p_last_scanned_at TIMESTAMP
)
RETURNS INTEGER AS $$
DECLARE
    new_id INTEGER;
BEGIN
    INSERT INTO scanner_kamera (manufacture_id, authenticity_first_scanned, authenticity_last_scanned, first_scanned_at, last_scanned_at)
    VALUES (p_manufacture_id, p_authenticity_first_scanned, p_authenticity_last_scanned, p_first_scanned_at, p_last_scanned_at)
    RETURNING id INTO new_id;
    
    RETURN new_id;
END;
$$ LANGUAGE plpgsql;

-- ==============================================
-- 5. CONTOH PENGGUNAAN STORED PROCEDURES
-- ==============================================

-- Contoh penggunaan function
-- SELECT add_vendor_authenticity('ROLL009', 'AUTH009', 'MC009', '2024-01-30', 'Vendor D');
-- SELECT transfer_from_warehouse('TRF009', 'AUTH009', '2024-01-31');
-- SELECT add_scanning_data('MFG007', 'AUTH009', 'AUTH009', '2024-02-01 08:00:00', '2024-02-01 10:00:00');
