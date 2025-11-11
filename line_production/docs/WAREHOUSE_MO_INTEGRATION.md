# Integrasi Warehouse API untuk Auto-fill MO dan SKU

## 📋 Ringkasan

Sistem ini mengintegrasikan Warehouse API untuk mendapatkan data MO (Manufacturing Order) dan SKU secara otomatis, sehingga user tidak perlu input manual di UI production line.

---

## 🎯 Fitur yang Ditambahkan

### **1. Auto-fill MO dan SKU**
- ✅ Search MO dengan autocomplete
- ✅ Auto-fill SKU ketika MO dipilih
- ✅ Auto-fill Authenticity Start (jika tersedia)
- ✅ Load MO list untuk hari ini

### **2. Backend Endpoints**

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/warehouse/mo-list` | GET | Get list MO berdasarkan delivery date |
| `/api/warehouse/mo/:moNumber` | GET | Get detail MO by MO number |
| `/api/warehouse/search-mo` | GET | Search MO by keyword |
| `/api/warehouse/transfer-numbers` | GET | Get transfer numbers |
| `/api/warehouse/sku/:moNumber` | GET | Get SKU by MO number |

### **3. Frontend Features**

- **Search MO**: Ketik di input MO untuk search real-time
- **Dropdown Suggestions**: Tampilkan list MO yang sesuai
- **Auto-fill**: SKU dan Authenticity otomatis terisi
- **Refresh Button**: Load ulang MO list untuk hari ini

---

## 🚀 Cara Menggunakan

### **1. Start Production**

1. Klik tombol **"Mulai Produksi"**
2. Di field **"Nomor MO"**:
   - Mulai ketik untuk search MO
   - Atau klik **"🔄 Refresh MO List"** untuk load semua MO hari ini
   - Pilih MO dari dropdown suggestions
3. **SKU** akan otomatis terisi
4. **Authenticity First** akan otomatis terisi (jika tersedia)
5. Isi field lainnya dan submit

### **2. End Production**

1. Klik tombol **"Akhiri Produksi"**
2. Di field **"Nomor MO"**:
   - Search atau pilih MO
3. **SKU** akan otomatis terisi
4. Isi field lainnya dan submit

---

## 📁 File yang Dibuat/Dimodifikasi

### **Backend**

1. **`warehouseMOService.js`** (NEW)
   - Service untuk get MO list dari warehouse API
   - Search MO by keyword
   - Get MO details
   - Get transfer numbers

2. **`server.js`** (MODIFIED)
   - Added 5 new endpoints untuk warehouse MO API
   - Import `WarehouseMOService`

### **Frontend**

1. **`index.html`** (MODIFIED)
   - Update form Start Production dengan search MO
   - Update form End Production dengan search MO
   - Tambah suggestions dropdown

2. **`app.js`** (MODIFIED)
   - Tambah fungsi `searchMO()` - search dengan debounce
   - Tambah fungsi `selectMO()` - auto-fill SKU
   - Tambah fungsi `loadMOList()` - load MO list
   - Tambah fungsi `renderMOSuggestions()` - render dropdown

3. **`style.css`** (MODIFIED)
   - Tambah CSS untuk suggestions dropdown

---

## 🔧 Konfigurasi

### **1. Setup Warehouse API**

Pastikan warehouse API sudah dikonfigurasi:

```bash
# Set environment variables
export WAREHOUSE_API_URL="http://warehouse-api.example.com"
export WAREHOUSE_USERNAME="foom"
export WAREHOUSE_PASSWORD="foom"
```

Atau edit `config.js`:

```javascript
warehouse: {
    baseURL: 'http://warehouse-api.example.com',
    username: 'foom',
    password: 'foom',
    timeout: 30000
}
```

### **2. Test Connection**

```bash
npm run test-warehouse
```

---

## 📊 Flow Diagram

```
User Input MO
    ↓
Search MO (debounce 300ms)
    ↓
Call /api/warehouse/search-mo
    ↓
Show Suggestions Dropdown
    ↓
User Select MO
    ↓
Call /api/warehouse/mo/:moNumber
    ↓
Auto-fill SKU & Authenticity
    ↓
User Submit Form
```

---

## 🔍 API Response Format

### **Search MO Response**

```json
{
  "success": true,
  "data": [
    {
      "mo_number": "FBAS77558981",
      "sku_name": "SKU-ABC",
      "vendor_name": "Vendor ABC",
      "delivery_date": "2023-05-20",
      "source": "marketing_code"
    }
  ],
  "total": 1
}
```

### **Get MO Details Response**

```json
{
  "success": true,
  "data": {
    "mo_number": "FBAS77558981",
    "marketing_code": "FBAS77558981",
    "sku_name": "SKU-ABC",
    "vendor_name": "Vendor ABC",
    "delivery_date": "2023-05-20",
    "authenticity_start": 1000001,
    "authenticity_end": 1001000,
    "roll": "000"
  }
}
```

---

## ⚠️ Troubleshooting

### Problem: MO tidak ditemukan

**Solusi:**
1. Pastikan warehouse API sudah dikonfigurasi
2. Test connection: `npm run test-warehouse`
3. Check apakah data MO ada di warehouse untuk tanggal hari ini
4. Coba search dengan keyword yang berbeda

### Problem: SKU tidak terisi otomatis

**Solusi:**
1. Check console browser untuk error
2. Pastikan MO number yang dipilih valid
3. Check response dari `/api/warehouse/mo/:moNumber`
4. Pastikan field `sku_name` ada di response

### Problem: Suggestions dropdown tidak muncul

**Solusi:**
1. Check CSS untuk `.suggestions-dropdown`
2. Check z-index (harus 1000)
3. Pastikan JavaScript tidak error di console
4. Check apakah API response berhasil

---

## 💡 Tips

1. **Search dengan keyword lengkap** untuk hasil lebih akurat
2. **Gunakan Refresh MO List** untuk load semua MO hari ini
3. **SKU field readonly** - tidak bisa di-edit manual (auto-fill only)
4. **Authenticity Start** akan terisi jika tersedia di data MO

---

## 📚 Referensi

- [Warehouse API Usage](./WAREHOUSE_API_USAGE.md)
- [Warehouse Service](./warehouseService.js)
- [MO Service](./warehouseMOService.js)

---

**Dibuat:** Sistem auto-fill MO dan SKU dari Warehouse API

