# Struktur Database - SQLite dan PostgreSQL

## Overview

Sistem ini menggunakan dua database:
1. **SQLite** - Database lokal untuk development dan fallback
2. **PostgreSQL** - Database utama untuk production dengan fitur analisis lengkap

---

## 📦 SQLite Database Structure

### Lokasi File
- **Path**: `line_production/data/production.db`
- **Type**: File-based database (SQLite3)

### Tabel-tabel

#### 1. `production_start`
Menyimpan data mulai produksi.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | ID unik |
| `production_leader` | TEXT | NOT NULL | Nama production leader |
| `mo_number` | TEXT | NOT NULL | Nomor Manufacturing Order |
| `sku_name` | TEXT | NOT NULL | Nama SKU |
| `authenticity_first` | TEXT | NOT NULL | Kode authenticity pertama |
| `roll_number` | INTEGER | NOT NULL DEFAULT 1 | Nomor roll (locked at 1) |
| `timestamp` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Waktu mulai produksi |

**Kegunaan:**
- Mencatat kapan produksi dimulai
- Menyimpan informasi MO, SKU, dan authenticity code pertama
- Digunakan untuk tracking durasi produksi

---

#### 2. `production_end`
Menyimpan data akhir produksi.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | ID unik |
| `production_leader` | TEXT | NOT NULL | Nama production leader |
| `mo_number` | TEXT | NOT NULL | Nomor Manufacturing Order |
| `sku_name` | TEXT | NOT NULL | Nama SKU |
| `authenticity_last` | TEXT | NOT NULL | Kode authenticity terakhir |
| `roll_number` | INTEGER | NOT NULL | Nomor roll yang tidak digunakan |
| `timestamp` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Waktu akhir produksi |

**Kegunaan:**
- Mencatat kapan produksi selesai
- Menyimpan authenticity code terakhir yang diproduksi
- Menyimpan roll number yang tidak digunakan

---

#### 3. `production_changeover`
Menyimpan data changeover (peralihan produksi).

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | ID unik |
| `previous_mo_number` | TEXT | NULL | MO number sebelumnya |
| `new_mo_number` | TEXT | NULL | MO number baru |
| `previous_sku_name` | TEXT | NULL | SKU name sebelumnya |
| `new_sku_name` | TEXT | NULL | SKU name baru |
| `authenticity_initial` | TEXT | NOT NULL | Authenticity code awal untuk produksi baru |
| `roll_number` | INTEGER | NOT NULL | Nomor roll yang digunakan |
| `production_leader` | TEXT | NULL | Nama production leader |
| `timestamp` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Waktu changeover |

**Kegunaan:**
- Mencatat peralihan dari satu produksi ke produksi lain
- Menyimpan link antara produksi sebelumnya dan baru
- Authenticity code awal diambil dari produksi sebelumnya

**Migration:**
- Tabel ini memiliki migration untuk menambahkan kolom baru jika tabel sudah ada
- Kolom `previous_mo_number`, `new_mo_number`, `previous_sku_name`, `new_sku_name`, `production_leader` ditambahkan via migration

---

#### 4. `mqtt_logs`
Menyimpan log pengiriman data via MQTT.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | ID unik |
| `process_type` | TEXT | NOT NULL | Jenis proses (start/end/changeover) |
| `topic` | TEXT | NOT NULL | MQTT topic |
| `message` | TEXT | NOT NULL | Pesan yang dikirim |
| `status` | TEXT | NOT NULL | Status pengiriman |
| `timestamp` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Waktu log |

**Kegunaan:**
- Tracking pengiriman data via MQTT
- Debugging jika ada masalah komunikasi
- Audit trail untuk data yang dikirim

---

## 🐘 PostgreSQL Database Structure

### Connection Details
- **Host**: localhost (default)
- **Port**: 5432 (default)
- **Database**: `iot_auth_matching`
- **User**: `iot_app_user`

### Tabel-tabel Frontend (Created by postgresql.js)

