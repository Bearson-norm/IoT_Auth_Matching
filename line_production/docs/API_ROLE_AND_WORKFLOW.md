# 🔌 Peran dan Alur Kerja API dalam Sistem

## 📋 Overview

Sistem ini menggunakan **3 jenis API** yang bekerja secara terintegrasi untuk mendukung operasi produksi:

1. **Warehouse API (Authenticity API)** - Sumber data MO dari sistem warehouse
2. **Odoo API** - Sumber data MO dari sistem ERP Odoo
3. **External API (FastAPI)** - Penerima data produksi untuk sistem eksternal

---

## 🏗️ Arsitektur API dalam Sistem

```
┌─────────────────┐
│   Frontend UI   │
│  (index.html)   │
└────────┬────────┘
         │
         ▼
┌─────────────────────────────────────┐
│      Backend Server (Express)       │
│  ┌───────────────────────────────┐  │
│  │  MOSyncService                │  │
│  │  - Query Warehouse API        │  │
│  │  - Query Odoo API             │  │
│  │  - Sync ke mo_cache           │  │
│  └───────────────────────────────┘  │
│  ┌───────────────────────────────┐  │
│  │  APIIntegrationService        │  │
│  │  - Kirim ke External API      │  │
│  └───────────────────────────────┘  │
└────────┬────────────────────────────┘
         │
    ┌────┴────┬──────────┬────────────┐
    ▼         ▼          ▼            ▼
┌────────┐ ┌──────┐ ┌──────────┐ ┌─────────┐
│Warehouse│ │Odoo │ │External  │ │  MQTT   │
│  API   │ │ API  │ │   API    │ │ Broker  │
└────────┘ └──────┘ └──────────┘ └─────────┘
```

---

## 1️⃣ Warehouse API (Authenticity API)

### **Peran:**
- **Sumber data MO** dari sistem warehouse/WMS
- Menyediakan informasi authenticity codes dan vendor data
- Menyediakan data MO berdasarkan delivery date

### **Endpoint yang Digunakan:**
```
GET /authenticity/vendor?delivery_date=YYYY-MM-DD
GET /authenticity/vendor?marketing_id=XXX
GET /authenticity/vendor?serial=XXX
POST /get-token (untuk authentication)
```

### **Alur Kerja:**

#### **A. Scheduled Sync (Setiap 10 Menit)**
```
1. MOSyncService.syncMOs() dipanggil oleh cron job
2. Query Warehouse API untuk 3 hari (kemarin, hari ini, besok)
3. Parse response dan extract MO data:
   - mo_number
   - sku_name
   - quantity_target
   - delivery_date
   - vendor_name
   - authenticity_start/end
4. Simpan ke mo_cache dengan status 'idle'
5. Update status berdasarkan production instances
```

#### **B. Manual Query (Saat User Membutuhkan)**
```
1. User mencari MO di frontend
2. Frontend call: GET /api/warehouse/search-mo?q=keyword
3. Backend query Warehouse API
4. Return hasil ke frontend
```

### **Data yang Dikembalikan:**
```json
{
  "success": true,
  "data": [
    {
      "mo_number": "MO12345",
      "sku_name": "SKU-ABC",
      "vendor_name": "Vendor XYZ",
      "delivery_date": "2024-01-15",
      "authenticity_start": "1000001",
      "authenticity_end": "1000100"
    }
  ]
}
```

---

## 2️⃣ Odoo API

### **Peran:**
- **Sumber data MO** dari sistem ERP Odoo
- Menyediakan informasi stock picking dan production orders
- Menyediakan data SKU dan quantity dari stock moves

### **Endpoint yang Digunakan:**
```
POST https://foomx.odoo.com/web/dataset/call_kw
- Model: stock.picking
- Method: search_read
- Filter: picking_type_id = 347 (Production)
```

### **Alur Kerja:**

#### **A. Scheduled Sync (Setiap 10 Menit)**
```
1. MOSyncService.syncFromOdoo() dipanggil
2. Query Odoo API untuk production pickings
3. Extract MO number dari field 'origin'
4. Query stock.move untuk mendapatkan:
   - SKU name (product_id)
   - Quantity target (product_uom_qty)
5. Simpan ke mo_cache dengan source='odoo'
6. Update status berdasarkan state Odoo:
   - 'done' → 'finished'
   - 'assigned'/'confirmed' → 'on-going'
```

