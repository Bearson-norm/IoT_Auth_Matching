# Production Relay System - OEE Communication

Sistem komunikasi relay untuk production ke server untuk keperluan OEE dengan menggunakan MQTT dan SQLite.

## Fitur

- ✅ **Mulai Produksi**: Mengirim data mulai produksi dengan roll number terkunci di 1
- ✅ **Akhiri Produksi**: Mengirim data akhir produksi dengan roll number yang tidak digunakan
- ✅ **Changeover**: Mengirim data changeover di pertengahan proses produksi
- ✅ **MQTT Communication**: Komunikasi real-time dengan server via MQTT
- ✅ **SQLite Storage**: Penyimpanan data lokal menggunakan SQLite
- ✅ **Modern UI**: Antarmuka web yang modern dan responsif dengan modal popup

## Persyaratan

- Node.js >= 14.0.0
- NPM atau Yarn
- MQTT Broker (optional, jika tidak tersedia data tetap disimpan di database)

## Instalasi

1. Install dependencies:
```bash
npm install
```

2. Konfigurasi MQTT (opsional):
   - Buat file `.env` atau set environment variables:
   ```
   MQTT_HOST=localhost
   MQTT_PORT=1883
   MQTT_CLIENT_ID=production_relay_client
   MQTT_USERNAME=your_username (opsional)
   MQTT_PASSWORD=your_password (opsional)
   MQTT_TOPIC_START=production/oee/start
   MQTT_TOPIC_END=production/oee/end
   MQTT_TOPIC_CHANGEOVER=production/oee/changeover
   PORT=3000
   ```

## Penggunaan

### Menjalankan Aplikasi

```bash
# Development mode
npm start

# Development mode dengan auto-reload
npm run dev
```

Aplikasi akan berjalan di `http://localhost:3000`

### Build Production

```bash
# Build aplikasi
npm run build

# Atau build step by step
npm run build:copy    # Copy files
npm run build:minify  # Minify CSS/JS
```

## Struktur Data

### Mulai Produksi (Start Production)
```json
{
  "type": "production_start",
  "production_leader": "Nama Leader",
  "mo_number": "MO123456",
  "sku_name": "SKU-ABC",
  "authenticity_first": "AUTH001",
  "roll_number": 1,
  "timestamp": "2024-01-01T10:00:00.000Z"
}
```

### Akhir Produksi (End Production)
```json
{
  "type": "production_end",
  "production_leader": "Nama Leader",
  "mo_number": "MO123456",
  "sku_name": "SKU-ABC",
  "authenticity_last": "AUTH999",
  "roll_number": 5,
  "timestamp": "2024-01-01T18:00:00.000Z"
}
```

### Changeover
```json
{
  "type": "production_changeover",
  "mo_number": "MO123456",
  "sku_name": "SKU-XYZ",
  "authenticity_initial": "AUTH500",
  "roll_number": 3,
  "timestamp": "2024-01-01T14:00:00.000Z"
}
```

## API Endpoints

### POST `/api/production/start`
Memulai produksi

**Request Body:**
```json
{
  "production_leader": "Nama Leader",
  "mo_number": "MO123456",
  "sku_name": "SKU-ABC",
  "authenticity_first": "AUTH001"
}
```

### POST `/api/production/end`
Mengakhiri produksi

**Request Body:**
```json
{
  "production_leader": "Nama Leader",
  "mo_number": "MO123456",
  "sku_name": "SKU-ABC",
  "authenticity_last": "AUTH999",
  "roll_number": 5
}
```

### POST `/api/production/changeover`
Melakukan changeover

**Request Body:**
```json
{
  "mo_number": "MO123456",
  "sku_name": "SKU-XYZ",
  "authenticity_initial": "AUTH500",
  "roll_number": 3
}
```

### GET `/api/history/:type`
Mengambil riwayat produksi

**Parameters:**
- `type`: `start`, `end`, atau `changeover`
- `limit`: Jumlah data (default: 50)

**Example:**
```
GET /api/history/start?limit=20
```

### GET `/api/health`
Status kesehatan sistem

**Response:**
```json
{
  "success": true,
  "status": "healthy",
  "database": "connected",
  "mqtt": "connected",
  "timestamp": "2024-01-01T10:00:00.000Z"
}
```

## Database

Database SQLite akan dibuat otomatis di `data/production.db` dengan tabel:

- `production_start`: Data mulai produksi
- `production_end`: Data akhir produksi
- `production_changeover`: Data changeover
- `mqtt_logs`: Log komunikasi MQTT

## Struktur Proyek

```
line_production/
├── server.js           # Express server
├── database.js         # SQLite database module
├── mqttClient.js       # MQTT client module
├── config.js           # Configuration
├── build.js            # Build script
├── package.json        # Dependencies
├── README.md           # Dokumentasi
├── data/               # Database files (auto-generated)
│   └── production.db
└── public/             # Frontend files
    ├── index.html      # UI HTML
    ├── style.css       # Styling
    └── app.js          # Frontend JavaScript
```

## Catatan

- Jika MQTT broker tidak tersedia, aplikasi tetap berjalan dan data akan disimpan di database
- Roll number untuk mulai produksi selalu terkunci di 1
- Semua data otomatis tersimpan di SQLite dan dikirim via MQTT (jika tersedia)
- UI menggunakan modal popup untuk input data

## Troubleshooting

### MQTT tidak terhubung
- Pastikan MQTT broker berjalan
- Periksa konfigurasi MQTT_HOST dan MQTT_PORT
- Data tetap akan tersimpan di database meskipun MQTT tidak terhubung

### Database error
- Pastikan folder `data/` dapat diakses
- Hapus `data/production.db` jika terjadi error untuk membuat ulang

### Port sudah digunakan
- Ubah PORT di environment variable atau config.js
- Default port: 3000

## Lisensi

MIT






