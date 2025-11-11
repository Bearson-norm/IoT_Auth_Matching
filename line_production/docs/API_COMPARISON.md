# Perbandingan API: Warehouse API vs Odoo API

## 📋 Ringkasan

Project ini menggunakan **2 API yang berbeda** untuk tujuan yang berbeda:

1. **Warehouse API (Authenticity API)** - Sistem Warehouse/WMS eksternal
2. **Odoo API** - Sistem ERP Odoo

---

## 🔍 Perbandingan Detail

### 1. **Warehouse API (Authenticity API)**

#### Tujuan
- Query data **authenticity codes** dan **vendor data** dari sistem warehouse
- Validasi kode marketing sebelum proses produksi
- Tracking vendor berdasarkan marketing code, serial number, atau delivery date

#### Endpoint
```
GET {{warehouse}}/authenticity/vendor
GET {{warehouse}}/authenticity/repacking
POST {{warehouse}}/get-token
```

#### Authentication
- **Method**: Username/Password → Token (Bearer Token)
- **Config**: `WAREHOUSE_USERNAME`, `WAREHOUSE_PASSWORD`
- **Service**: `warehouseService.js`

#### Data yang Dikembalikan
- Authenticity codes
- Marketing codes (FBAS77558981)
- Serial numbers
- Vendor names
- Delivery dates
- Roll information
- Repacking data

#### Contoh Response
```json
{
  "success": true,
  "data": [
    {
      "roll": "000",
      "authenticity": 1000001,
      "marketing_id": "FBAS77558981",
      "delivery_date": "2023-05-20",
      "vendor_name": "Vendor ABC",
      "serial": "1300300624"
    }
  ]
}
```

#### Kapan Digunakan
- ✅ Validasi authenticity code sebelum produksi
- ✅ Cek data vendor berdasarkan marketing code
- ✅ Tracking produk berdasarkan serial number
- ✅ Query repacking data

---

### 2. **Odoo API**

#### Tujuan
- Query data **produksi**, **stock movement**, dan **picking** dari sistem ERP Odoo
- Tracking Manufacturing Orders (MO)
- Monitoring stock picking dan stock moves
- Integrasi dengan sistem produksi Odoo

#### Endpoint
```
POST https://foomx.odoo.com/web/dataset/call_kw
```

#### Authentication
- **Method**: Session ID (Cookie-based)
- **Config**: `ODOO_SESSION_ID`
- **Service**: `odooService.js`

#### Data yang Dikembalikan
- Stock Picking (PROD/SFP/18144, FGCKP/PICK/14517)
- Stock Move (product movements)
- Manufacturing Orders (MO)
- Production data
- Location information
- Partner information

#### Contoh Response
```json
{
  "result": [
    {
      "id": 660465,
      "name": "PROD/SFP/18144",
      "origin": "PROD/MO/19131",
      "picking_type_id": [347, "PRODUCTION: Store Finished Product"],
      "location_id": [593, "PROD/QC"],
      "location_dest_id": [579, "FGCKP/Stock"],
      "state": "done",
      "move_ids_without_package": [2070636]
    }
  ]
}
```

#### Kapan Digunakan
- ✅ Query stock picking berdasarkan picking type
- ✅ Get stock moves dari picking
- ✅ Tracking Manufacturing Orders (MO)
- ✅ Monitor produksi dari Odoo
- ✅ Integrasi data produksi dengan sistem IoT

---

## 📊 Tabel Perbandingan

| Aspek | Warehouse API | Odoo API |
|-------|--------------|----------|
| **Sistem** | Warehouse/WMS Eksternal | Odoo ERP |
| **Base URL** | `{{warehouse}}` (custom) | `https://foomx.odoo.com` |
| **Protocol** | REST API | JSON-RPC 2.0 |
| **Auth Method** | Username/Password → Token | Session ID (Cookie) |
| **Service File** | `warehouseService.js` | `odooService.js` |
| **Test Script** | `test_warehouse_api.js` | `test_odoo_api.js` |
| **Config Key** | `warehouse` | `odoo` |
| **Data Focus** | Authenticity, Vendor | Production, Stock, MO |
| **Use Case** | Validasi authenticity | Tracking produksi |

