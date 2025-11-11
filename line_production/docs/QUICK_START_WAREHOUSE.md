# Quick Start - Setup Warehouse API Integration

## ⚠️ Penting: Endpoint Lokal vs Warehouse API Eksternal

**Endpoint yang dibuat ada di SERVER LOKAL**, bukan di warehouse API eksternal!

- ❌ **SALAH**: `https://warehouse.foomid.id/api/warehouse/mo-list` (tidak ada)
- ✅ **BENAR**: `http://localhost:3000/api/warehouse/mo-list` (server lokal)

---

## 🚀 Setup Cepat

### **1. Set Warehouse API URL**

**PowerShell:**
```powershell
$env:WAREHOUSE_API_URL="https://warehouse.foomid.id"
$env:WAREHOUSE_USERNAME="foom"
$env:WAREHOUSE_PASSWORD="foom"
```

**Atau edit `config.js`:**
```javascript
warehouse: {
    baseURL: 'https://warehouse.foomid.id',  // ← GANTI DI SINI
    username: 'foom',
    password: 'foom',
    timeout: 30000
}
```

### **2. Start Server Lokal**

```bash
cd line_production
npm start
```

Server akan berjalan di `http://localhost:3000`

### **3. Test Endpoint Lokal**

**PowerShell:**
```powershell
# Test search MO (di server lokal)
curl "http://localhost:3000/api/warehouse/search-mo?q=FBAS77558981"

# Test get MO details (di server lokal)
curl "http://localhost:3000/api/warehouse/mo/FBAS77558981"

# Test get MO list (di server lokal)
curl "http://localhost:3000/api/warehouse/mo-list?date=2023-10-20"
```

**Browser:**
```
http://localhost:3000/api/warehouse/search-mo?q=FBAS77558981
```

---

## 🔄 Flow Request

```
1. Frontend (Browser)
   ↓
2. GET http://localhost:3000/api/warehouse/search-mo?q=FBAS77558981
   (Server Lokal - Endpoint yang dibuat)
   ↓
3. warehouseMOService.js
   ↓
4. warehouseService.js
   ↓
5. GET https://warehouse.foomid.id/authenticity/vendor?marketing_id=FBAS77558981
   (Warehouse API Eksternal - Endpoint asli)
   ↓
6. Response dari Warehouse API
   ↓
7. Diolah dan dikembalikan ke Frontend
```

---

## 📋 Endpoint yang Tersedia

### **Server Lokal (localhost:3000)**

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/warehouse/mo-list` | GET | Get list MO |
| `/api/warehouse/mo/:moNumber` | GET | Get detail MO |
| `/api/warehouse/search-mo` | GET | Search MO |
| `/api/warehouse/transfer-numbers` | GET | Get transfer numbers |
| `/api/warehouse/sku/:moNumber` | GET | Get SKU by MO |

### **Warehouse API Eksternal (warehouse.foomid.id)**

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/authenticity/vendor` | GET | Get vendor data |
| `/authenticity/repacking` | GET | Get repacking data |
| `/get-token` | POST | Get auth token |

---

## ✅ Verifikasi

### **1. Test Warehouse API Langsung**

```powershell
# Test warehouse API eksternal langsung
curl "https://warehouse.foomid.id/authenticity/vendor?marketing_id=FBAS77558981&limit=1&page=1&source=WMS"
```

### **2. Test Endpoint Lokal**

```powershell
# Test endpoint lokal (harus server berjalan dulu)
curl "http://localhost:3000/api/warehouse/search-mo?q=FBAS77558981"
```

---

## 🐛 Troubleshooting

### Error: "Not Found" saat test ke warehouse.foomid.id

**Ini NORMAL!** Endpoint `/api/warehouse/*` tidak ada di warehouse API eksternal. Endpoint tersebut ada di server lokal.

**Solusi:** Test di `http://localhost:3000/api/warehouse/*` (setelah server berjalan)

### Error: "Warehouse API URL not configured"

**Solusi:**
1. Set environment variable: `$env:WAREHOUSE_API_URL="https://warehouse.foomid.id"`
2. Atau edit `config.js`
3. Restart server

### Error: Connection timeout

**Solusi:**
1. Check apakah warehouse API eksternal bisa diakses
2. Test langsung: `curl "https://warehouse.foomid.id/authenticity/vendor?marketing_id=FBAS77558981"`
3. Check firewall/network

---

## 💡 Tips

1. **Server lokal harus berjalan** untuk endpoint `/api/warehouse/*` bisa diakses
2. **Warehouse API URL** harus di-set di config atau environment variable
3. **Test di browser** lebih mudah: buka `http://localhost:3000/api/warehouse/search-mo?q=FBAS77558981`

---

**Dibuat:** Quick start guide untuk warehouse API integration

