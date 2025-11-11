# API Documentation - IoT Authentication Matching System

Dokumentasi API untuk sistem tracking dan matching kode stiker authenticity.

## Database Connection

### Connection String
```
Host: localhost
Port: 5432
Database: iot_auth_matching
Username: postgres (atau user yang telah dibuat)
Password: [sesuaikan dengan konfigurasi]
```

### Connection Parameters
- **SSL Mode**: prefer (atau require untuk production)
- **Connection Timeout**: 30 seconds
- **Command Timeout**: 60 seconds
- **Pool Size**: 10-20 connections

## Database Tables

### 1. Master Vendor
**Table**: `master_vendor`

| Column | Type | Description | Constraints |
|--------|------|-------------|-------------|
| id | SERIAL | Primary key | PRIMARY KEY |
| roll | VARCHAR(50) | Nomor roll vendor | NOT NULL |
| authenticity | VARCHAR(100) | Kode authenticity unik | NOT NULL, UNIQUE |
| marketing_code | VARCHAR(50) | Kode marketing vendor | |
| tanggal_kirim | DATE | Tanggal kirim dari vendor | NOT NULL |
| nama_vendor | VARCHAR(100) | Nama vendor supplier | NOT NULL |
| created_at | TIMESTAMP | Timestamp pembuatan | DEFAULT CURRENT_TIMESTAMP |
| updated_at | TIMESTAMP | Timestamp update | DEFAULT CURRENT_TIMESTAMP |

### 2. Warehouse RM
**Table**: `warehouse_rm`

| Column | Type | Description | Constraints |
|--------|------|-------------|-------------|
| id | SERIAL | Primary key | PRIMARY KEY |
| transfer_id | VARCHAR(50) | ID transfer unik | NOT NULL, UNIQUE |
| authenticity | VARCHAR(100) | Kode authenticity | NOT NULL, FK ke master_vendor |
| transfer_date | DATE | Tanggal transfer | NOT NULL |
| created_at | TIMESTAMP | Timestamp pembuatan | DEFAULT CURRENT_TIMESTAMP |
| updated_at | TIMESTAMP | Timestamp update | DEFAULT CURRENT_TIMESTAMP |

### 3. Line Produksi
**Table**: `line_produksi`

| Column | Type | Description | Constraints |
|--------|------|-------------|-------------|
| id | SERIAL | Primary key | PRIMARY KEY |
| manufacture_id | VARCHAR(50) | ID manufaktur unik | NOT NULL, UNIQUE |
| sku_barcode | VARCHAR(100) | Barcode SKU produk | NOT NULL |
| first_authenticity_code | VARCHAR(100) | Kode authenticity pertama | NOT NULL, FK ke warehouse_rm |
| last_authenticity_code | VARCHAR(100) | Kode authenticity terakhir | NOT NULL, FK ke warehouse_rm |
| created_at | TIMESTAMP | Timestamp pembuatan | DEFAULT CURRENT_TIMESTAMP |
| updated_at | TIMESTAMP | Timestamp update | DEFAULT CURRENT_TIMESTAMP |

### 4. Scanner Kamera
**Table**: `scanner_kamera`

| Column | Type | Description | Constraints |
|--------|------|-------------|-------------|
| id | SERIAL | Primary key | PRIMARY KEY |
| manufacture_id | VARCHAR(50) | ID manufaktur | NOT NULL, FK ke line_produksi |
| authenticity_first_scanned | VARCHAR(100) | Kode authenticity pertama di-scan | NOT NULL |
| authenticity_last_scanned | VARCHAR(100) | Kode authenticity terakhir di-scan | NOT NULL |
| first_scanned_at | TIMESTAMP | Timestamp scan pertama | NOT NULL |
| last_scanned_at | TIMESTAMP | Timestamp scan terakhir | NOT NULL |
| created_at | TIMESTAMP | Timestamp pembuatan | DEFAULT CURRENT_TIMESTAMP |
| updated_at | TIMESTAMP | Timestamp update | DEFAULT CURRENT_TIMESTAMP |

## Stored Procedures

