# IoT Authentication Matching System

Sistem lengkap untuk tracking dan matching kode authenticity dari vendor hingga scanning oleh mesin dalam proses produksi IoT.

## 📁 Struktur Project

```
IoT_Auth_Matching/
├── database/                    # Database setup dan dokumentasi
│   ├── database_schema.sql      # Schema database utama
│   ├── deploy_database.sql      # Script deployment
│   ├── sample_data_and_queries.sql
│   └── *.md                     # Dokumentasi database
│
├── line_production/             # Aplikasi Production Line
│   ├── server.js                # Express server utama
│   ├── config.js                # Konfigurasi aplikasi
│   ├── database.js              # SQLite database module
│   ├── postgresql.js            # PostgreSQL database module
│   ├── mqttClient.js            # MQTT client
│   │
│   ├── services/                # Service modules
│   │   ├── warehouseService.js
│   │   ├── warehouseMOService.js
│   │   └── odooService.js
│   │
│   ├── scripts/                 # Utility scripts
│   │   ├── check_*.js           # Scripts untuk checking data
│   │   ├── fix_*.js             # Scripts untuk fixing data
│   │   ├── insert_*.js          # Scripts untuk insert data
│   │   ├── get_*.js             # Scripts untuk get data
│   │   ├── sync_*.js            # Scripts untuk sync data
│   │   └── *.bat, *.ps1         # Setup scripts
│   │
│   ├── tests/                   # Test files
│   │   ├── test_*.js
│   │   └── test_*.py
│   │
│   ├── docs/                    # Dokumentasi
│   │   ├── README.md            # Dokumentasi utama
│   │   ├── QUICK_START.md       # Quick start guide
│   │   ├── API_*.md             # API documentation
│   │   └── *.md                 # Dokumentasi lainnya
│   │
│   ├── examples/                # Contoh penggunaan
│   │   ├── example_warehouse_api.js
│   │   ├── example_odoo_api.js
│   │   └── example_integrated.js
│   │
│   ├── public/                  # Frontend files
│   │   ├── index.html
│   │   ├── style.css
│   │   └── *.js
│   │
│   ├── data/                    # Database files (auto-generated)
│   ├── logs/                    # Log files
│   └── package.json
│
├── database_schema.sql          # Root level schema
├── database_schema_postgresql.sql
├── production_api_postgresql.php
├── production_procedures_postgresql.sql
├── setup_postgresql.bat
├── setup_postgresql.ps1
└── README.md                    # File ini
```

## 🚀 Quick Start

### 1. Setup Database

Lihat dokumentasi di folder `database/`:
- `database/QUICK_START.md` - Panduan cepat setup database
- `database/database_schema.sql` - Schema database

### 2. Setup Production Line Application

```bash
cd line_production
npm install
npm start
```

Lihat dokumentasi lengkap di:
- `line_production/docs/README.md` - Dokumentasi utama
- `line_production/docs/QUICK_START.md` - Quick start guide

## 📚 Dokumentasi

### Database
- **Quick Start**: `database/QUICK_START.md`
- **API Documentation**: `database/API_Documentation.md`
- **Project Summary**: `database/PROJECT_SUMMARY.md`

### Production Line Application
- **Main README**: `line_production/docs/README.md`
- **Quick Start**: `line_production/docs/QUICK_START.md`
- **API Guides**: `line_production/docs/API_*.md`
- **Setup Guides**: `line_production/docs/SETUP_*.md`
- **Troubleshooting**: `line_production/docs/TROUBLESHOOTING_*.md`

## 🛠️ Fitur Utama

### Database System
- ✅ PostgreSQL database dengan schema lengkap
- ✅ Tracking authenticity codes dari vendor hingga scanning
- ✅ Master data untuk vendor, warehouse, dan produksi
- ✅ Stored procedures dan views untuk reporting

### Production Line Application
- ✅ REST API untuk production tracking
- ✅ MQTT integration untuk real-time communication
- ✅ SQLite dan PostgreSQL support
- ✅ Warehouse API integration
- ✅ Odoo API integration
- ✅ Web UI untuk monitoring
- ✅ Scheduled data sync
- ✅ Loss tracking dan calculation

## 📦 Dependencies

### Production Line Application
- Node.js >= 14.0.0
- Express.js
- MQTT client
- PostgreSQL client (pg)
- SQLite3

Lihat `line_production/package.json` untuk daftar lengkap dependencies.

## 🔧 Scripts yang Tersedia

Lihat `line_production/package.json` untuk daftar lengkap npm scripts:

```bash
npm start                    # Start server
npm run dev                  # Development mode dengan auto-reload
npm run test-warehouse       # Test warehouse API
npm run test-odoo            # Test Odoo API
npm run sync-warehouse       # Sync warehouse data
npm run sync-warehouse-schedule  # Scheduled sync
```

## 📝 Catatan

- Database files (SQLite) akan dibuat otomatis di `line_production/data/`
- Log files akan tersimpan di `line_production/logs/`
- Pastikan PostgreSQL sudah terinstall dan running untuk menggunakan PostgreSQL
- MQTT broker bersifat opsional - aplikasi tetap berjalan tanpa MQTT

## 📄 Lisensi

MIT

