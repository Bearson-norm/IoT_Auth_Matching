# Integrasi PostgreSQL dengan Frontend

## Overview

Sistem ini sekarang terintegrasi dengan PostgreSQL sebagai database utama, dengan SQLite sebagai fallback. Frontend dapat menggunakan kedua database secara transparan.

## Struktur Database

### Tabel di PostgreSQL

1. **production_start** - Data mulai produksi
   - `id` (SERIAL PRIMARY KEY)
   - `production_leader` (VARCHAR)
   - `mo_number` (VARCHAR) - UNIQUE dengan roll_number
   - `sku_name` (VARCHAR)
   - `authenticity_first` (VARCHAR)
   - `roll_number` (INTEGER)
   - `created_at` (TIMESTAMP)

2. **production_end** - Data akhir produksi
   - `id` (SERIAL PRIMARY KEY)
   - `production_leader` (VARCHAR)
   - `mo_number` (VARCHAR) - UNIQUE dengan roll_number
   - `sku_name` (VARCHAR)
   - `authenticity_last` (VARCHAR)
   - `roll_number` (INTEGER)
   - `created_at` (TIMESTAMP)

3. **production_changeover** - Data changeover
   - `id` (SERIAL PRIMARY KEY)
   - `production_leader` (VARCHAR)
   - `previous_mo_number` (VARCHAR)
   - `new_mo_number` (VARCHAR)
   - `previous_sku_name` (VARCHAR)
   - `new_sku_name` (VARCHAR)
   - `authenticity_initial` (VARCHAR)
   - `roll_number` (INTEGER)
   - `created_at` (TIMESTAMP)

## Konfigurasi

### Environment Variables

```bash
# Database Primary (postgresql atau sqlite)
DB_PRIMARY=postgresql

# PostgreSQL Configuration
PG_HOST=localhost
PG_PORT=5432
PG_DATABASE=iot_auth_matching
PG_USER=iot_app_user
PG_PASSWORD=secure_password_here

# SQLite Configuration (fallback)
SQLITE_PATH=./data/production.db
```

### File Config (config.js)

```javascript
database: {
    primary: 'postgresql', // 'postgresql' atau 'sqlite'
    postgresql: {
        host: 'localhost',
        port: 5432,
        database: 'iot_auth_matching',
        user: 'iot_app_user',
        password: 'secure_password_here'
    }
}
```

## Setup PostgreSQL

1. **Install PostgreSQL** (jika belum terinstall)

2. **Buat Database dan User**
   ```sql
   CREATE DATABASE iot_auth_matching;
   CREATE USER iot_app_user WITH PASSWORD 'secure_password_here';
   GRANT ALL PRIVILEGES ON DATABASE iot_auth_matching TO iot_app_user;
   ```

3. **Install Dependencies**
   ```bash
   npm install
   ```

4. **Setup Tables**
   - Tabel akan dibuat otomatis saat server pertama kali dijalankan
   - Atau jalankan script setup PostgreSQL yang ada di root project

## Cara Kerja

### 1. Koneksi Database

Server akan mencoba koneksi ke PostgreSQL terlebih dahulu. Jika gagal, akan fallback ke SQLite.

```javascript
if (usePostgreSQL) {
    try {
        await postgresql.connect();
        db = postgresql;
    } catch (pgError) {
        // Fallback to SQLite
        await database.connect();
        db = database;
    }
}
```

### 2. API Endpoints

Semua endpoint menggunakan `db` variable yang sudah ditentukan, sehingga transparan antara PostgreSQL dan SQLite.

**Production Endpoints:**
- `POST /api/production/start` - Mulai produksi
- `POST /api/production/end` - Akhiri produksi
- `POST /api/production/changeover` - Changeover

**History Endpoints:**
- `GET /api/history/by-date` - History per hari
- `GET /api/history/detail/:date` - Detail per hari
- `GET /api/history/:type` - History per tipe

**Analysis Endpoints (PostgreSQL only):**
- `GET /api/analysis/production` - Analisis produksi
- `GET /api/analysis/oee` - Analisis OEE
- `GET /api/analysis/leaders` - Performa leader
- `GET /api/analysis/sku` - Performa SKU
- `GET /api/analysis/efficiency` - Metrik efisiensi

### 3. Halaman Analisis

Halaman analisis (`analisis.html`) menyediakan berbagai metode perhitungan:

1. **Overview** - Ringkasan produksi harian
2. **OEE Analysis** - Overall Equipment Effectiveness
3. **Leader Performance** - Performa production leader
4. **SKU Performance** - Performa per SKU
5. **Efficiency Metrics** - Metrik efisiensi produksi

## Metode Perhitungan Analisis

### 1. Production Analysis
- Total MO per hari
- Total leaders per hari
- Total start, end, changeover per hari

### 2. OEE Analysis
- Durasi produksi (jam)
- Quantity produced
- Start dan end time

### 3. Leader Performance
- Total MO yang ditangani
- Total aktivitas
- Rentang waktu aktivitas

### 4. SKU Performance
- Total MO per SKU
- Total produksi per SKU
- Rata-rata durasi produksi

### 5. Efficiency Metrics
- Total jam produksi per hari
- Rata-rata jam per MO
- Jumlah produksi selesai

## Testing

1. **Test Koneksi PostgreSQL**
   ```bash
   node -e "const pg = require('./postgresql'); pg.connect().then(() => console.log('Connected')).catch(e => console.error(e))"
   ```

2. **Test API Endpoints**
   ```bash
   # Start server
   npm start
   
   # Test health check
   curl http://localhost:3000/api/health
   
   # Test analysis (requires PostgreSQL)
   curl http://localhost:3000/api/analysis/production?start_date=2024-01-01&end_date=2024-01-31
   ```

## Troubleshooting

### PostgreSQL Connection Failed
- Pastikan PostgreSQL service berjalan
- Cek kredensial di config.js atau environment variables
- Pastikan database dan user sudah dibuat
- Cek firewall settings

### Analysis Endpoints Return 503
- Analysis features memerlukan PostgreSQL
- Pastikan `DB_PRIMARY=postgresql` di config atau environment
- Pastikan koneksi PostgreSQL berhasil

### Tables Not Created
- Tabel akan dibuat otomatis saat pertama kali connect
- Cek log server untuk error messages
- Pastikan user memiliki permission untuk CREATE TABLE

## Migration dari SQLite ke PostgreSQL

Data dari SQLite tidak akan otomatis di-migrate. Untuk migrasi manual:

1. Export data dari SQLite
2. Import ke PostgreSQL menggunakan script migrasi
3. Update config untuk menggunakan PostgreSQL

## Notes

- PostgreSQL digunakan untuk analisis yang lebih kompleks
- SQLite tetap digunakan sebagai fallback untuk development
- Semua endpoint production (start, end, changeover) bekerja dengan kedua database
- Analysis endpoints hanya tersedia dengan PostgreSQL