### 1. add_vendor_authenticity()
**Function**: `add_vendor_authenticity(roll, authenticity, marketing_code, tanggal_kirim, nama_vendor)`

**Parameters**:
- `p_roll` VARCHAR(50) - Nomor roll vendor
- `p_authenticity` VARCHAR(100) - Kode authenticity
- `p_marketing_code` VARCHAR(50) - Kode marketing
- `p_tanggal_kirim` DATE - Tanggal kirim
- `p_nama_vendor` VARCHAR(100) - Nama vendor

**Returns**: INTEGER - ID record yang baru dibuat

**Example**:
```sql
SELECT add_vendor_authenticity('ROLL001', 'AUTH001', 'MC001', '2024-01-15', 'Vendor A');
```

### 2. transfer_from_warehouse()
**Function**: `transfer_from_warehouse(transfer_id, authenticity, transfer_date)`

**Parameters**:
- `p_transfer_id` VARCHAR(50) - ID transfer
- `p_authenticity` VARCHAR(100) - Kode authenticity
- `p_transfer_date` DATE - Tanggal transfer

**Returns**: INTEGER - ID record yang baru dibuat

**Example**:
```sql
SELECT transfer_from_warehouse('TRF001', 'AUTH001', '2024-01-20');
```

### 3. add_scanning_data()
**Function**: `add_scanning_data(manufacture_id, authenticity_first_scanned, authenticity_last_scanned, first_scanned_at, last_scanned_at)`

**Parameters**:
- `p_manufacture_id` VARCHAR(50) - ID manufaktur
- `p_authenticity_first_scanned` VARCHAR(100) - Kode authenticity pertama
- `p_authenticity_last_scanned` VARCHAR(100) - Kode authenticity terakhir
- `p_first_scanned_at` TIMESTAMP - Timestamp scan pertama
- `p_last_scanned_at` TIMESTAMP - Timestamp scan terakhir

**Returns**: INTEGER - ID record yang baru dibuat

**Example**:
```sql
SELECT add_scanning_data('MFG001', 'AUTH001', 'AUTH002', '2024-01-25 08:00:00', '2024-01-25 10:30:00');
```

## Views

### 1. v_authenticity_tracking
**View**: `v_authenticity_tracking`

**Description**: View lengkap untuk tracking authenticity dari vendor hingga scanning

**Columns**:
- roll, authenticity, marketing_code, tanggal_kirim, nama_vendor (dari master_vendor)
- transfer_id, transfer_date (dari warehouse_rm)
- manufacture_id, sku_barcode, first_authenticity_code, last_authenticity_code (dari line_produksi)
- authenticity_first_scanned, authenticity_last_scanned, first_scanned_at, last_scanned_at (dari scanner_kamera)

**Example**:
```sql
SELECT * FROM v_authenticity_tracking WHERE authenticity = 'AUTH001';
```

### 2. v_vendor_summary
**View**: `v_vendor_summary`

**Description**: Summary performa per vendor

**Columns**:
- nama_vendor
- total_authenticity_codes
- total_transfers
- total_manufacture_ids
- total_scanned_manufacture_ids
- first_delivery_date
- last_delivery_date

**Example**:
```sql
SELECT * FROM v_vendor_summary ORDER BY total_authenticity_codes DESC;
```

## Common Queries

### 1. Get All Authenticity Codes
```sql
SELECT 
    mv.authenticity,
    mv.nama_vendor,
    mv.tanggal_kirim,
    wr.transfer_id,
    lp.manufacture_id,
    sk.first_scanned_at
FROM master_vendor mv
LEFT JOIN warehouse_rm wr ON mv.authenticity = wr.authenticity
LEFT JOIN line_produksi lp ON wr.authenticity = lp.first_authenticity_code 
    OR wr.authenticity = lp.last_authenticity_code
LEFT JOIN scanner_kamera sk ON lp.manufacture_id = sk.manufacture_id
ORDER BY mv.tanggal_kirim DESC;
```