#### **B. Data Mapping:**
```
Odoo Response → mo_cache
├── origin → mo_number
├── product_id[1] → sku_name
├── product_uom_qty → quantity_target
├── scheduled_date → delivery_date
├── partner_id[1] → vendor_name
└── state → status (mapped)
```

### **Data yang Dikembalikan:**
```json
{
  "jsonrpc": "2.0",
  "result": [
    {
      "id": 660465,
      "name": "PROD/SFP/18144",
      "origin": "PROD/MO/19131",
      "state": "done",
      "scheduled_date": "2024-01-15 10:30:00",
      "move_ids_without_package": [2070636, 2070637]
    }
  ]
}
```

---

## 3️⃣ External API (FastAPI - Berdasarkan openapi.json)

### **Peran:**
- **Penerima data produksi** untuk sistem eksternal
- Menyimpan data start, changeover, dan end production
- Menyediakan API untuk sistem lain yang membutuhkan data produksi

### **Endpoint yang Digunakan:**
Berdasarkan `openapi.json`, sistem ini dapat mengirim ke:
```
POST /api/production/start
POST /api/production/changeover
POST /api/production/end
```

### **Alur Kerja:**

#### **A. Start Production**
```
1. User submit form "Mulai Produksi"
2. Backend save ke database lokal
3. Backend create production instance
4. Backend update MO status ke 'on-going'
5. Backend kirim ke MQTT (optional)
6. Backend kirim ke External API:
   POST /api/production/start
   {
     "mo_number": "...",
     "sku_name": "...",
     "production_leader": "...",
     "authenticity_first": "...",
     "roll_number": 1,
     "quantity_target": 1000,
     "production_line": "Liquid Production 01",
     "timestamp": "2024-01-15T10:30:00Z"
   }
```

#### **B. Changeover**
```
1. User submit form "Changeover"
2. Backend save changeover ke database
3. Backend create production instance (type: 'changeover')
4. Backend update status:
   - Previous MO → 'finished'
   - New MO → 'on-going'
5. Backend kirim ke External API:
   POST /api/production/changeover
   {
     "previous_mo_number": "...",
     "new_mo_number": "...",
     "previous_sku_name": "...",
     "new_sku_name": "...",
     "authenticity_initial": "...",
     "roll_number": 2,
     "production_leader": "...",
     "timestamp": "2024-01-15T14:30:00Z"
   }
```

#### **C. End Production**
```
1. User submit form "Akhiri Produksi"
2. Backend save ke database
3. Backend create production instance (type: 'end')
4. Backend update MO status ke 'finished'
5. Backend kirim ke External API:
   POST /api/production/end
   {
     "mo_number": "...",
     "sku_name": "...",
     "production_leader": "...",
     "authenticity_last": "...",
     "roll_number": 1,
     "timestamp": "2024-01-15T17:30:00Z"
   }
```

### **Konfigurasi:**
```javascript
// config.js atau environment variable
EXTERNAL_API_URL=https://your-api-url.com
```

---

## 🔄 Flow Lengkap Sistem

### **1. Initialization (Saat Server Start)**
```
Server Start
    ↓
Initialize Database
    ↓
Initialize MOSyncService
    ↓
Run Initial MO Sync
    ├── Query Warehouse API (3 hari)
    ├── Query Odoo API
    └── Save ke mo_cache
    ↓
Start Cron Job (setiap 10 menit)
    └── Auto sync MO
```

### **2. User Workflow - Start Production**
```
User buka form "Mulai Produksi"
    ↓
Frontend load MO list dari mo_cache
    ↓
User pilih MO → Auto-fill SKU & Quantity
    ↓
User input Leader & Authenticity First
    ↓
Submit → POST /api/production/start
    ↓
Backend:
    ├── Save ke production_start table
    ├── Create production_instance
    ├── Update mo_cache status → 'on-going'
    ├── Send ke MQTT
    └── Send ke External API
    ↓
Response ke Frontend (success/error)
```

### **3. User Workflow - Changeover**
```
User buka form "Changeover"
    ↓
Frontend load ongoing MOs
    ↓
User pilih previous MO (auto-detect ongoing)
    ↓
User pilih new MO → Auto-fill SKU & Quantity
    ↓
User input Authenticity Initial
    ↓
Submit → POST /api/production/changeover
    ↓
Backend:
    ├── Save ke production_changeover table
    ├── Create production_instance (changeover)
    ├── Create production_start (new MO)
    ├── Update status: previous → 'finished', new → 'on-going'
    ├── Send ke MQTT
    └── Send ke External API
    ↓
Response ke Frontend
```

