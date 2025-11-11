# Panduan: Scheduled Sync Data Warehouse ke PostgreSQL

## 📋 Ringkasan

Panduan lengkap untuk setup **scheduled job** yang akan secara otomatis mengambil data dari Warehouse API dan menyimpannya ke PostgreSQL database setiap hari.

---

## 🎯 Fitur

- ✅ **Automatic Sync** - Sync data otomatis setiap hari
- ✅ **Manual Sync** - Bisa dijalankan manual kapan saja
- ✅ **Flexible Date Range** - Sync untuk tanggal tertentu atau range tanggal
- ✅ **Upsert Logic** - Update data yang sudah ada, insert data baru
- ✅ **Error Handling** - Menangani error dengan baik
- ✅ **Logging** - Log lengkap untuk monitoring

---

## 🚀 Quick Start

### **1. Install Dependencies**

```bash
cd line_production
npm install
```

Ini akan menginstall `node-cron` yang diperlukan untuk scheduled job.

### **2. Setup Environment Variables**

Pastikan environment variables sudah di-set:

```powershell
# PowerShell
$env:WAREHOUSE_API_URL="https://warehouse.foomid.id"
$env:WAREHOUSE_USERNAME="foom"
$env:WAREHOUSE_PASSWORD="foom"

# PostgreSQL
$env:PG_HOST="localhost"
$env:PG_PORT="5432"
$env:PG_DATABASE="iot_auth_matching"
$env:PG_USER="iot_app_user"
$env:PG_PASSWORD="your_password"
```

Atau edit `config.js` langsung.

### **3. Test Manual Sync**

Test sync manual terlebih dahulu:

```bash
# Sync data hari ini
npm run sync-warehouse

# Sync data tanggal tertentu
node sync_warehouse_data.js --date 2024-12-20

# Sync data 7 hari terakhir
node sync_warehouse_data.js --days 7
```

### **4. Setup Scheduled Job**

Ada 2 cara untuk setup scheduled job:

#### **Cara 1: Menggunakan Node.js Script (Recommended)**

```bash
# Run dengan scheduler (default: setiap hari jam 2 AM)
npm run sync-warehouse-schedule

# Atau dengan waktu custom
node scheduled_sync.js --schedule --time "03:00"
```

Script ini akan:
- ✅ Run sync segera saat dijalankan
- ✅ Schedule sync harian di waktu yang ditentukan
- ✅ Tetap berjalan di background

#### **Cara 2: Menggunakan Windows Task Scheduler**

1. Buka **Task Scheduler** di Windows
2. Klik **Create Basic Task**
3. Isi:
   - **Name:** Sync Warehouse Data
   - **Trigger:** Daily
   - **Time:** 02:00 AM (atau waktu yang diinginkan)
4. **Action:** Start a program
   - **Program:** `node`
   - **Arguments:** `C:\path\to\line_production\sync_warehouse_data.js`
   - **Start in:** `C:\path\to\line_production`
5. **Finish**

#### **Cara 3: Menggunakan PM2 (Production)**

```bash
# Install PM2
npm install -g pm2

# Start scheduled sync
pm2 start scheduled_sync.js --name "warehouse-sync" -- --schedule

# Save PM2 configuration
pm2 save

# Setup PM2 to start on boot
pm2 startup
```

---

## 📡 Cara Kerja

### **1. Data Flow**

```
Warehouse API (warehouse.foomid.id)
    ↓
GET /authenticity/vendor?delivery_date=YYYY-MM-DD
    ↓
WarehouseDataSync.syncByDate()
    ↓
PostgreSQL.batchUpsertMasterVendor()
    ↓
master_vendor table (PostgreSQL)
```

### **2. Sync Process**

1. **Fetch Data** - Ambil data vendor dari Warehouse API berdasarkan delivery date
2. **Process Data** - Transform data ke format yang sesuai dengan tabel `master_vendor`
3. **Upsert** - Insert data baru atau update data yang sudah ada
4. **Logging** - Catat hasil sync (inserted, updated, errors)

### **3. Data Mapping**

Data dari Warehouse API di-mapping ke tabel `master_vendor`:

| Warehouse API Field | PostgreSQL Column | Notes |
|---------------------|-------------------|-------|
| `roll` / `roll_number` | `roll` | Nomor roll vendor |
| `authenticity_code` / `authenticity` / `serial` | `authenticity_code` | Kode authenticity |
| `marketing_code` / `marketing_id` / `mo_number` | `marketing_code` | MO Number |
| `tanggal_kirim` / `delivery_date` | `tanggal_kirim` | Tanggal kirim |
| `nama_vendor` / `vendor_name` | `nama_vendor` | Nama vendor |
| `roll_start_code` | `roll_start_code` | Kode awal roll |
| `roll_end_code` | `roll_end_code` | Kode akhir roll |
| `total_codes_in_roll` | `total_codes_in_roll` | Total kode dalam roll |
| `serial` | `serial` | Serial number |

---

## 🔧 Usage

### **Manual Sync**

```bash
# Sync data hari ini (default)
node sync_warehouse_data.js

# Sync data tanggal tertentu
node sync_warehouse_data.js --date 2024-12-20

# Sync data 7 hari terakhir
node sync_warehouse_data.js --days 7

# Sync data range tanggal
node sync_warehouse_data.js --start-date 2024-12-01 --end-date 2024-12-31
```

### **Scheduled Sync**

```bash
# Run dengan scheduler (default: 2 AM setiap hari)
node scheduled_sync.js --schedule

# Run dengan waktu custom
node scheduled_sync.js --schedule --time "03:00"

# Run sekali saja (tanpa scheduler)
node scheduled_sync.js
```

