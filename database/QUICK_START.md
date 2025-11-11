# Quick Start Guide - IoT Authentication Matching Database

Panduan cepat untuk setup dan menggunakan database IoT Authentication Matching System.

## 🚀 Quick Setup (5 Menit)

### Prerequisites
- PostgreSQL 12+ terinstall
- psql command line tool tersedia
- Windows PowerShell atau Command Prompt

### Step 1: Clone/Download Files
Pastikan Anda memiliki file-file berikut:
- `database_schema.sql`
- `sample_data_and_queries.sql`
- `deploy_database.sql`
- `database_config.sql`
- `test_database.sql`
- `setup_database.bat`

### Step 2: Run Setup Script
```bash
# Double-click file setup_database.bat
# Atau jalankan di Command Prompt:
setup_database.bat
```

### Step 3: Verify Installation
```bash
# Test koneksi database
psql -h localhost -U postgres -d iot_auth_matching -c "SELECT current_database();"

# Test sample data
psql -h localhost -U postgres -d iot_auth_matching -c "SELECT COUNT(*) FROM master_vendor;"
```

## 📊 Database Overview

### Tables Created
1. **master_vendor** - Data kode authenticity dari vendor
2. **warehouse_rm** - Transfer dari warehouse RM
3. **line_produksi** - Penggunaan di line produksi
4. **scanner_kamera** - Data scanning oleh mesin
5. **audit_log** - Log perubahan data

### Views Created
1. **v_authenticity_tracking** - Tracking lengkap authenticity
2. **v_vendor_summary** - Summary per vendor

### Functions Created
1. **add_vendor_authenticity()** - Tambah data vendor
2. **transfer_from_warehouse()** - Transfer dari warehouse
3. **add_scanning_data()** - Tambah data scanning

## 🔍 Quick Queries

### 1. Lihat Semua Data
```sql
SELECT * FROM v_authenticity_tracking LIMIT 10;
```

### 2. Summary Per Vendor
```sql
SELECT * FROM v_vendor_summary;
```

### 3. Authenticity yang Belum Di-scan
```sql
SELECT 
    mv.authenticity,
    mv.nama_vendor,
    lp.manufacture_id
FROM master_vendor mv
JOIN warehouse_rm wr ON mv.authenticity = wr.authenticity
JOIN line_produksi lp ON wr.authenticity = lp.first_authenticity_code 
    OR wr.authenticity = lp.last_authenticity_code
LEFT JOIN scanner_kamera sk ON lp.manufacture_id = sk.manufacture_id
WHERE sk.manufacture_id IS NULL;
```

### 4. Mismatch Detection
```sql
SELECT 
    lp.manufacture_id,
    CASE 
        WHEN lp.first_authenticity_code != sk.authenticity_first_scanned 
        THEN 'MISMATCH'
        ELSE 'MATCH'
    END as status
FROM line_produksi lp
JOIN scanner_kamera sk ON lp.manufacture_id = sk.manufacture_id;
```

## 📝 Adding New Data

### 1. Tambah Data Vendor
```sql
SELECT add_vendor_authenticity(
    'ROLL009',           -- roll
    'AUTH009',           -- authenticity
    'MC009',             -- marketing_code
    '2024-01-30',        -- tanggal_kirim
    'Vendor D'           -- nama_vendor
);
```

### 2. Transfer dari Warehouse
```sql
SELECT transfer_from_warehouse(
    'TRF009',            -- transfer_id
    'AUTH009',           -- authenticity
    '2024-01-31'         -- transfer_date
);
```

### 3. Tambah Data Line Produksi
```sql
INSERT INTO line_produksi (manufacture_id, sku_barcode, first_authenticity_code, last_authenticity_code)
VALUES ('MFG007', 'SKU007', 'AUTH009', 'AUTH009');
```

### 4. Tambah Data Scanning
```sql
SELECT add_scanning_data(
    'MFG007',                    -- manufacture_id
    'AUTH009',                   -- authenticity_first_scanned
    'AUTH009',                   -- authenticity_last_scanned
    '2024-02-01 08:00:00',       -- first_scanned_at
    '2024-02-01 10:00:00'        -- last_scanned_at
);
```

## 🧪 Testing

