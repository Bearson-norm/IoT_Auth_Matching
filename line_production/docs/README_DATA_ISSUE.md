# Masalah Data Tidak Ter-load

## Diagnosis

Setelah pemeriksaan, ditemukan bahwa:

1. ✅ **Endpoint API berfungsi dengan baik** - Status 200, success: true
2. ✅ **Koneksi PostgreSQL berhasil** - Database terhubung
3. ❌ **Tabel `input_prod_auth` kosong** - Tidak ada data untuk ditampilkan
4. ❌ **Tabel `production_start` dan `production_end` kosong** - Data sumber tidak ada

## Penyebab

Tabel `input_prod_auth` di-generate dari data `production_start` dan `production_end`. Karena kedua tabel tersebut kosong, maka `input_prod_auth` juga kosong.

## Solusi

### Opsi 1: Generate Data Dummy (Recommended)

Jalankan script untuk mengisi semua data dummy:

```bash
cd line_production
npm run dummy-data
```

Script ini akan:
- Mengisi `master_vendor` (21 rolls, 10000 codes each)
- Mengisi `production_start` dan `production_end` (21 MOs, 7 days)
- Generate `input_prod_auth` dari production data
- Mengisi `vendor_scan` (10000 records)
- Mengisi `final_scan` (21 records)

### Opsi 2: Generate Input Prod Auth dari Data Existing

Jika sudah ada data di `production_start` dan `production_end`, jalankan:

```bash
cd line_production
node check_and_fix_data.js
```

Script ini akan:
- Memeriksa status semua tabel
- Generate `input_prod_auth` dari data production yang ada

### Opsi 3: Input Data Manual via UI

1. Buka aplikasi di browser
2. Input data "Start Production" dan "End Production" melalui form
3. Data akan otomatis tersimpan dan bisa di-generate ke `input_prod_auth`

## Verifikasi

Setelah mengisi data, verifikasi dengan:

```bash
cd line_production
node test_endpoint.js
```

Atau cek langsung di browser:
- Buka halaman Analisis
- Pilih tab "Data Tables"
- Pilih "Input Production Auth"
- Klik "Muat Data"

## Troubleshooting

### Jika masih kosong setelah menjalankan dummy-data:

1. **Cek koneksi PostgreSQL:**
   ```bash
   node -e "const pg = require('./postgresql'); pg.connect().then(() => console.log('OK')).catch(e => console.error(e));"
   ```

2. **Cek data di database:**
   ```bash
   node check_and_fix_data.js
   ```

3. **Cek server logs:**
   - Pastikan server berjalan dengan `npm start`
   - Lihat console untuk error messages
   - Cek apakah ada error saat insert data

4. **Cek browser console:**
   - Buka Developer Tools (F12)
   - Lihat tab Console untuk error messages
   - Lihat tab Network untuk melihat response dari API

## Catatan

- Pastikan PostgreSQL service berjalan
- Pastikan kredensial database di `config.js` benar
- Pastikan database `iot_auth_matching` sudah dibuat
- Pastikan user `iot_app_user` memiliki permission yang cukup