#### 1. `production_start`
Menyimpan data mulai produksi (sama dengan SQLite).

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | SERIAL | PRIMARY KEY | ID unik (auto-increment) |
| `production_leader` | VARCHAR(100) | NOT NULL | Nama production leader |
| `mo_number` | VARCHAR(50) | NOT NULL | Nomor Manufacturing Order |
| `sku_name` | VARCHAR(100) | NOT NULL | Nama SKU |
| `authenticity_first` | VARCHAR(50) | NOT NULL | Kode authenticity pertama |
| `roll_number` | INTEGER | NOT NULL DEFAULT 1 | Nomor roll |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Waktu mulai produksi |
| **UNIQUE** | (mo_number, roll_number) | | Mencegah duplikasi MO+roll |

**Indexes:**
- `idx_production_start_mo` - Index pada `mo_number`
- `idx_production_start_created` - Index pada `created_at`

---

#### 2. `production_end`
Menyimpan data akhir produksi (sama dengan SQLite).

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | SERIAL | PRIMARY KEY | ID unik |
| `production_leader` | VARCHAR(100) | NOT NULL | Nama production leader |
| `mo_number` | VARCHAR(50) | NOT NULL | Nomor Manufacturing Order |
| `sku_name` | VARCHAR(100) | NOT NULL | Nama SKU |
| `authenticity_last` | VARCHAR(50) | NOT NULL | Kode authenticity terakhir |
| `roll_number` | INTEGER | NOT NULL | Nomor roll |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Waktu akhir produksi |
| **UNIQUE** | (mo_number, roll_number) | | Mencegah duplikasi MO+roll |

**Indexes:**
- `idx_production_end_mo` - Index pada `mo_number`
- `idx_production_end_created` - Index pada `created_at`

---

#### 3. `production_changeover`
Menyimpan data changeover (sama dengan SQLite).

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | SERIAL | PRIMARY KEY | ID unik |
| `production_leader` | VARCHAR(100) | NULL | Nama production leader |
| `previous_mo_number` | VARCHAR(50) | NULL | MO number sebelumnya |
| `new_mo_number` | VARCHAR(50) | NOT NULL | MO number baru |
| `previous_sku_name` | VARCHAR(100) | NULL | SKU name sebelumnya |
| `new_sku_name` | VARCHAR(100) | NOT NULL | SKU name baru |
| `authenticity_initial` | VARCHAR(50) | NOT NULL | Authenticity code awal |
| `roll_number` | INTEGER | NOT NULL | Nomor roll |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Waktu changeover |

**Indexes:**
- `idx_production_changeover_mo` - Index pada `new_mo_number`
- `idx_production_changeover_created` - Index pada `created_at`

---

### Tabel-tabel Master (From database_schema_postgresql.sql)

#### 4. `master_vendor`
Master data vendor dengan roll authenticity codes.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | SERIAL | PRIMARY KEY | ID unik |
| `roll` | VARCHAR(50) | NOT NULL | Nomor roll vendor |
| `authenticity_code` | INTEGER | NOT NULL | Kode authenticity |
| `marketing_code` | VARCHAR(50) | NULL | Kode marketing vendor |
| `tanggal_kirim` | DATE | NULL | Tanggal kirim dari vendor |
| `nama_vendor` | VARCHAR(100) | NULL | Nama vendor supplier |
| `roll_start_code` | INTEGER | NULL | Kode awal roll |
| `roll_end_code` | INTEGER | NULL | Kode akhir roll |
| `total_codes_in_roll` | INTEGER | NULL | Total kode dalam roll |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Waktu pembuatan |
| `updated_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Waktu update |

**Indexes:**
- `idx_master_vendor_roll` - Index pada `roll`
- `idx_master_vendor_authenticity` - Index pada `authenticity_code`

**Triggers:**
- Auto-update `updated_at` saat UPDATE

---

#### 5. `warehouse_rm`
Data transfer dari warehouse Raw Material.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | SERIAL | PRIMARY KEY | ID unik |
| `transfer_id` | VARCHAR(50) | NOT NULL | ID transfer unik |
| `authenticity_code` | INTEGER | NOT NULL | Kode authenticity |
| `transfer_date` | DATE | NULL | Tanggal transfer |
| `roll` | VARCHAR(50) | NULL | Nomor roll |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Waktu pembuatan |
| `updated_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Waktu update |

