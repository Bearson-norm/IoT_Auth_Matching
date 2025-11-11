# Cara Test Warehouse Endpoints

## ⚠️ Penting: Endpoint Lokal vs Warehouse API Eksternal

### **Endpoint yang Dibuat (Server Lokal)**
Endpoint berikut ada di **server lokal** (`localhost:3000`), bukan di warehouse API eksternal:

- `http://localhost:3000/api/warehouse/mo-list`
- `http://localhost:3000/api/warehouse/mo/:moNumber`
- `http://localhost:3000/api/warehouse/search-mo`
- `http://localhost:3000/api/warehouse/transfer-numbers`
- `http://localhost:3000/api/warehouse/sku/:moNumber`

### **Warehouse API Eksternal**
Warehouse API eksternal (`https://warehouse.foomid.id`) hanya punya endpoint:
- `/authenticity/vendor` (dengan query params)
- `/authenticity/repacking`
- `/get-token`

---

## 🔧 Setup Warehouse API URL

### **1. Set Environment Variable**

```powershell
# PowerShell
$env:WAREHOUSE_API_URL="https://warehouse.foomid.id"
$env:WAREHOUSE_USERNAME="foom"
$env:WAREHOUSE_PASSWORD="foom"
```

```bash
# Linux/Mac
export WAREHOUSE_API_URL="https://warehouse.foomid.id"
export WAREHOUSE_USERNAME="foom"
export WAREHOUSE_PASSWORD="foom"
```

### **2. Atau Edit config.js**

Edit `line_production/config.js`:

```javascript
warehouse: {
    baseURL: 'https://warehouse.foomid.id',  // ← GANTI DI SINI
    username: 'foom',
    password: 'foom',
    timeout: 30000
}
```

---

## 🧪 Test Endpoint Lokal

### **1. Pastikan Server Berjalan**

```bash
cd line_production
npm start
```

Server akan berjalan di `http://localhost:3000`

### **2. Test Endpoint di Server Lokal**

**PowerShell:**
```powershell
# Test search MO
curl "http://localhost:3000/api/warehouse/search-mo?q=FBAS77558981"

# Test get MO details
curl "http://localhost:3000/api/warehouse/mo/FBAS77558981"

# Test get MO list
curl "http://localhost:3000/api/warehouse/mo-list?date=2023-10-20"
```

**Browser atau Postman:**
```
GET http://localhost:3000/api/warehouse/search-mo?q=FBAS77558981
GET http://localhost:3000/api/warehouse/mo/FBAS77558981
GET http://localhost:3000/api/warehouse/mo-list?date=2023-10-20
```

---

## 🔍 Flow Request

```
Frontend (Browser)
    ↓
GET http://localhost:3000/api/warehouse/search-mo?q=FBAS77558981
    ↓
Server.js (Endpoint Handler)
    ↓
warehouseMOService.js
    ↓
warehouseService.js
    ↓
GET https://warehouse.foomid.id/authenticity/vendor?marketing_id=FBAS77558981
    ↓
Warehouse API Eksternal
    ↓
Response
    ↓
Back to Frontend
```

---

## ✅ Verifikasi Setup

### **1. Test Warehouse API Connection**

```bash
npm run test-warehouse
```

### **2. Test Endpoint Lokal**

```bash
# Test search
curl "http://localhost:3000/api/warehouse/search-mo?q=FBAS77558981"

# Expected response:
# {
#   "success": true,
#   "data": [...],
#   "total": 1
# }
```

---

## 🐛 Troubleshooting

### Problem: "Not Found" saat test endpoint lokal

**Solusi:**
1. Pastikan server berjalan: `npm start`
2. Pastikan URL benar: `http://localhost:3000/api/warehouse/...`
3. Check console server untuk error

### Problem: "Connection failed" atau "Warehouse API URL not configured"

**Solusi:**
1. Set environment variable `WAREHOUSE_API_URL`
2. Atau edit `config.js`
3. Restart server

### Problem: Warehouse API return error

**Solusi:**
1. Test warehouse API langsung:
   ```bash
   curl "https://warehouse.foomid.id/authenticity/vendor?marketing_id=FBAS77558981"
   ```
2. Check apakah warehouse API sedang berjalan
3. Check credentials (username/password)

---

## 📝 Catatan

- **Endpoint lokal** (`/api/warehouse/*`) adalah **wrapper/proxy** yang memanggil warehouse API eksternal
- **Warehouse API eksternal** hanya punya endpoint `/authenticity/vendor`, `/authenticity/repacking`, dan `/get-token`
- Endpoint lokal mengubah format response agar sesuai dengan kebutuhan frontend

---

**Dibuat:** Panduan test warehouse endpoints