### 2. Get Unscanned Authenticity Codes
```sql
SELECT 
    mv.authenticity,
    mv.nama_vendor,
    lp.manufacture_id,
    lp.sku_barcode
FROM master_vendor mv
JOIN warehouse_rm wr ON mv.authenticity = wr.authenticity
JOIN line_produksi lp ON wr.authenticity = lp.first_authenticity_code 
    OR wr.authenticity = lp.last_authenticity_code
LEFT JOIN scanner_kamera sk ON lp.manufacture_id = sk.manufacture_id
WHERE sk.manufacture_id IS NULL;
```

### 3. Get Mismatch Detection
```sql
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
```

### 4. Get Vendor Performance
```sql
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
```

## Error Handling

### Common Error Codes
- **23505**: Unique constraint violation
- **23503**: Foreign key constraint violation
- **23502**: Not null constraint violation
- **22001**: String data too long
- **22007**: Invalid date format

### Error Handling Example
```sql
BEGIN;
    INSERT INTO master_vendor (roll, authenticity, marketing_code, tanggal_kirim, nama_vendor)
    VALUES ('ROLL001', 'AUTH001', 'MC001', '2024-01-15', 'Vendor A');
EXCEPTION
    WHEN unique_violation THEN
        RAISE NOTICE 'Authenticity code already exists';
        ROLLBACK;
    WHEN foreign_key_violation THEN
        RAISE NOTICE 'Foreign key constraint violation';
        ROLLBACK;
    WHEN OTHERS THEN
        RAISE NOTICE 'Error: %', SQLERRM;
        ROLLBACK;
END;
```

## Performance Optimization

### 1. Index Usage
- All foreign keys have indexes
- Frequently queried columns have indexes
- Composite indexes for complex queries

### 2. Query Optimization
- Use EXPLAIN ANALYZE for query analysis
- Monitor slow queries using pg_stat_statements
- Regular VACUUM and ANALYZE

### 3. Connection Pooling
- Use connection pooling (PgBouncer recommended)
- Set appropriate pool sizes
- Monitor connection usage

## Monitoring

### 1. Database Health Check
```sql
SELECT * FROM check_database_health();
```

### 2. Table Sizes
```sql
SELECT * FROM v_table_sizes;
```

### 3. Active Connections
```sql
SELECT * FROM v_active_connections;
```

### 4. Slow Queries
```sql
SELECT * FROM v_slow_queries;
```

## Backup and Recovery

### 1. Full Backup
```bash
pg_dump -h localhost -U postgres -d iot_auth_matching > backup.sql
```

### 2. Schema Only
```bash
pg_dump -h localhost -U postgres -d iot_auth_matching --schema-only > schema.sql
```

### 3. Data Only
```bash
pg_dump -h localhost -U postgres -d iot_auth_matching --data-only > data.sql
```

### 4. Restore
```bash
psql -h localhost -U postgres -d iot_auth_matching < backup.sql
```

## Security Best Practices

1. **User Management**
   - Create dedicated application user
   - Grant minimal required permissions
   - Use strong passwords

2. **Connection Security**
   - Use SSL connections
   - Implement connection encryption
   - Monitor connection attempts

3. **Data Protection**
   - Regular backups
   - Encrypt sensitive data
   - Implement audit logging

4. **Access Control**
   - Row-level security if needed
   - Regular permission reviews
   - Monitor database access

## Troubleshooting

### Common Issues

1. **Connection Timeout**
   - Check network connectivity
   - Verify PostgreSQL service status
   - Check firewall settings

2. **Performance Issues**
   - Analyze query execution plans
   - Check index usage
   - Monitor database statistics

3. **Data Integrity Issues**
   - Verify foreign key constraints
   - Check data consistency
   - Run integrity checks

### Diagnostic Queries

```sql
-- Check database size
SELECT pg_size_pretty(pg_database_size(current_database()));

-- Check table statistics
SELECT * FROM pg_stat_user_tables WHERE schemaname = 'public';

-- Check index usage
SELECT * FROM pg_stat_user_indexes WHERE schemaname = 'public';

-- Check active queries
SELECT * FROM pg_stat_activity WHERE datname = current_database();
```