**Indexes:**
- `idx_warehouse_rm_transfer_id` - Index pada `transfer_id`
- `idx_warehouse_rm_authenticity` - Index pada `authenticity_code`

---

#### 6. `line_produksi`
Data produksi di line produksi (legacy table).

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | SERIAL | PRIMARY KEY | ID unik |
| `manufacture_id` | VARCHAR(50) | NOT NULL | ID manufaktur (MO number) |
| `SKU_barcode` | VARCHAR(50) | NOT NULL | Barcode SKU |
| `first_authenticity_code` | INTEGER | NULL | Kode authenticity pertama |
| `last_authenticity_code` | INTEGER | NULL | Kode authenticity terakhir |
| `roll` | VARCHAR(50) | NULL | Nomor roll |
| `expected_quantity` | INTEGER | NULL | Quantity yang diharapkan |
| `total_expected_quantity` | INTEGER | NULL | Total quantity yang diharapkan |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Waktu pembuatan |
| `updated_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Waktu update |

**Indexes:**
- `idx_line_produksi_manufacture_id` - Index pada `manufacture_id`
- `idx_line_produksi_sku` - Index pada `SKU_barcode`

---

#### 7. `scanner_kamera`
Data scanning dari kamera scanner.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | SERIAL | PRIMARY KEY | ID unik |
| `manufacture_id` | VARCHAR(50) | NOT NULL | ID manufaktur |
| `authenticity_first_scanned` | INTEGER | NULL | Authenticity pertama yang di-scan |
| `authenticity_last_scanned` | INTEGER | NULL | Authenticity terakhir yang di-scan |
| `first_scanned_at` | TIMESTAMP | NULL | Waktu scan pertama |
| `last_scanned_at` | TIMESTAMP | NULL | Waktu scan terakhir |
| `roll` | VARCHAR(50) | NULL | Nomor roll |
| `scanned_quantity` | INTEGER | NULL | Quantity yang di-scan |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Waktu pembuatan |
| `updated_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Waktu update |

**Indexes:**
- `idx_scanner_kamera_manufacture_id` - Index pada `manufacture_id`

---

#### 8. `sku_roll_mapping`
Mapping SKU dengan multiple rolls.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | SERIAL | PRIMARY KEY | ID unik |
| `SKU_barcode` | VARCHAR(50) | NOT NULL | Barcode SKU |
| `roll` | VARCHAR(50) | NOT NULL | Nomor roll |
| `roll_sequence` | INTEGER | NOT NULL | Urutan roll |
| `first_authenticity_code` | INTEGER | NULL | Kode authenticity pertama |
| `last_authenticity_code` | INTEGER | NULL | Kode authenticity terakhir |
| `expected_quantity` | INTEGER | NULL | Quantity yang diharapkan |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Waktu pembuatan |
| `updated_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Waktu update |
| **UNIQUE** | (SKU_barcode, roll, roll_sequence) | | Mencegah duplikasi mapping |

**Indexes:**
- `idx_sku_roll_mapping_sku` - Index pada `SKU_barcode`
- `idx_sku_roll_mapping_roll` - Index pada `roll`

---

#### 9. `loss_tracking`
Tracking loss produksi per roll.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | SERIAL | PRIMARY KEY | ID unik |
| `manufacture_id` | VARCHAR(50) | NOT NULL | ID manufaktur |
| `roll` | VARCHAR(50) | NULL | Nomor roll |
| `expected_quantity` | INTEGER | NULL | Quantity yang diharapkan |
| `scanned_quantity` | INTEGER | NULL | Quantity yang di-scan |
| `loss_quantity` | INTEGER | NULL | Quantity yang hilang |
| `loss_percentage` | DECIMAL(5,2) | NULL | Persentase loss |
| `loss_reason` | TEXT | NULL | Alasan loss |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Waktu pembuatan |
| `updated_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Waktu update |

**Indexes:**
- `idx_loss_tracking_manufacture_id` - Index pada `manufacture_id`
- `idx_loss_tracking_roll` - Index pada `roll`

