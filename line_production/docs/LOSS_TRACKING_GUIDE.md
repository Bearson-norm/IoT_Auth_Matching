# Loss Tracking Authenticity - User Guide

## 📋 Jawaban Pertanyaan: Apakah Data dari UI Disimpan di SQLite dan PostgreSQL?

**TIDAK. Data hanya disimpan di SATU database pada satu waktu.**

- Jika config `primary: 'postgresql'` → Data disimpan di **PostgreSQL saja**
- Jika config `primary: 'sqlite'` → Data disimpan di **SQLite saja**
- **Tidak ada sync otomatis** antara kedua database

**Rekomendasi:** Gunakan PostgreSQL saja untuk production karena fitur analisis dan loss tracking hanya tersedia dengan PostgreSQL.

---

## 🔄 Alur Loss Tracking Authenticity

### Step 1: Sync Master Vendor Data
**Aksi:** Klik tombol "🔄 Sync Master Vendor"

**Yang Dilakukan:**
- Fetch data dari tabel `master_vendor` (database utama)
- Masukkan ke tabel `master_vendor_auth` dengan struktur:
  - `roll` - Nomor roll
  - `authenticity` - Kuantitas authenticity code
  - `marketing_code` - Kode marketing
  - `tanggal_kirim` - Tanggal kirim
  - `nama_vendor` - Nama vendor

**Kapan Dilakukan:** Setelah ada data baru di `master_vendor`

---

### Step 2: Generate Input Production Auth
**Aksi:** Klik tombol "📊 Generate Input Prod"

**Yang Dilakukan:**
- Ambil data dari UI produksi (tabel `production_start` dan `production_end`)
- Untuk setiap MO yang sudah selesai (ada start dan end):
  - Ambil `production_leader` → `MO` (manufacture_id)
  - Jika ada lebih dari 1 MO dengan SKU sama → hitung per MO
  - Hitung `last_auth - first_auth + 1` untuk mengetahui jumlah authenticity yang digunakan
- Masukkan ke tabel `input_prod_auth` dengan struktur:
  - `manufacture_order_id` (MO number)
  - `sku_name`
  - `authenticity_first_scanned`
  - `authenticity_last_scanned`
  - `first_scanned_at`
  - `last_scanned_at`
  - `production_leader`
  - `roll_number`

**Kapan Dilakukan:** Setelah ada produksi selesai di hari tertentu

---

### Step 3: Fetch Data Scan Camera

#### a. Vendor Scan (Scan Camera Vendor)
**Tabel:** `vendor_scan`
**Data:**
- `manufacturing_order_id` - MO number
- `authenticity_label` - Label authenticity yang di-scan
- `status` - Status scan
- `scanned_at` - Waktu scan

**Sumber:** Database scan camera vendor (perlu di-integrate)

#### b. Final Scan (Scan Camera Inspeksi Carton)
**Tabel:** `final_scan`
**Data:**
- `manufacturing_order_id` - MO number
- `sku_name` - Nama SKU
- `count_product` - Jumlah produk yang di-scan

**Sumber:** Database scan camera inspeksi carton (perlu di-integrate)

---

### Step 4: Calculate Loss Tracking
**Aksi:** Klik tombol "🧮 Calculate All Loss"

**Yang Dilakukan:**
1. Generate `input_prod_auth` untuk semua tanggal dalam periode
2. Untuk setiap MO:
   - Ambil `master_vendor_qty` dari `master_vendor_auth` (berdasarkan roll yang digunakan)
   - Ambil `input_prod_qty` dari `input_prod_auth` (last - first + 1)
   - Ambil `vendor_scan_qty` dari `vendor_scan` (count distinct authenticity_label)
   - Ambil `final_scan_qty` dari `final_scan` (sum count_product)

3. Hitung Loss:
   - `loss_vendor_scan` = `input_prod_qty - vendor_scan_qty` (berapa banyak yang diproduksi tapi tidak di-scan vendor)
   - `loss_input_prod` = `master_vendor_qty - input_prod_qty` (berapa banyak codes dari roll yang tidak digunakan)
   - `loss_final_scan` = `vendor_scan_qty - final_scan_qty` (berapa banyak yang hilang antara vendor scan dan final)
   - `total_loss` = `input_prod_qty - final_scan_qty` (loss aktual dari produksi sampai final)
   - `loss_percentage` = `(total_loss / input_prod_qty) * 100` (berdasarkan yang diproduksi)

4. Simpan hasil ke tabel `loss_tracking_result`

---

## 🔍 Trace Authenticity Number

**Fungsi:** Mencari di mana nomor authenticity tertentu muncul dalam sistem

**Sumber Data yang Dicari:**
1. **master_vendor_auth** - Data dari vendor
2. **input_prod_auth** - Data dari UI produksi
3. **vendor_scan** - Data dari scan camera vendor

**Hasil:** Menampilkan semua lokasi dimana authenticity number muncul dengan informasi:
- Source (dari mana data berasal)
- Roll number
- Authenticity label
- Marketing code / Status
- Tanggal
- MO / Vendor
- Timestamp

---

## 📊 Tabel Database

### 1. master_vendor_auth
Data master vendor yang sudah di-sync dari `master_vendor`

### 2. input_prod_auth
Data produksi yang di-generate dari UI (start, end, changeover)

### 3. vendor_scan
Data scan dari camera vendor (perlu di-integrate dengan sistem scan)

### 4. final_scan
Data scan dari camera inspeksi carton (perlu di-integrate dengan sistem scan)

### 5. loss_tracking_result
Hasil perhitungan loss tracking per MO

---

## 🚀 Cara Menggunakan

### 1. Setup Awal
```bash
# Pastikan PostgreSQL sudah setup
npm start
```

### 2. Sync Master Vendor
1. Buka halaman Analisis
2. Klik tab "📉 Loss Tracking"
3. Klik "🔄 Sync Master Vendor"
4. Tunggu sampai selesai

### 3. Generate Input Production Auth
1. Klik "📊 Generate Input Prod"
2. Masukkan tanggal produksi (YYYY-MM-DD)
3. Tunggu sampai selesai

### 4. Calculate Loss Tracking
1. Pilih periode tanggal (start date & end date)
2. Klik "🧮 Calculate All Loss"
3. Sistem akan:
   - Generate input_prod_auth untuk semua tanggal
   - Calculate loss untuk semua MO
4. Hasil akan muncul di tabel

### 5. Trace Authenticity
1. Klik tab "🔍 Trace Authenticity"
2. Masukkan nomor authenticity
3. Klik "🔍 Trace"
4. Hasil akan menampilkan semua lokasi authenticity number

---

## ⚠️ Catatan Penting

1. **Data vendor_scan dan final_scan perlu di-integrate** dengan sistem scan camera yang ada
2. **Master vendor data** harus di-sync terlebih dahulu sebelum calculate loss
3. **Input production auth** harus di-generate sebelum calculate loss
4. **Semua fitur loss tracking memerlukan PostgreSQL** (tidak tersedia dengan SQLite)

---

## 🔗 Integration dengan Sistem Scan Camera

Untuk mengintegrasikan dengan sistem scan camera:

### Vendor Scan
```sql
INSERT INTO vendor_scan (manufacturing_order_id, authenticity_label, status, scanned_at)
VALUES ('MO001', 'AUTH12345', 'OK', NOW());
```

### Final Scan
```sql
INSERT INTO final_scan (manufacturing_order_id, sku_name, count_product, scanned_at)
VALUES ('MO001', 'SKU-001', 100, NOW());
```

Atau buat API endpoint untuk menerima data dari sistem scan camera.

