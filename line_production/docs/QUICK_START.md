# 🚀 Quick Start Guide - Production Relay System

Panduan cepat untuk menjalankan aplikasi Production Relay System yang sudah dioptimalkan dengan fitur Changeover.

## 📋 Prasyarat

1. **Node.js** (versi 14.0.0 atau lebih baru)
   - Download dari: https://nodejs.org/
   - Verifikasi instalasi: `node --version`

2. **NPM** (biasanya sudah termasuk dengan Node.js)
   - Verifikasi: `npm --version`

3. **MQTT Broker** (Opsional - jika tidak ada, aplikasi tetap berjalan tanpa MQTT)
   - Contoh: Mosquitto, HiveMQ, dll

## 🔧 Instalasi

### Langkah 1: Buka Terminal/Command Prompt

Buka terminal atau command prompt di folder project:
```bash
cd line_production
```

### Langkah 2: Install Dependencies

Install semua package yang diperlukan:
```bash
npm install
```

Ini akan menginstall:
- express (web server)
- sqlite3 (database)
- mqtt (MQTT client)
- cors (CORS middleware)
- body-parser (request parser)

### Langkah 3: Konfigurasi (Opsional)

Jika ingin menggunakan MQTT, edit file `config.js` atau set environment variables:

**Windows (PowerShell):**
```powershell
$env:MQTT_HOST="localhost"
$env:MQTT_PORT="1883"
$env:PORT="3000"
```

**Windows (CMD):**
```cmd
set MQTT_HOST=localhost
set MQTT_PORT=1883
set PORT=3000
```

**Linux/Mac:**
```bash
export MQTT_HOST=localhost
export MQTT_PORT=1883
export PORT=3000
```

Atau edit langsung file `config.js` jika perlu.

## ▶️ Menjalankan Aplikasi

### Mode Development (Recommended)

Jalankan dengan auto-reload (perubahan file otomatis restart):
```bash
npm run dev
```

Atau jalankan normal:
```bash
npm start
```

### Output yang Diharapkan

Jika berhasil, Anda akan melihat:
```
========================================
Production Relay Server Running
========================================
Server: http://localhost:3000
Database: SQLite connected
MQTT: Connected (atau Disconnected jika tidak ada broker)
========================================
```

## 🌐 Mengakses Aplikasi

Buka browser dan akses:
```
http://localhost:3000
```

## 📱 Fitur yang Tersedia

### 1. Mulai Produksi
- Klik tombol "📊 Mulai Produksi"
- Isi form: Production Leader, MO Number, SKU, Authenticity First
- Roll number otomatis terkunci di 1

### 2. Akhiri Produksi
- Klik tombol "✅ Akhiri Produksi"
- Isi form: Production Leader, MO Number, SKU, Authenticity Last, Roll Number tidak digunakan

### 3. Changeover (Fitur Baru!)
- Klik tombol "🔄 Changeover"
- Pilih MO Number sebelumnya dari dropdown
- Sistem otomatis mengisi authenticity initial dari produksi sebelumnya
- Input MO Number baru, SKU baru, dan roll number
- Sistem akan membuat produksi baru otomatis

## 🗄️ Database

Database SQLite akan otomatis dibuat di:
```
line_production/data/production.db
```

Tabel yang dibuat:
- `production_start` - Data mulai produksi
- `production_end` - Data akhir produksi
- `production_changeover` - Data changeover (dengan kolom baru)
- `mqtt_logs` - Log MQTT

## 🔍 Troubleshooting

### Error: "Cannot find module"
**Solusi:** Jalankan `npm install` lagi

### Error: "Port 3000 already in use"
**Solusi:** 
- Tutup aplikasi lain yang menggunakan port 3000
- Atau ubah port di `config.js` atau set `PORT=3001`

### Error: "MQTT connection failed"
**Solusi:**
- Ini normal jika tidak ada MQTT broker
- Aplikasi tetap berjalan, data tetap tersimpan di database
- Untuk menggunakan MQTT, pastikan broker sudah running

### Database tidak terbuat
**Solusi:**
- Pastikan folder `data` bisa diakses (permission write)
- Aplikasi akan otomatis membuat folder jika belum ada

## 📝 Testing Fitur Changeover

1. **Buat produksi pertama:**
   - Klik "Mulai Produksi"
   - Isi: MO Number = "MO001", SKU = "SKU-A", Authenticity First = "1000"
   - Submit

2. **Akhiri produksi pertama:**
   - Klik "Akhiri Produksi"
   - Isi: MO Number = "MO001", Authenticity Last = "2000", Roll Number = 1
   - Submit

3. **Lakukan Changeover:**
   - Klik "Changeover"
   - Pilih "MO001" dari dropdown
   - Sistem otomatis mengisi authenticity initial = "2000"
   - Isi: MO Number Baru = "MO002", SKU Baru = "SKU-B", Roll Number = 1
   - Submit
   - Produksi baru (MO002) otomatis dibuat!

## 🛑 Menghentikan Aplikasi

Tekan `Ctrl + C` di terminal untuk menghentikan aplikasi.

## 📚 Informasi Lebih Lanjut

Lihat file `README.md` untuk dokumentasi lengkap.

---

**Selamat menggunakan! 🎉**