### **NPM Scripts**

```bash
# Manual sync
npm run sync-warehouse

# Scheduled sync
npm run sync-warehouse-schedule
```

---

## 📊 Output & Logging

### **Console Output**

```
============================================================
🔄 Scheduled Sync Started: 2024-12-20T02:00:00.000Z
============================================================

🔌 Connecting to PostgreSQL...
✅ Connected to PostgreSQL

🔄 Starting sync for date: 2024-12-20
📡 Fetching data from Warehouse API...
✅ Fetched 150 records from Warehouse API
💾 Saving to PostgreSQL...

✅ Sync completed for 2024-12-20:
   - Inserted: 120
   - Updated: 30
   - Total: 150

============================================================
✅ Scheduled Sync Completed: 2024-12-20T02:05:30.000Z
⏱️  Duration: 330.45 seconds
📊 Today: 120 inserted, 30 updated
📊 Yesterday: 100 inserted, 20 updated
============================================================
```

### **Database Result**

Data akan tersimpan di tabel `master_vendor`:

```sql
SELECT 
    marketing_code,
    COUNT(*) as total_codes,
    MIN(tanggal_kirim) as first_delivery,
    MAX(tanggal_kirim) as last_delivery
FROM master_vendor
WHERE tanggal_kirim >= CURRENT_DATE - INTERVAL '7 days'
GROUP BY marketing_code
ORDER BY marketing_code;
```

---

## ⚙️ Konfigurasi

### **Schedule Time**

Default: **02:00 AM** setiap hari

Ubah dengan parameter `--time`:
```bash
node scheduled_sync.js --schedule --time "03:00"  # 3 AM
node scheduled_sync.js --schedule --time "00:30"  # 12:30 AM
```

### **Sync Range**

Scheduled sync akan sync:
- ✅ **Hari ini** - Data terbaru
- ✅ **Kemarin** - Data yang mungkin ter-update terlambat

### **Batch Size**

Data diproses dalam batch 100 records untuk menghindari overload database. Bisa diubah di `sync_warehouse_data.js`:

```javascript
const batchSize = 100; // Ubah sesuai kebutuhan
```

---

## 🐛 Troubleshooting

### **Error: "Warehouse API URL not configured"**

**Solusi:**
1. Set environment variable: `$env:WAREHOUSE_API_URL="https://warehouse.foomid.id"`
2. Atau edit `config.js`
3. Restart script

### **Error: "PostgreSQL connection failed"**

**Solusi:**
1. Check PostgreSQL service berjalan
2. Check credentials di `config.js` atau environment variables
3. Test koneksi: `node setup_postgresql.js`

### **Error: "No data found"**

**Ini NORMAL jika:**
- Tanggal yang di-sync tidak ada data di warehouse
- Data belum di-input ke warehouse system

**Solusi:**
- Coba dengan tanggal lain
- Check apakah data benar-benar ada di warehouse

### **Sync Lambat**

**Kemungkinan:**
- Data banyak (ribuan records)
- Network lambat
- Database overload

**Solusi:**
- Sync di waktu off-peak (malam hari)
- Kurangi batch size jika perlu
- Optimize database indexes

### **Data Duplicate**

**Tidak akan terjadi** karena:
- Tabel `master_vendor` punya constraint `UNIQUE(roll, authenticity_code)`
- Upsert logic akan update data yang sudah ada

---

## 📈 Monitoring

### **Check Last Sync**

```sql
SELECT 
    MAX(updated_at) as last_sync,
    COUNT(*) as total_records,
    COUNT(DISTINCT marketing_code) as total_mo
FROM master_vendor;
```

### **Check Sync Status**

```sql
SELECT 
    DATE(updated_at) as sync_date,
    COUNT(*) as records_updated
FROM master_vendor
WHERE updated_at >= CURRENT_DATE - INTERVAL '7 days'
GROUP BY DATE(updated_at)
ORDER BY sync_date DESC;
```

### **Check Errors**

Lihat console output atau log file untuk error details.

---

## 🔐 Security

### **Credentials**

- ✅ Jangan commit credentials ke git
- ✅ Gunakan environment variables
- ✅ Gunakan `.env` file (tambahkan ke `.gitignore`)

### **Database Access**

- ✅ Gunakan user dengan permission terbatas
- ✅ Jangan gunakan superuser untuk sync
- ✅ Setup firewall untuk PostgreSQL

---

## 💡 Tips

1. **Run Manual Sync First** - Test manual sync sebelum setup scheduled job
2. **Monitor First Few Runs** - Monitor beberapa sync pertama untuk memastikan berjalan dengan baik
3. **Setup Alerts** - Setup alert jika sync gagal (email, Slack, dll)
4. **Backup Database** - Backup database secara berkala
5. **Log Rotation** - Setup log rotation untuk menghindari disk penuh

---

## 📚 Referensi

- [Warehouse API Usage](./WAREHOUSE_API_USAGE.md)
- [PostgreSQL Integration](./POSTGRESQL_INTEGRATION.md)
- [Database Structure](./DATABASE_STRUCTURE_CURRENT.md)
- [Cara Get MO dengan Postman](./CARA_GET_MO_DENGAN_POSTMAN.md)

---

## 🎯 Next Steps

1. ✅ Setup environment variables
2. ✅ Test manual sync
3. ✅ Setup scheduled job
4. ✅ Monitor first few runs
5. ✅ Setup alerts/notifications (optional)

---

**Dibuat:** Panduan lengkap untuk scheduled sync data warehouse ke PostgreSQL

