# Setup dari Postman Collection - Panduan

## 📋 Ringkasan

Script untuk membaca konfigurasi dari Postman Collection (`API Authenticity.postman_collection.json`) dan menggunakannya untuk setup Warehouse API secara otomatis.

---

## 🚀 Quick Start

### 1. Setup Otomatis dari Postman Collection

```bash
cd line_production
npm run setup-from-postman
```

Script ini akan:
- ✅ Membaca konfigurasi dari `API Authenticity.postman_collection.json`
- ✅ Extract base URL, username, password
- ✅ Extract semua endpoint yang tersedia
- ✅ Set environment variables
- ✅ Update `config.js`
- ✅ Buat file `.env`
- ✅ Option untuk test connection

### 2. Lihat Konfigurasi dari Collection

```bash
npm run load-postman
```

Script ini akan menampilkan:
- Collection name
- Base URL (jika ada di variable)
- Username & password dari Get Token endpoint
- Daftar semua endpoint
- Format environment variables
- Format config.js

---

## 📝 Cara Kerja

### 1. Load Postman Collection

Script membaca file `API Authenticity.postman_collection.json` dan extract:

**Variables:**
- `warehouse` → Base URL untuk API

**Endpoints:**
- Vendor by Marketing Id
- Vendor by Serial
- Vendor by Delivery Date
- Repacking by Authenticity Id
- Get Token

**Authentication:**
- Username & password dari body request "Get Token"

### 2. Generate Configuration

Dari collection, script generate:

```javascript
{
    baseURL: 'http://warehouse-api.example.com',  // dari variable "warehouse"
    username: 'foom',                              // dari Get Token endpoint
    password: 'foom',                              // dari Get Token endpoint
    endpoints: [...],                              // semua endpoint yang ditemukan
    collectionName: 'API Authenticity'
}
```

### 3. Setup Environment

Script akan:
1. Set environment variables untuk session saat ini
2. Update `config.js` dengan konfigurasi warehouse
3. Buat file `.env` untuk konfigurasi permanen

---

## 🔧 Manual Setup

Jika base URL tidak di-set di Postman collection variable, script akan meminta input manual:

```
⚠️  Base URL not set in Postman collection variable "warehouse"
ℹ️  Please enter the Warehouse API base URL:
  Base URL: http://warehouse-api.example.com
```

---

## 📊 Output Script

### load-postman-config.js

```
========================================
  Postman Collection Configuration
========================================

Collection: API Authenticity
Base URL: http://warehouse-api.example.com
Username: foom
Password: foom

Endpoints found: 5

1. Vendor by Marketing Id
   Method: GET
   Path: /authenticity/vendor
   
2. Vendor by Serial
   Method: GET
   Path: /authenticity/vendor
   
3. Vendor by Delivery Date
   Method: GET
   Path: /authenticity/vendor
   
4. Repacking by Authenticty Id
   Method: GET
   Path: /authenticity/repacking
   Auth: Required (bearer)
   
5. Get Token
   Method: POST
   Path: /get-token

========================================

Environment Variables:
WAREHOUSE_API_URL=http://warehouse-api.example.com
WAREHOUSE_USERNAME=foom
WAREHOUSE_PASSWORD=foom

Config.js format:
warehouse: {
    baseURL: process.env.WAREHOUSE_API_URL || 'http://warehouse-api.example.com',
    username: process.env.WAREHOUSE_USERNAME || 'foom',
    password: process.env.WAREHOUSE_PASSWORD || 'foom',
    timeout: parseInt(process.env.WAREHOUSE_TIMEOUT) || 30000
}
```

### setup-from-postman.js

```
============================================================
  Setup Warehouse API from Postman Collection
============================================================

ℹ️  Loading Postman collection...

Configuration from Postman Collection:

  Collection: API Authenticity
  Base URL: http://warehouse-api.example.com
  Username: foom
  Password: ****
  Endpoints: 5 found

ℹ️  Setting environment variables...
✅ Environment variables set for current session!

Current configuration:
  WAREHOUSE_API_URL = http://warehouse-api.example.com
  WAREHOUSE_USERNAME = foom
  WAREHOUSE_PASSWORD = ****

ℹ️  Updating config.js...
✅ config.js updated!

ℹ️  Creating .env file...
✅ .env file created!

Endpoints found in collection:

1. Vendor by Marketing Id
   GET /authenticity/vendor
   Query params: marketing_id=FBAS77558981, limit=1, page=1, source=WMS

2. Vendor by Serial
   GET /authenticity/vendor
   Query params: serial=1300300624, limit=1, page=1

3. Vendor by Delivery Date
   GET /authenticity/vendor
   Query params: delivery_date=2023-05-20, limit=1, page=1

4. Repacking by Authenticty Id
   GET /authenticity/repacking
   🔒 Requires authentication
   Query params: authenticity_id=01024585539, source=CRM

5. Get Token
   POST /get-token

============================================================
✅ Setup completed successfully!
============================================================

Do you want to test the connection now? (y/n):
```

---

## 🔍 Troubleshooting

### Problem: Base URL tidak ditemukan di collection

**Solusi:**
1. Buka Postman Collection
2. Set variable `warehouse` dengan base URL yang benar
3. Save collection
4. Jalankan script lagi

Atau input manual saat script meminta.

### Problem: Username/password tidak sesuai

**Solusi:**
1. Check body request di endpoint "Get Token" di Postman
2. Pastikan format JSON benar: `{"username": "...", "password": "..."}`
3. Update collection jika perlu
4. Jalankan script lagi

### Problem: Collection file tidak ditemukan

**Error:**
```
Error: Postman collection not found: .../API Authenticity.postman_collection.json
```

**Solusi:**
1. Pastikan file `API Authenticity.postman_collection.json` ada di folder `line_production`
2. Atau specify path manual:
```javascript
const loader = new PostmanConfigLoader('/path/to/collection.json');
```

---

## 💡 Tips

1. **Update Postman Collection Variable**
   - Buka Postman
   - Edit Collection → Variables
   - Set `warehouse` variable dengan base URL yang benar
   - Save collection

2. **Gunakan .env untuk Production**
   - File `.env` dibuat otomatis
   - Jangan commit `.env` ke git (tambahkan ke `.gitignore`)
   - Gunakan environment variables di production server

3. **Test Setelah Setup**
   - Script akan tanya apakah ingin test connection
   - Atau jalankan manual: `npm run test-warehouse`

---

## 📚 Referensi

- [Warehouse API Usage](./WAREHOUSE_API_USAGE.md)
- [Setup Warehouse API](./SETUP_WAREHOUSE_API.md)
- [API Authenticity Analysis](./ANALISIS_API_AUTHENTICITY.md)

---

**Dibuat:** Script untuk setup otomatis dari Postman Collection