### **4. User Workflow - End Production**
```
User buka form "Akhiri Produksi"
    ↓
Frontend load ongoing MOs
    ↓
User pilih MO yang sedang berjalan
    ↓
User input Authenticity Last
    ↓
Submit → POST /api/production/end
    ↓
Backend:
    ├── Save ke production_end table
    ├── Create production_instance (end)
    ├── Update mo_cache status → 'finished'
    ├── Send ke MQTT
    └── Send ke External API
    ↓
Response ke Frontend
```

---

## 📊 Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    SCHEDULED SYNC (10 min)                  │
└─────────────────────────────────────────────────────────────┘
                            │
        ┌───────────────────┴───────────────────┐
        ▼                                       ▼
┌──────────────┐                        ┌──────────────┐
│ Warehouse    │                        │   Odoo API   │
│    API       │                        │              │
└──────┬───────┘                        └──────┬───────┘
       │                                        │
       └──────────────┬─────────────────────────┘
                      ▼
              ┌──────────────┐
              │  mo_cache    │
              │  (SQLite)    │
              └──────┬───────┘
                     │
                     ▼
        ┌────────────────────────┐
        │   Frontend Display     │
        │   (MO List 3 Days)     │
        └────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│              USER ACTION (Start/Changeover/End)             │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
              ┌─────────────────────────┐
              │   Backend Processing    │
              └─────────────┬───────────┘
                            │
        ┌───────────────────┼───────────────────┐
        ▼                   ▼                   ▼
┌──────────────┐   ┌──────────────┐   ┌──────────────┐
│  Database    │   │     MQTT     │   │   External   │
│  (SQLite)    │   │   Broker     │   │     API      │
└──────────────┘   └──────────────┘   └──────────────┘
        │
        ▼
┌────────────────────────┐
│ production_instances   │
│ (Tracking Table)       │
└────────────────────────┘
```

---

## 🔧 Error Handling

### **Warehouse API Error:**
- Jika Warehouse API gagal, sistem tetap berjalan
- Log error dan continue dengan Odoo API
- MO cache tetap bisa digunakan dari sync sebelumnya

### **Odoo API Error:**
- Jika Odoo API gagal, sistem tetap berjalan
- Log error dan continue dengan Warehouse API
- MO cache tetap bisa digunakan

### **External API Error:**
- Jika External API gagal, data tetap tersimpan di database lokal
- Log error untuk retry manual
- Response ke frontend tetap success (data sudah tersimpan)
- Frontend menampilkan status: `api_sent: false`

---

## 📝 Catatan Penting

1. **MO Cache adalah Single Source of Truth** untuk data MO di frontend
2. **Scheduled Sync** memastikan data MO selalu up-to-date
3. **External API** adalah optional - sistem tetap berjalan meski API down
4. **Production Instances** adalah audit trail lengkap semua aktivitas
5. **Auto-delete** MO > 5 hari menjaga database tetap efisien

---

## 🚀 Konfigurasi API

### **Environment Variables:**
```bash
# Warehouse API
WAREHOUSE_API_URL=https://warehouse.example.com
WAREHOUSE_USERNAME=your_username
WAREHOUSE_PASSWORD=your_password

# Odoo API
ODOO_API_URL=https://foomx.odoo.com
ODOO_SESSION_ID=your_session_id

# External API
EXTERNAL_API_URL=https://external-api.example.com
```

### **Config File (config.js):**
```javascript
{
  warehouse: {
    baseURL: process.env.WAREHOUSE_API_URL,
    username: process.env.WAREHOUSE_USERNAME,
    password: process.env.WAREHOUSE_PASSWORD
  },
  odoo: {
    baseURL: process.env.ODOO_API_URL,
    sessionId: process.env.ODOO_SESSION_ID
  },
  externalAPI: {
    baseURL: process.env.EXTERNAL_API_URL
  }
}
```

---

## ✅ Kesimpulan

Sistem ini menggunakan **3 API dengan peran berbeda**:
- **Warehouse API & Odoo API**: Sumber data (Input)
- **External API**: Penerima data (Output)
- **MQTT**: Real-time messaging (Optional)

Semua API bekerja secara **asynchronous** dan **fault-tolerant**, memastikan sistem tetap berjalan meskipun salah satu API mengalami masalah.