### Run All Tests
```bash
psql -h localhost -U postgres -d iot_auth_matching -f test_database.sql
```

### Test Individual Components
```sql
-- Test table existence
\dt

-- Test views
\dv

-- Test functions
\df

-- Test data integrity
SELECT COUNT(*) FROM master_vendor;
SELECT COUNT(*) FROM warehouse_rm;
SELECT COUNT(*) FROM line_produksi;
SELECT COUNT(*) FROM scanner_kamera;
```

## 📈 Monitoring

### Database Health
```sql
SELECT * FROM check_database_health();
```

### Table Sizes
```sql
SELECT * FROM v_table_sizes;
```

### Performance
```sql
-- Check slow queries
SELECT * FROM v_slow_queries;

-- Check active connections
SELECT * FROM v_active_connections;
```

## 🔧 Maintenance

### Daily Maintenance
```sql
-- Update statistics
ANALYZE;

-- Check database health
SELECT * FROM check_database_health();
```

### Weekly Maintenance
```sql
-- Cleanup old data (optional)
SELECT cleanup_old_data(90); -- Keep 90 days

-- Reindex if needed
SELECT reindex_database();
```

### Monthly Maintenance
```sql
-- Full database analysis
ANALYZE;

-- Check table sizes
SELECT * FROM v_table_sizes;

-- Review slow queries
SELECT * FROM v_slow_queries;
```

## 🚨 Troubleshooting

### Common Issues

#### 1. Connection Failed
```bash
# Check PostgreSQL service
net start postgresql-x64-13

# Check if port is open
netstat -an | findstr 5432
```

#### 2. Permission Denied
```sql
-- Grant permissions to user
GRANT ALL PRIVILEGES ON DATABASE iot_auth_matching TO your_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO your_user;
```

#### 3. Foreign Key Violation
```sql
-- Check data integrity
SELECT 
    mv.authenticity,
    wr.authenticity as warehouse_auth
FROM master_vendor mv
LEFT JOIN warehouse_rm wr ON mv.authenticity = wr.authenticity
WHERE wr.authenticity IS NULL;
```

#### 4. Performance Issues
```sql
-- Check index usage
SELECT * FROM pg_stat_user_indexes WHERE schemaname = 'public';

-- Analyze tables
ANALYZE master_vendor;
ANALYZE warehouse_rm;
ANALYZE line_produksi;
ANALYZE scanner_kamera;
```

## 📚 Next Steps

### 1. Application Integration
- Setup connection pooling (PgBouncer)
- Configure SSL connections
- Implement proper error handling

### 2. Security
- Create application-specific user
- Set up row-level security if needed
- Implement audit logging

### 3. Performance
- Monitor query performance
- Optimize slow queries
- Set up automated maintenance

### 4. Backup
- Set up automated backups
- Test restore procedures
- Implement disaster recovery

## 📞 Support

### Documentation Files
- `README.md` - Detailed documentation
- `API_Documentation.md` - API reference
- `database_schema.sql` - Database structure
- `sample_data_and_queries.sql` - Examples and queries

### Quick Commands Reference
```bash
# Connect to database
psql -h localhost -U postgres -d iot_auth_matching

# Run SQL file
psql -h localhost -U postgres -d iot_auth_matching -f filename.sql

# Backup database
pg_dump -h localhost -U postgres -d iot_auth_matching > backup.sql

# Restore database
psql -h localhost -U postgres -d iot_auth_matching < backup.sql
```

### Useful SQL Commands
```sql
-- List all tables
\dt

-- List all views
\dv

-- List all functions
\df

-- Describe table structure
\d table_name

-- Show current database
SELECT current_database();

-- Show current user
SELECT current_user;

-- Show database size
SELECT pg_size_pretty(pg_database_size(current_database()));
```

## ✅ Checklist

- [ ] PostgreSQL installed and running
- [ ] Database created successfully
- [ ] Tables created without errors
- [ ] Sample data inserted
- [ ] Views working correctly
- [ ] Functions working correctly
- [ ] Test queries returning expected results
- [ ] Backup procedures tested
- [ ] Monitoring queries working
- [ ] Documentation reviewed

---

**🎉 Congratulations!** Your IoT Authentication Matching Database is ready to use!

For detailed information, refer to the complete documentation in `README.md` and `API_Documentation.md`.
