# 📊 Struktur Database - Dokumentasi Lengkap

## 🎯 Overview

Sistem ini menggunakan **dual database architecture**:
1. **SQLite** - Database lokal untuk development dan fallback
2. **PostgreSQL** - Database utama untuk production dengan fitur analisis lengkap

**Konfigurasi:** Database yang digunakan ditentukan di `config.js` dengan parameter `database.primary`:
- `'sqlite'` → Menggunakan SQLite
- `'postgresql'` → Menggunakan PostgreSQL (recommended untuk production)

---

## 📦 SQLite Database Structure

### Lokasi
- **Path**: `line_production/data/production.db`
- **Type**: File-based database (SQLite3)

### Tabel-tabel

#### 1. `production_start`
Menyimpan data **mulai produksi** dari UI.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | ID unik |
| `production_leader` | TEXT | NOT NULL | Nama production leader |
| `mo_number` | TEXT | NOT NULL | Nomor Manufacturing Order (MO) |
| `sku_name` | TEXT | NOT NULL | Nama SKU |
| `authenticity_first` | TEXT | NOT NULL | Kode authenticity pertama yang digunakan |
| `roll_number` | INTEGER | NOT NULL DEFAULT 1 | Nomor roll yang digunakan |
| `timestamp` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Waktu mulai produksi |

**Kegunaan:**
- Mencatat kapan produksi dimulai
- Menyimpan informasi MO, SKU, dan authenticity code pertama
- Digunakan untuk tracking durasi produksi

---

#### 2. `production_end`
Menyimpan data **akhir produksi** dari UI.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | ID unik |
| `production_leader` | TEXT | NOT NULL | Nama production leader |
| `mo_number` | TEXT | NOT NULL | Nomor Manufacturing Order (MO) |
| `sku_name` | TEXT | NOT NULL | Nama SKU |
| `authenticity_last` | TEXT | NOT NULL | Kode authenticity terakhir yang digunakan |
| `roll_number` | INTEGER | NOT NULL | Nomor roll yang digunakan |
| `timestamp` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Waktu akhir produksi |

**Kegunaan:**
- Mencatat kapan produksi selesai
- Menyimpan authenticity code terakhir yang diproduksi
- Digunakan untuk menghitung total quantity produksi

---

#### 3. `production_changeover`
Menyimpan data **changeover** (peralihan produksi) dari UI.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | ID unik |
| `production_leader` | TEXT | NULL | Nama production leader |
| `previous_mo_number` | TEXT | NULL | MO number sebelumnya |
| `new_mo_number` | TEXT | NULL | MO number baru |
| `previous_sku_name` | TEXT | NULL | SKU name sebelumnya |
| `new_sku_name` | TEXT | NULL | SKU name baru |
| `authenticity_initial` | TEXT | NOT NULL | Authenticity code awal untuk produksi baru |
| `roll_number` | INTEGER | NOT NULL | Nomor roll yang digunakan |
| `timestamp` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Waktu changeover |

**Kegunaan:**
- Mencatat peralihan dari satu produksi ke produksi lain
- Menyimpan link antara produksi sebelumnya dan baru
- Authenticity code awal diambil dari produksi sebelumnya

---

#### 4. `mqtt_logs`
Menyimpan log pengiriman data via MQTT.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | ID unik |
| `process_type` | TEXT | NOT NULL | Jenis proses (start/end/changeover) |
| `topic` | TEXT | NOT NULL | MQTT topic |
| `message` | TEXT | NOT NULL | Pesan yang dikirim |
| `status` | TEXT | NOT NULL | Status pengiriman (success/failed) |
| `timestamp` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Waktu log |

**Kegunaan:**
- Tracking pengiriman data via MQTT
- Debugging jika ada masalah komunikasi
- Audit trail untuk data yang dikirim

---

## 🐘 PostgreSQL Database Structure

### Connection Details
- **Host**: localhost (default, bisa diubah di `config.js`)
- **Port**: 5432 (default)
- **Database**: `iot_auth_matching`
- **User**: `iot_app_user`
- **Password**: Dikonfigurasi di `config.js` atau environment variable

---

### Tabel-tabel Frontend (Created by `postgresql.js`)

#### 1. `production_start`
Menyimpan data **mulai produksi** dari UI (sama dengan SQLite).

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
Menyimpan data **akhir produksi** dari UI (sama dengan SQLite).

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
Menyimpan data **changeover** dari UI (sama dengan SQLite).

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

