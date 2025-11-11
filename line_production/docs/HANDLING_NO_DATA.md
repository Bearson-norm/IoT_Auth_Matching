# Handling: Data Tidak Ditemukan di Warehouse API

## ⚠️ Situasi: Error 404 "Not Found"

Ketika warehouse API mengembalikan 404, ini berarti **data tidak ditemukan** di warehouse system. Ini adalah situasi normal, bukan bug.

---

## 🔍 Diagnosa

### **Test Warehouse API Langsung**

```powershell
curl "https://warehouse.foomid.id/authenticity/vendor?marketing_id=FBAS77558981&limit=1&page=1&source=WMS"
```

**Response:**
```json
{"detail":"Not Found"}
```

**Artinya:** Data dengan marketing_id `FBAS77558981` **tidak ada** di warehouse system.

---

## ✅ Solusi

### **1. Gunakan Data yang Valid**

Pastikan menggunakan marketing_id atau serial yang **benar-benar ada** di warehouse system.

**Cara mendapatkan data valid:**
1. Login ke warehouse system
2. Cari data vendor yang ada
3. Gunakan marketing_id atau serial dari data tersebut

### **2. Test dengan Delivery Date**

Coba cari data berdasarkan delivery date untuk melihat data yang tersedia:

```powershell
# Test dengan tanggal hari ini
curl "http://localhost:3000/api/warehouse/mo-list?date=2024-11-10"

# Atau test dengan tanggal lain
curl "http://localhost:3000/api/warehouse/mo-list?date=2024-11-01"
```

### **3. Run Connection Test**

Gunakan script test untuk mencari data yang valid:

```bash
npm run test-warehouse-connection
```

Script ini akan:
- Test koneksi ke warehouse API
- Mencoba berbagai tanggal untuk mencari data
- Menampilkan sample data jika ditemukan

---

## 🔧 Cara Kerja Sistem

### **Ketika Data Tidak Ditemukan:**

1. **Backend:**
   - Warehouse API return 404
   - Service menangani 404 dengan baik
   - Return error response yang informatif

2. **Frontend:**
   - Menampilkan pesan: "Tidak ada MO ditemukan"
   - User bisa coba dengan keyword lain
   - Atau gunakan tombol "Refresh MO List"

### **Ketika Data Ditemukan:**

1. **Backend:**
   - Warehouse API return 200 dengan data
   - Service extract MO dan SKU
   - Return data ke frontend

2. **Frontend:**
   - Tampilkan suggestions dropdown
   - User pilih MO
   - SKU auto-fill

---

## 📝 Contoh Data Valid

Untuk testing, pastikan menggunakan data yang **benar-benar ada** di warehouse. Contoh:

**Jika warehouse punya data:**
- Marketing ID: `ABC123456`
- Serial: `1234567890`
- Delivery Date: `2024-11-10`

**Maka test dengan:**
```powershell
# Test search
curl "http://localhost:3000/api/warehouse/search-mo?q=ABC123456"

# Test get MO
curl "http://localhost:3000/api/warehouse/mo/ABC123456"
```

---

## 💡 Tips

1. **Check warehouse system** untuk melihat data yang tersedia
2. **Gunakan delivery date** untuk mencari data yang ada
3. **Test dengan berbagai keyword** (marketing_id, serial, dll)
4. **Run connection test** untuk mencari data valid otomatis

---

## 🐛 Jika Selalu 404

Jika semua request selalu return 404:

1. **Check warehouse API URL** - pastikan benar
2. **Check credentials** - username/password benar
3. **Check data di warehouse** - pastikan ada data
4. **Check format request** - sesuai dengan dokumentasi warehouse API
5. **Contact warehouse team** - untuk konfirmasi data yang tersedia

---

**Dibuat:** Panduan handling ketika data tidak ditemukan

