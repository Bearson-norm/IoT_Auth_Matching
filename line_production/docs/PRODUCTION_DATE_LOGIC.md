# Production Date Logic

## Overview

Sistem ini mendukung produksi yang dapat berlangsung dalam **1 hari atau lebih dari 1 hari** (multi-day production).

## Cara Kerja

### 1. Production Start dan End

- **Production Start**: Waktu mulai produksi (disimpan di `production_start.created_at`)
- **Production End**: Waktu selesai produksi (disimpan di `production_end.created_at`)

Kedua waktu ini **tidak harus dalam hari yang sama**. Produksi dapat dimulai di hari tertentu dan selesai di hari berikutnya.

### 2. Generate Input Prod Auth

Fungsi `generateInputProdAuth(productionDate)` akan:

- Mengambil semua produksi yang **MULAI** pada `productionDate`
- Tidak peduli kapan produksi tersebut **SELESAI**
- Jika produksi dimulai di hari A dan selesai di hari B, produksi tersebut akan di-generate saat memanggil `generateInputProdAuth` dengan tanggal hari A

**Contoh:**
```
Production Start: 2025-11-09 09:36:00
Production End:   2025-11-10 17:36:00  (hari berikutnya)

Jika memanggil: generateInputProdAuth('2025-11-09')
→ Akan di-generate (karena start date = 2025-11-09)

Jika memanggil: generateInputProdAuth('2025-11-10')
→ TIDAK akan di-generate (karena start date ≠ 2025-11-10)
```

### 3. History by Date

Fungsi `getHistoryByDate()` dan `getHistoryDetailByDate(date)` akan:

- Menampilkan semua aktivitas (start, end, changeover) yang terjadi pada tanggal tertentu
- Jika produksi span multiple days, akan muncul di:
  - Hari start (untuk start activity)
  - Hari end (untuk end activity)

**Contoh:**
```
Production Start: 2025-11-09 09:36:00
Production End:   2025-11-10 17:36:00

History untuk 2025-11-09:
→ Menampilkan START activity

History untuk 2025-11-10:
→ Menampilkan END activity
```

### 4. Loss Tracking Calculation

Fungsi `calculateLossTracking(moNumber, productionDate)` menggunakan `productionDate` sebagai referensi untuk:

- Mencari `input_prod_auth` yang sesuai dengan MO dan tanggal produksi
- `productionDate` di sini mengacu pada tanggal **start** produksi

## Best Practices

### Untuk Produksi 1 Hari

Jika produksi selalu selesai dalam 1 hari:

1. Pastikan `production_start.created_at` dan `production_end.created_at` dalam hari yang sama
2. Generate `input_prod_auth` untuk setiap hari produksi
3. Tidak ada perubahan logic yang diperlukan

### Untuk Produksi Multi-Hari

Jika produksi bisa span multiple days:

1. Input `production_start` saat mulai produksi
2. Input `production_end` saat selesai produksi (bisa hari berbeda)
3. Generate `input_prod_auth` untuk tanggal **start** produksi
4. History akan menampilkan start dan end di hari masing-masing

## Query Examples

### Cek Produksi Multi-Hari

```sql
-- Cari produksi yang span multiple days
SELECT 
    s.mo_number,
    DATE(s.created_at) as start_date,
    DATE(e.created_at) as end_date,
    e.created_at - s.created_at as duration
FROM production_start s
INNER JOIN production_end e ON s.mo_number = e.mo_number AND s.roll_number = e.roll_number
WHERE DATE(s.created_at) != DATE(e.created_at)
ORDER BY s.created_at DESC;
```

### Generate Input Prod Auth untuk Semua Hari

```sql
-- Generate untuk semua hari yang ada production start
SELECT DISTINCT DATE(created_at) as prod_date
FROM production_start
ORDER BY prod_date;
```

Kemudian panggil `generateInputProdAuth()` untuk setiap tanggal.

## Migration Notes

Jika sebelumnya sistem mengasumsikan 1 hari saja, tidak ada perubahan database yang diperlukan. Logic sudah mendukung multi-day production secara default.