### Tabel-tabel Loss Tracking (Created by `postgresql.js`)

#### 4. `input_prod_auth`
Tabel yang di-generate dari data UI produksi (`production_start` dan `production_end`).

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | SERIAL | PRIMARY KEY | ID unik |
| `manufacture_order_id` | VARCHAR(50) | NOT NULL | Nomor MO (manufacture_id) |
| `sku_name` | VARCHAR(100) | NOT NULL | Nama SKU |
| `authenticity_first_scanned` | INTEGER | NOT NULL | Authenticity pertama yang di-scan |
| `authenticity_last_scanned` | INTEGER | NOT NULL | Authenticity terakhir yang di-scan |
| `first_scanned_at` | TIMESTAMP | NOT NULL | Waktu scan pertama |
| `last_scanned_at` | TIMESTAMP | NOT NULL | Waktu scan terakhir |
| `production_leader` | VARCHAR(100) | NULL | Nama production leader |
| `leader_scan` | VARCHAR(100) | NULL | Leader yang melakukan scan |
| `roll_number` | INTEGER | NULL | Nomor roll yang digunakan |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Waktu pembuatan record |

**Indexes:**
- `idx_input_prod_auth_mo` - Index pada `manufacture_order_id`

**Cara Generate:**
- Dipanggil melalui API: `POST /api/loss-tracking/generate-input-prod`
- Atau melalui script: `npm run fix-loss`
- Data di-generate dari `production_start` dan `production_end` yang sudah selesai

**Kegunaan:**
- Menyimpan data produksi yang sudah di-aggregate
- Menghitung quantity yang digunakan: `authenticity_last_scanned - authenticity_first_scanned + 1`
- Digunakan untuk perhitungan loss tracking

---

#### 5. `vendor_scan`
Tabel untuk menyimpan data scan dari **scan camera vendor**.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | SERIAL | PRIMARY KEY | ID unik |
| `manufacturing_order_id` | VARCHAR(50) | NOT NULL | Nomor MO |
| `authenticity_label` | VARCHAR(100) | NOT NULL **UNIQUE** | Label authenticity yang di-scan (unik) |
| `status` | VARCHAR(50) | NULL | Status scan (CORRECT, REJECTED, dll) |
| `scanned_at` | TIMESTAMP | NOT NULL | Waktu scan |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Waktu pembuatan record |

**Indexes:**
- `idx_vendor_scan_mo` - Index pada `manufacturing_order_id`
- **UNIQUE Constraint** pada `authenticity_label` - Mencegah duplikasi label

**Kegunaan:**
- Menyimpan data scan dari camera vendor
- Tracking authenticity label yang sudah di-scan
- Digunakan untuk perhitungan loss tracking (menghitung berapa banyak yang di-scan)

---

