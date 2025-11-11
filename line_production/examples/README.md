# Contoh Penggunaan API

Folder ini berisi contoh-contoh praktis penggunaan Warehouse API dan Odoo API.

## 📁 File-file Contoh

### 1. `example_warehouse_api.js`
Contoh penggunaan **Warehouse API** (Authenticity API):
- Test koneksi
- Get authentication token
- Query vendor by marketing ID
- Query vendor by serial number
- Query vendor by delivery date
- Validasi authenticity code
- Query repacking data

### 2. `example_odoo_api.js`
Contoh penggunaan **Odoo API**:
- Test koneksi
- Search stock picking
- Get stock picking by type
- Search stock move by IDs
- Get pickings with moves
- Filter pickings dengan domain
- Track production by MO number

### 3. `example_integrated.js`
Contoh penggunaan **bersama** Warehouse API + Odoo API:
- Validasi authenticity & track produksi
- Batch processing
- Validasi authenticity dengan range check
- Generate production report

## 🚀 Cara Menggunakan

### 1. Setup Environment Variables

**Windows PowerShell:**
```powershell
$env:WAREHOUSE_API_URL="http://warehouse-api.example.com"
$env:WAREHOUSE_USERNAME="foom"
$env:WAREHOUSE_PASSWORD="foom"
$env:ODOO_API_URL="https://foomx.odoo.com"
$env:ODOO_SESSION_ID="your_session_id_here"
```

**Linux/Mac:**
```bash
export WAREHOUSE_API_URL="http://warehouse-api.example.com"
export WAREHOUSE_USERNAME="foom"
export WAREHOUSE_PASSWORD="foom"
export ODOO_API_URL="https://foomx.odoo.com"
export ODOO_SESSION_ID="your_session_id_here"
```

### 2. Edit File Contoh

Buka file contoh yang ingin dijalankan, lalu **uncomment** contoh yang ingin di-test:

```javascript
// Di dalam function runAllExamples()
// Uncomment contoh yang ingin dijalankan:

await contoh1_TestKoneksi();
await contoh2_GetToken();
// ... dst
```

### 3. Jalankan Contoh

**Via npm script:**
```bash
# Warehouse API examples
npm run example-warehouse

# Odoo API examples
npm run example-odoo

# Integrated examples
npm run example-integrated
```

**Atau langsung:**
```bash
# Warehouse API
node examples/example_warehouse_api.js

# Odoo API
node examples/example_odoo_api.js

# Integrated
node examples/example_integrated.js
```

## 📝 Contoh Penggunaan di Code Sendiri

### Import Functions

```javascript
// Import contoh functions
const {
    contoh1_TestKoneksi,
    contoh3_GetVendorByMarketingId
} = require('./examples/example_warehouse_api');

// Gunakan di code Anda
await contoh3_GetVendorByMarketingId();
```

### Atau Import Services Langsung

```javascript
const WarehouseService = require('../warehouseService');
const OdooService = require('../odooService');

const warehouseService = new WarehouseService();
const odooService = new OdooService();

// Gunakan sesuai kebutuhan
const vendor = await warehouseService.getVendorByMarketingId('FBAS77558981');
const pickings = await odooService.getStockPickingByType(347);
```

## 🎯 Tips

1. **Mulai dari yang sederhana**: Test koneksi dulu sebelum query data
2. **Uncomment satu per satu**: Jangan uncomment semua sekaligus, test satu per satu
3. **Ganti dengan data real**: Ganti marketing ID, MO number, dll dengan data yang valid
4. **Check error handling**: Perhatikan bagaimana error ditangani di setiap contoh
5. **Modifikasi sesuai kebutuhan**: Contoh bisa dimodifikasi sesuai kebutuhan Anda

## 📚 Dokumentasi Lengkap

- **Tutorial Lengkap**: `../TUTORIAL_API.md`
- **Warehouse API**: `../WAREHOUSE_API_USAGE.md`
- **Odoo API**: `../ODOO_API_USAGE.md`
- **Perbandingan API**: `../API_COMPARISON.md`

## ⚠️ Catatan

- Pastikan environment variables sudah di-set sebelum menjalankan contoh
- Session ID Odoo mungkin expired, perlu di-update secara berkala
- Beberapa contoh menggunakan data dummy, ganti dengan data real untuk testing