---

### View PostgreSQL

#### `v_complete_authenticity_flow`
View lengkap untuk tracking authenticity flow dengan loss analysis.

**Columns:**
- Semua kolom dari `line_produksi`
- Semua kolom dari `scanner_kamera`
- Semua kolom dari `loss_tracking`
- `calculated_loss_percentage` - Persentase loss yang dihitung

**Kegunaan:**
- Melihat alur lengkap authenticity code
- Analisis loss produksi
- Reporting dan dashboard

---

## 🔄 Perbedaan SQLite vs PostgreSQL

### SQLite
- ✅ File-based, mudah untuk development
- ✅ Tidak perlu server terpisah
- ✅ Cocok untuk data kecil-medium
- ❌ Tidak support concurrent writes yang baik
- ❌ Tidak ada fitur analisis kompleks
- ❌ Tidak ada stored procedures

### PostgreSQL
- ✅ Server-based, cocok untuk production
- ✅ Support concurrent access yang baik
- ✅ Fitur analisis lengkap (JOIN, aggregation, window functions)
- ✅ Stored procedures untuk logika kompleks
- ✅ Views untuk reporting
- ✅ Triggers untuk auto-update
- ❌ Perlu setup server terpisah
- ❌ Lebih kompleks untuk development

---

## 🔗 Relasi Antar Tabel

### Frontend Tables (production_start, production_end, production_changeover)
- **Tidak ada foreign key** - Tabel independen
- **Relasi logis** melalui `mo_number` dan `roll_number`
- Digunakan untuk tracking produksi dari frontend

### Master Tables (master_vendor, warehouse_rm, line_produksi, dll)
- **Relasi logis** melalui `manufacture_id`, `roll`, `SKU_barcode`
- Digunakan untuk tracking authenticity code dari vendor sampai produksi
- View `v_complete_authenticity_flow` menggabungkan semua tabel

---

## 📊 Query Examples

### SQLite - Get Completed Productions
```sql
SELECT DISTINCT s.mo_number, s.sku_name, s.production_leader
FROM production_start s
INNER JOIN production_end e ON s.mo_number = e.mo_number 
WHERE s.roll_number = e.roll_number
ORDER BY s.timestamp DESC
LIMIT 50;
```

### PostgreSQL - Get Production Analysis
```sql
SELECT 
    DATE(created_at) as production_date,
    COUNT(DISTINCT mo_number) as total_mo,
    COUNT(*) as total_start
FROM production_start
WHERE created_at BETWEEN '2024-01-01' AND '2024-01-31'
GROUP BY DATE(created_at)
ORDER BY production_date DESC;
```

### PostgreSQL - Get OEE Analysis
```sql
SELECT 
    s.mo_number,
    s.sku_name,
    EXTRACT(EPOCH FROM (e.created_at - s.created_at)) / 3600 as duration_hours,
    (CAST(e.authenticity_last AS INTEGER) - CAST(s.authenticity_first AS INTEGER) + 1) as quantity_produced
FROM production_start s
INNER JOIN production_end e ON s.mo_number = e.mo_number AND s.roll_number = e.roll_number
WHERE DATE(s.created_at) BETWEEN '2024-01-01' AND '2024-01-31';
```

---

## 🛠️ Maintenance

### SQLite
- File database: `line_production/data/production.db`
- Backup: Copy file database
- Vacuum: `VACUUM;` untuk optimize

### PostgreSQL
- Backup: `pg_dump iot_auth_matching > backup.sql`
- Restore: `psql iot_auth_matching < backup.sql`
- Vacuum: `VACUUM ANALYZE;` untuk optimize

---

## 📝 Notes

1. **Dual Database Support**: Sistem dapat menggunakan SQLite atau PostgreSQL
2. **Auto-fallback**: Jika PostgreSQL tidak tersedia, sistem fallback ke SQLite
3. **Analysis Features**: Hanya tersedia dengan PostgreSQL
4. **Migration**: Data tidak otomatis di-migrate, perlu script manual
5. **Time Zone**: Semua timestamp menggunakan timezone server (WIB UTC+7)