#### 6. `final_scan`
Tabel untuk menyimpan data scan dari **scan camera inspeksi carton**.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | SERIAL | PRIMARY KEY | ID unik |
| `manufacturing_order_id` | VARCHAR(50) | NOT NULL | Nomor MO |
| `sku_name` | VARCHAR(100) | NOT NULL | Nama SKU |
| `count_product` | INTEGER | NOT NULL | Jumlah produk yang di-scan |
| `scanned_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Waktu scan |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Waktu pembuatan record |

**Indexes:**
- `idx_final_scan_mo` - Index pada `manufacturing_order_id`

**Kegunaan:**
- Menyimpan data scan final dari inspeksi carton
- Tracking jumlah produk yang berhasil di-scan di akhir proses
- Digunakan untuk perhitungan loss tracking (menghitung berapa banyak yang sampai ke final scan)

---

#### 7. `loss_tracking_result`
Tabel hasil perhitungan **loss tracking** untuk setiap MO.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | SERIAL | PRIMARY KEY | ID unik |
| `manufacturing_order_id` | VARCHAR(50) | NOT NULL | Nomor MO |
| `sku_name` | VARCHAR(100) | NOT NULL | Nama SKU |
| `production_date` | DATE | NOT NULL | Tanggal produksi |
| `master_vendor_qty` | INTEGER | NULL | Quantity dari master vendor (berdasarkan roll) |
| `input_prod_qty` | INTEGER | NULL | Quantity dari input produksi (last - first + 1) |
| `vendor_scan_qty` | INTEGER | NULL | Quantity dari vendor scan (count distinct authenticity_label) |
| `final_scan_qty` | INTEGER | NULL | Quantity dari final scan (sum count_product) |
| `loss_vendor_scan` | INTEGER | NULL | Loss = input_prod_qty - vendor_scan_qty (berapa banyak yang diproduksi tapi tidak di-scan vendor) |
| `loss_input_prod` | INTEGER | NULL | Loss = master_vendor_qty - input_prod_qty (berapa banyak codes dari roll yang tidak digunakan) |
| `loss_final_scan` | INTEGER | NULL | Loss = vendor_scan_qty - final_scan_qty (berapa banyak yang hilang antara vendor scan dan final) |
| `total_loss` | INTEGER | NULL | Loss aktual = input_prod_qty - final_scan_qty (loss dari produksi sampai final) |
| `loss_percentage` | DECIMAL(5,2) | NULL | Persentase loss = (total_loss / input_prod_qty) * 100 (berdasarkan yang diproduksi) |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Waktu pembuatan record |
| **UNIQUE** | (manufacturing_order_id, production_date) | | Mencegah duplikasi per MO per tanggal |

**Indexes:**
- `idx_loss_tracking_mo` - Index pada `manufacturing_order_id`

**Cara Generate:**
- Dipanggil melalui API: `POST /api/loss-tracking/calculate`
- Atau melalui script: `npm run fix-loss`
- Data dihitung dari `master_vendor`, `input_prod_auth`, `vendor_scan`, dan `final_scan`

**Kegunaan:**
- Menyimpan hasil perhitungan loss tracking
- Tracking loss di setiap tahap (vendor scan, input prod, final scan)
- Digunakan untuk analisis dan reporting

---

### Tabel-tabel Master (From `database_schema_postgresql.sql`)

#### 8. `master_vendor`
Master data vendor dengan roll authenticity codes.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | SERIAL | PRIMARY KEY | ID unik |
| `roll` | VARCHAR(50) | NOT NULL | Nomor roll vendor (format: "000", "001", "002", dll) |
| `authenticity_code` | INTEGER | NOT NULL | Kode authenticity individual |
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

**Kegunaan:**
- Menyimpan master data authenticity codes dari vendor
- Setiap baris = 1 authenticity code
- Digunakan untuk perhitungan loss tracking (menghitung total quantity per roll)

**Note:** 
- Tabel `master_vendor_auth` sudah **dihapus** (redundant)
- Gunakan agregasi langsung dari `master_vendor` dengan `GROUP BY roll`

---

#### 9. `warehouse_rm`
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

#### 10. `line_produksi`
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

#### 11. `scanner_kamera`
Data scanning dari kamera scanner (legacy table).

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

#### 12. `sku_roll_mapping`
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

#### 13. `loss_tracking`
Tracking loss produksi per roll (legacy table).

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

## 🔗 Relasi Antar Tabel

### Frontend Tables (production_start, production_end, production_changeover)
- **Tidak ada foreign key** - Tabel independen
- **Relasi logis** melalui `mo_number` dan `roll_number`
- Digunakan untuk tracking produksi dari frontend

### Loss Tracking Flow
```
master_vendor (roll, authenticity_code)
    ↓
input_prod_auth (manufacture_order_id, roll_number, authenticity_first_scanned, authenticity_last_scanned)
    ↓
vendor_scan (manufacturing_order_id, authenticity_label)
    ↓
final_scan (manufacturing_order_id, count_product)
    ↓
loss_tracking_result (hasil perhitungan loss)
```

**Alur Perhitungan Loss:**
1. **Master Vendor Qty**: Count authenticity codes dari `master_vendor` berdasarkan roll
2. **Input Prod Qty**: `authenticity_last_scanned - authenticity_first_scanned + 1` dari `input_prod_auth`
3. **Vendor Scan Qty**: Count distinct `authenticity_label` dari `vendor_scan`
4. **Final Scan Qty**: Sum `count_product` dari `final_scan`
5. **Loss Calculation**:
   - `loss_vendor_scan` = `master_vendor_qty - vendor_scan_qty`
   - `loss_input_prod` = `master_vendor_qty - input_prod_qty`
   - `loss_final_scan` = `master_vendor_qty - final_scan_qty`
   - `total_loss` = Maximum dari ketiga loss
   - `loss_percentage` = `(total_loss / master_vendor_qty) * 100`

---

## 🔄 Perbedaan SQLite vs PostgreSQL

### SQLite
- ✅ File-based, mudah untuk development
- ✅ Tidak perlu server terpisah
- ✅ Cocok untuk data kecil-medium
- ❌ Tidak support concurrent writes yang baik
- ❌ Tidak ada fitur analisis kompleks
- ❌ Tidak ada stored procedures
- ❌ **Tidak ada fitur loss tracking**

### PostgreSQL
- ✅ Server-based, cocok untuk production
- ✅ Support concurrent access yang baik
- ✅ Fitur analisis lengkap (JOIN, aggregation, window functions)
- ✅ Stored procedures untuk logika kompleks
- ✅ Views untuk reporting
- ✅ Triggers untuk auto-update
- ✅ **Fitur loss tracking lengkap**
- ❌ Perlu setup server terpisah
- ❌ Lebih kompleks untuk development

---

## 📊 Query Examples

### Get Completed Productions
```sql
SELECT DISTINCT 
    s.mo_number, 
    s.sku_name, 
    s.production_leader,
    s.created_at as start_time,
    e.created_at as end_time
