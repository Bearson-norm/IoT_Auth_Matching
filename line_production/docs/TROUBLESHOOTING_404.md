# Troubleshooting Error 404 dari Warehouse API

## ⚠️ Masalah: Error 404 "Not Found"

Error 404 dari warehouse API biasanya berarti:
1. **Data tidak ditemukan** di warehouse system
2. **MO/Marketing ID tidak ada** di database warehouse
3. **Format request tidak sesuai** dengan yang diharapkan warehouse API

---

## 🔍 Diagnosa Masalah

### **1. Test Warehouse API Langsung**

Test warehouse API eksternal langsung untuk memastikan bisa akses:

```powershell
# Test warehouse API langsung
curl "https://warehouse.foomid.id/authenticity/vendor?marketing_id=FBAS77558981&limit=1&page=1&source=WMS"
```

**Jika return 404:**
- Data dengan marketing_id tersebut **tidak ada** di warehouse
- Coba dengan marketing_id yang berbeda
- Atau cek apakah data sudah di-input ke warehouse system

**Jika return 200:**
- Warehouse API bisa diakses
- Masalah mungkin di format response atau mapping data

### **2. Check Log Server**

Lihat log di console server untuk detail error:

```
[WarehouseService] Requesting vendor by marketing_id: FBAS77558981
[WarehouseService] Error getting vendor by marketing ID: { status: 404, error: 'Not Found' }
```

### **3. Test dengan Data yang Valid**

Coba dengan marketing_id atau serial yang **pasti ada** di warehouse system.

---

## 🔧 Solusi

### **Solusi 1: Gunakan Data yang Valid**

Pastikan MO/Marketing ID yang digunakan **benar-benar ada** di warehouse system.

**Cara cek:**
1. Login ke warehouse system
2. Cari data vendor dengan marketing_id tersebut
3. Pastikan data ada dan aktif

### **Solusi 2: Test dengan Delivery Date**

Coba get MO list berdasarkan delivery date untuk melihat data yang tersedia:

```powershell
# Test get MO list by date
curl "http://localhost:3000/api/warehouse/mo-list?date=2023-10-20"
```

Ini akan menampilkan semua MO yang ada untuk tanggal tersebut.

### **Solusi 3: Check Format Request**

Pastikan format request sesuai dengan yang diharapkan warehouse API:

**Request yang benar:**
```
GET /authenticity/vendor?marketing_id=FBAS77558981&limit=1&page=1&source=WMS
```

**Check:**
- Parameter `marketing_id` harus ada
- Parameter `source` harus ada (default: WMS)
- Format URL harus benar

### **Solusi 4: Update Error Handling**

Error handling sudah diperbaiki untuk:
- ✅ Return error response instead of throwing
- ✅ Log detail error untuk debugging
- ✅ Tampilkan pesan error yang lebih informatif di frontend

---

## 📊 Response Format

### **Response 404 dari Warehouse API**

```json
{
  "detail": "Not Found"
}
```

### **Response dari Endpoint Lokal (setelah perbaikan)**

```json
{
  "success": false,
  "error": "MO not found",
  "message": "No vendor data found for MO number: FBAS77558981. Please check if the MO number exists in warehouse system.",
  "data": []
}
```

---

## 💡 Tips

1. **Test dengan data yang valid** terlebih dahulu
2. **Check log server** untuk detail error
3. **Gunakan delivery date** untuk melihat data yang tersedia
4. **Pastikan warehouse API bisa diakses** dari server lokal
5. **Check credentials** (username/password) jika diperlukan

---

## 🔄 Workflow Debugging

```
1. Test warehouse API langsung
   ↓
2. Check apakah data ada di warehouse
   ↓
3. Test endpoint lokal dengan data yang valid
   ↓
4. Check log server untuk detail error
   ↓
5. Perbaiki sesuai error yang ditemukan
```

---

## 📝 Catatan

- Error 404 **bukan bug**, tapi indikasi bahwa **data tidak ditemukan**
- Pastikan data sudah di-input ke warehouse system
- Check apakah format MO/Marketing ID sesuai dengan yang ada di warehouse
- Warehouse API mungkin punya validasi khusus untuk format data

---

**Dibuat:** Troubleshooting guide untuk error 404 dari warehouse API

