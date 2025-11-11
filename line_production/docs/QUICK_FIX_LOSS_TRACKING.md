# 🔧 Quick Fix: Loss Tracking Tidak Berfungsi

## Masalah yang Ditemukan

1. **Data dummy menggunakan tanggal di masa depan** (2025-11-09 ke depan)
2. **Default date range di UI** adalah 30 hari ke belakang, tapi data dummy hanya 7 hari
3. **Roll number format mismatch** sudah diperbaiki

## Perbaikan yang Dilakukan

### 1. Script Dummy Data (`insert_dummy_data.js`)
- ✅ **Diubah**: Menggunakan tanggal **7 hari ke belakang** dari hari ini (bukan 7 hari ke depan)
- ✅ **Base date**: `today - 7 days` (7 hari yang lalu)
- ✅ **Production dates**: Dari 6 hari yang lalu sampai kemarin (total 7 hari)
- ✅ **Tanggal konsisten**: Semua tabel menggunakan tanggal yang sama

### 2. Frontend Default Date Range (`analisis.js`)
- ✅ **Diubah**: Default date range dari 30 hari menjadi **7 hari ke belakang**
- ✅ **Sesuai dengan data dummy**: Data akan langsung terlihat saat membuka halaman

## Cara Menggunakan

### Step 1: Hapus Data Lama dan Insert Data Baru
```bash
cd line_production
npm run dummy-data
```

Script ini akan:
1. Menghapus semua data lama
2. Insert data baru dengan tanggal 7 hari ke belakang
3. Generate `input_prod_auth` untuk semua tanggal
4. Insert `vendor_scan` dan `final_scan` data
5. **Otomatis calculate loss tracking** untuk semua MO

### Step 2: Buka UI dan Test
1. Buka browser: `http://localhost:3000/analisis.html`
2. Tab "Loss Tracking" akan otomatis menampilkan data (karena default date range sudah 7 hari)
3. Jika tidak muncul, klik "Muat Data" atau sesuaikan date range

### Step 3: Jika Masih Tidak Berfungsi
Jalankan script fix:
```bash
cd line_production
npm run fix-loss
```

Script ini akan:
- Generate `input_prod_auth` untuk semua tanggal yang ada
- Calculate loss tracking untuk semua MO
- Menampilkan summary hasil

## Verifikasi Data

### Cek Data di Database
```bash
cd line_production
npm run test-loss
```

Script ini akan:
- Menampilkan jumlah data di setiap tabel
- Test calculate loss tracking untuk 1 MO sample
- Menampilkan roll number matching status

## Troubleshooting

### Jika Data Tidak Muncul di UI:
1. **Cek date range**: Pastikan date range mencakup tanggal data dummy
2. **Cek console browser**: Lihat error di browser console (F12)
3. **Cek server logs**: Lihat error di terminal server
4. **Cek database**: Jalankan `npm run test-loss` untuk verifikasi data

### Jika Loss Tracking Calculation Gagal:
1. **Pastikan `input_prod_auth` sudah di-generate**: 
   - Klik "Generate Input Prod" di UI, atau
   - Jalankan `npm run fix-loss`
2. **Pastikan roll number match**: 
   - Roll di `master_vendor`: "000", "001", "002" (string dengan padding)
   - Roll di `input_prod_auth`: 0, 1, 2 (integer)
   - Script sudah handle konversi otomatis
3. **Cek error message**: Lihat console log untuk detail error

## Format Data Dummy

### Master Vendor
- **Roll**: "000", "001", "002", ... "020" (21 rolls)
- **Authenticity codes**: 1 sampai 10000 per roll
- **Tanggal kirim**: 7 hari yang lalu
- **Vendor**: SEAL

### Production Data
- **21 MOs**: PROD/LIQUID/0001 sampai PROD/LIQUID/0021
- **7 hari**: Dari 6 hari yang lalu sampai kemarin
- **3 MOs per hari**: Total 21 MOs
- **Authenticity range**: 00001 sampai 00900 (900 codes per MO)
- **Leader**: JOHN DOE

### Vendor Scan
- **10000 records**: Total kombinasi authenticity label
- **Status**: CORRECT
- **Tanggal**: Sesuai dengan production date

### Final Scan
- **21 records**: 1 record per MO
- **Count product**: ~99% dari input (891-900 dari 900)
- **Tanggal**: Sesuai dengan production date

## Catatan

- **Tanggal dinamis**: Data dummy selalu menggunakan tanggal relatif (7 hari ke belakang dari hari ini)
- **Auto-calculate**: Script dummy data otomatis calculate loss tracking
- **Roll number**: Sudah handle konversi format (integer ↔ string dengan padding)