FROM production_start s
INNER JOIN production_end e 
    ON s.mo_number = e.mo_number 
    AND s.roll_number = e.roll_number
ORDER BY s.created_at DESC
LIMIT 50;
```

### Get Production Analysis by Date
```sql
SELECT 
    DATE(created_at) as production_date,
    COUNT(DISTINCT mo_number) as total_mo,
    COUNT(DISTINCT production_leader) as total_leaders,
    COUNT(*) as total_start
FROM production_start
WHERE created_at BETWEEN '2025-11-01' AND '2025-11-30'
GROUP BY DATE(created_at)
ORDER BY production_date DESC;
```

### Get Loss Tracking Results
```sql
SELECT 
    manufacturing_order_id,
    sku_name,
    production_date,
    master_vendor_qty,
    input_prod_qty,
    vendor_scan_qty,
    final_scan_qty,
    total_loss,
    loss_percentage
FROM loss_tracking_result
WHERE production_date BETWEEN '2025-11-01' AND '2025-11-30'
ORDER BY production_date DESC, manufacturing_order_id;
```

### Get Master Vendor Quantity per Roll
```sql
SELECT 
    roll,
    COUNT(*) as authenticity_count,
    MAX(marketing_code) as marketing_code,
    MAX(tanggal_kirim) as tanggal_kirim,
    MAX(nama_vendor) as nama_vendor
FROM master_vendor
GROUP BY roll
ORDER BY roll;
```

---

## 🛠️ Maintenance

### SQLite
- **File database**: `line_production/data/production.db`
- **Backup**: Copy file database
- **Vacuum**: `VACUUM;` untuk optimize

### PostgreSQL
- **Backup**: `pg_dump iot_auth_matching > backup.sql`
- **Restore**: `psql iot_auth_matching < backup.sql`
- **Vacuum**: `VACUUM ANALYZE;` untuk optimize

---

## 📝 Notes Penting

1. **Dual Database Support**: Sistem dapat menggunakan SQLite atau PostgreSQL
2. **Auto-fallback**: Jika PostgreSQL tidak tersedia, sistem fallback ke SQLite
3. **Analysis Features**: Hanya tersedia dengan PostgreSQL
4. **Loss Tracking**: Hanya tersedia dengan PostgreSQL
5. **Migration**: Data tidak otomatis di-migrate, perlu script manual
6. **Time Zone**: Semua timestamp menggunakan timezone server (WIB UTC+7)
7. **Roll Number Format**: 
   - Di `master_vendor`: String dengan padding ("000", "001", "002")
   - Di `input_prod_auth`: Integer (0, 1, 2)
   - Perlu konversi saat matching: `roll_number.toString().padStart(3, '0')`
8. **master_vendor_auth**: Tabel ini sudah **dihapus** (redundant), gunakan agregasi langsung dari `master_vendor`

---

## 🚀 Scripts yang Tersedia

- `npm run test-loss` - Test loss tracking functionality
- `npm run fix-loss` - Fix dan calculate loss tracking untuk semua MO
- `npm run dummy-data` - Insert dummy data untuk testing
- `npm run reset-db` - Reset database SQLite
- `npm run setup-pg` - Setup PostgreSQL database dan user

---

## 📚 Referensi

- **File Schema**: `database_schema_postgresql.sql`
- **PostgreSQL Module**: `line_production/postgresql.js`
- **SQLite Module**: `line_production/database.js`
- **Config**: `line_production/config.js`

