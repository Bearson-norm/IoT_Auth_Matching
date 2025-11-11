# Cara Test Endpoint di PowerShell

## ⚠️ Catatan Penting

Di PowerShell, **tidak bisa langsung ketik URL** seperti di browser. Harus pakai command `curl` atau `Invoke-WebRequest`.

---

## 🚀 Cara Test Endpoint

### **1. Test Warehouse API Eksternal (Langsung)**

**PowerShell:**
```powershell
# Test warehouse API eksternal
curl "https://warehouse.foomid.id/authenticity/vendor?marketing_id=FBAS77558981&limit=1&page=1&source=WMS"

# Atau dengan Invoke-WebRequest
Invoke-WebRequest -Uri "https://warehouse.foomid.id/authenticity/vendor?marketing_id=FBAS77558981&limit=1&page=1&source=WMS"
```

### **2. Test Endpoint Lokal (Setelah Server Berjalan)**

**Pastikan server berjalan dulu:**
```powershell
cd line_production
npm start
```

**Lalu test endpoint lokal:**
```powershell
# Test search MO
curl "http://localhost:3000/api/warehouse/search-mo?q=FBAS77558981"

# Test get MO details
curl "http://localhost:3000/api/warehouse/mo/FBAS77558981"

# Test get MO list
curl "http://localhost:3000/api/warehouse/mo-list?date=2023-10-20"
```

---

## 📋 Contoh Lengkap

### **Step 1: Set Warehouse API URL**

```powershell
$env:WAREHOUSE_API_URL="https://warehouse.foomid.id"
$env:WAREHOUSE_USERNAME="foom"
$env:WAREHOUSE_PASSWORD="foom"
```

### **Step 2: Start Server**

```powershell
cd line_production
npm start
```

Tunggu sampai muncul:
```
Server running on port 3000
Server: http://localhost:3000
```

### **Step 3: Test Endpoint (Terminal Baru)**

Buka terminal PowerShell baru (biarkan server tetap berjalan), lalu:

```powershell
# Test search MO
curl "http://localhost:3000/api/warehouse/search-mo?q=FBAS77558981"

# Test get MO
curl "http://localhost:3000/api/warehouse/mo/FBAS77558981"

# Test MO list
curl "http://localhost:3000/api/warehouse/mo-list?date=2023-10-20"
```

---

## 🔍 Lihat Response Lengkap

Untuk melihat response lengkap dengan format yang lebih baik:

```powershell
# Dengan Invoke-WebRequest (lebih detail)
$response = Invoke-WebRequest -Uri "http://localhost:3000/api/warehouse/search-mo?q=FBAS77558981"
$response.Content | ConvertFrom-Json | ConvertTo-Json -Depth 10
```

Atau simpan ke file:

```powershell
curl "http://localhost:3000/api/warehouse/search-mo?q=FBAS77558981" | Out-File response.json
Get-Content response.json
```

---

## 🌐 Test di Browser (Lebih Mudah)

Buka browser dan ketik langsung:

```
http://localhost:3000/api/warehouse/search-mo?q=FBAS77558981
http://localhost:3000/api/warehouse/mo/FBAS77558981
http://localhost:3000/api/warehouse/mo-list?date=2023-10-20
```

---

## 🐛 Troubleshooting

### Error: "curl is not recognized"

**Solusi:** Gunakan `Invoke-WebRequest` atau install curl:
```powershell
# PowerShell 7+ sudah include curl
# Atau gunakan Invoke-WebRequest
Invoke-WebRequest -Uri "http://localhost:3000/api/warehouse/search-mo?q=FBAS77558981"
```

### Error: "Cannot connect to localhost:3000"

**Solusi:**
1. Pastikan server berjalan: `npm start`
2. Check apakah port 3000 sudah digunakan: `npm run check-port`
3. Gunakan port lain: `$env:PORT=3001; npm start`

### Error: "Warehouse API URL not configured"

**Solusi:**
```powershell
$env:WAREHOUSE_API_URL="https://warehouse.foomid.id"
# Restart server
```

---

## 💡 Tips

1. **Gunakan browser** untuk test endpoint (lebih mudah)
2. **Gunakan Postman** untuk test yang lebih advanced
3. **Check console server** untuk melihat log request
4. **Test warehouse API langsung** dulu untuk memastikan bisa akses

---

**Dibuat:** Panduan test endpoint di PowerShell