---

## 🔧 Konfigurasi

### Warehouse API
```javascript
// config.js
warehouse: {
    baseURL: process.env.WAREHOUSE_API_URL || '',
    username: process.env.WAREHOUSE_USERNAME || 'foom',
    password: process.env.WAREHOUSE_PASSWORD || 'foom',
    timeout: 30000
}

// Environment Variables
$env:WAREHOUSE_API_URL="http://warehouse-api.example.com"
$env:WAREHOUSE_USERNAME="foom"
$env:WAREHOUSE_PASSWORD="foom"
```

### Odoo API
```javascript
// config.js
odoo: {
    baseURL: process.env.ODOO_API_URL || 'https://foomx.odoo.com',
    sessionId: process.env.ODOO_SESSION_ID || null,
    timeout: 30000
}

// Environment Variables
$env:ODOO_API_URL="https://foomx.odoo.com"
$env:ODOO_SESSION_ID="your_session_id_here"
```

---

## 💡 Kapan Menggunakan Masing-Masing API?

### Gunakan Warehouse API ketika:
- ✅ Perlu validasi authenticity code sebelum produksi
- ✅ Perlu cek data vendor berdasarkan marketing code
- ✅ Perlu tracking berdasarkan serial number
- ✅ Perlu query repacking data
- ✅ Data yang dibutuhkan terkait dengan warehouse/vendor

### Gunakan Odoo API ketika:
- ✅ Perlu query data produksi dari Odoo
- ✅ Perlu tracking Manufacturing Orders (MO)
- ✅ Perlu monitor stock picking dan stock moves
- ✅ Perlu integrasi dengan sistem produksi Odoo
- ✅ Data yang dibutuhkan terkait dengan produksi/stock

---

## 📝 Contoh Penggunaan Bersama

Kedua API bisa digunakan bersama dalam satu workflow:

```javascript
const WarehouseService = require('./warehouseService');
const OdooService = require('./odooService');

async function validateAndTrackProduction() {
    const warehouseService = new WarehouseService();
    const odooService = new OdooService();
    
    try {
        // 1. Validasi authenticity code dari Warehouse API
        const vendorData = await warehouseService.getVendorByMarketingId('FBAS77558981');
        console.log('Vendor validated:', vendorData);
        
        // 2. Query production data dari Odoo API
        const pickings = await odooService.getStockPickingByType(347, null, 10, 0);
        console.log('Production pickings:', pickings);
        
        // 3. Get stock moves untuk tracking
        const moveIds = pickings[0].move_ids_without_package;
        const moves = await odooService.searchStockMove(moveIds);
        console.log('Stock moves:', moves);
        
    } catch (error) {
        console.error('Error:', error);
    }
}
```

---

## 🎯 Kesimpulan

**Warehouse API** dan **Odoo API** adalah **2 sistem yang berbeda** dengan tujuan berbeda:

- **Warehouse API** = Fokus pada **authenticity & vendor data** (pre-production validation)
- **Odoo API** = Fokus pada **production & stock data** (production tracking)

Keduanya bisa digunakan bersama untuk workflow yang lengkap:
1. Validasi authenticity dari Warehouse API
2. Track produksi dari Odoo API
3. Integrasikan data untuk monitoring dan reporting

---

## 📚 Dokumentasi Terkait

- **Warehouse API**: Lihat `WAREHOUSE_API_USAGE.md` dan `ANALISIS_API_AUTHENTICITY.md`
- **Odoo API**: Lihat `ODOO_API_USAGE.md`
- **Postman Collection**: Lihat `API Authenticity.postman_collection.json` (untuk Warehouse API)


