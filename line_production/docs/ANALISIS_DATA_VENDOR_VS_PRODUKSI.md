# Analisis: Data Vendor dari Warehouse API vs Data Produksi

## 📋 Ringkasan

Analisis mendalam tentang apakah data dari **API Authenticity (Warehouse API)** adalah data MO yang akan diproduksi, atau hanya data vendor yang tidak ada kaitannya dengan produksi.

---

## ✅ **KESIMPULAN: Data Vendor = Data MO yang Akan Diproduksi**

**Data vendor dari Warehouse API adalah data MO yang akan diproduksi**, bukan data yang tidak ada kaitannya dengan produksi. Berikut penjelasan lengkapnya:

---

## 🔍 Bukti dan Analisis

### **1. Marketing Code = MO Number**

Berdasarkan kode di `warehouseMOService.js`:

```javascript
// Option 1: MO dari marketing_code (jika format sesuai)
if (vendor.marketing_code) {
    moNumber = vendor.marketing_code;
}
```

**Kesimpulan:** `marketing_code` dari vendor data digunakan sebagai **MO Number** di sistem produksi.

### **2. Data Vendor Digunakan untuk Validasi Sebelum Produksi**

Berdasarkan stored procedure `sp_start_production` di `production_procedures_postgresql.sql`:

```sql
-- Check if roll exists in master_vendor
SELECT EXISTS(SELECT 1 FROM master_vendor WHERE roll = p_roll_number) INTO roll_exists;

IF NOT roll_exists THEN
    result := json_build_object(
        'success', false,
        'message', 'Roll number not found in master vendor',
        'error_code', 'ROLL_NOT_FOUND'
    );
    RETURN result;
END IF;
```

**Kesimpulan:** Data vendor (`master_vendor`) digunakan untuk **validasi sebelum produksi dimulai**. Jika roll tidak ada di `master_vendor`, produksi tidak bisa dimulai.

### **3. Data Vendor Digunakan untuk Validasi Authenticity Code**

Berdasarkan stored procedure `sp_validate_authenticity_code`:

```sql
-- Check if code exists in master vendor
SELECT EXISTS(
    SELECT 1 FROM master_vendor 
    WHERE roll = p_roll_number 
    AND authenticity_code = p_authenticity_code
) INTO code_exists;

IF NOT code_exists THEN
    result := json_build_object(
        'success', false,
        'message', 'Authenticity code not found in master vendor',
        'error_code', 'CODE_NOT_FOUND'
    );
    RETURN result;
END IF;
```

**Kesimpulan:** Authenticity code yang digunakan di produksi harus **valid di master_vendor** (data dari warehouse).

### **4. Data Vendor Digunakan untuk Auto-fill MO di UI Produksi**

Berdasarkan `public/app.js`:

```javascript
// Load MO list for today
async function loadMOList(moInputId, skuInputId, authInputId) {
    // Fetch dari /api/warehouse/mo-list
    // Data ini digunakan untuk dropdown MO di form produksi
}
```

**Kesimpulan:** Data vendor dari warehouse digunakan untuk **populate dropdown MO** di form produksi, yang berarti data ini adalah **MO yang tersedia untuk diproduksi**.

### **5. Data Vendor Digunakan untuk Loss Tracking**

Berdasarkan `LOSS_TRACKING_GUIDE.md`:

```
### Step 1: Sync Master Vendor Data
- Fetch data dari tabel `master_vendor` (database utama)
- Data ini digunakan untuk menghitung loss tracking
```

**Kesimpulan:** Data vendor digunakan sebagai **baseline** untuk menghitung loss tracking, yang berarti data ini adalah **data yang seharusnya diproduksi**.

---

## 📊 Alur Data: Vendor → Produksi

```
1. Vendor mengirim material ke warehouse
   ↓
2. Warehouse input data ke sistem (marketing_code, roll, authenticity codes, dll)
   ↓
3. Data di-sync ke database lokal (master_vendor) via Warehouse API
   ↓
4. Data digunakan untuk:
   - ✅ Validasi MO sebelum produksi
   - ✅ Auto-fill MO di form produksi
   - ✅ Validasi authenticity code
   - ✅ Loss tracking (baseline)
   ↓
5. Produksi dimulai dengan MO number = marketing_code
   ↓
6. Data produksi dibandingkan dengan data vendor untuk loss tracking
```

---

## 🎯 Hubungan Data Vendor dengan Produksi

### **Data Vendor Berisi:**

| Field | Keterangan | Digunakan di Produksi |
|-------|------------|----------------------|
| `marketing_code` | **MO Number** | ✅ Digunakan sebagai MO number di produksi |
| `roll` | Nomor roll vendor | ✅ Digunakan untuk validasi roll |
| `authenticity_code` | Kode authenticity | ✅ Digunakan untuk validasi authenticity |
| `tanggal_kirim` | Tanggal kirim vendor | ✅ Digunakan untuk filter MO berdasarkan tanggal |
| `nama_vendor` | Nama vendor | ℹ️ Informasi tambahan |
| `roll_start_code` | Kode awal roll | ✅ Digunakan untuk validasi range |
| `roll_end_code` | Kode akhir roll | ✅ Digunakan untuk validasi range |

### **Penggunaan di Sistem Produksi:**

1. **Validasi MO:**
   - Sebelum produksi dimulai, sistem check apakah MO (marketing_code) ada di `master_vendor`
   - Jika tidak ada → produksi tidak bisa dimulai

2. **Auto-fill Form:**
   - Dropdown MO di form produksi di-populate dari data vendor
   - User pilih MO → auto-fill SKU dan authenticity start

3. **Validasi Authenticity:**
   - Authenticity code yang digunakan harus ada di `master_vendor`
   - Range authenticity harus sesuai dengan `roll_start_code` dan `roll_end_code`

4. **Loss Tracking:**
   - Data vendor = baseline (yang seharusnya diproduksi)
   - Data produksi = actual (yang benar-benar diproduksi)
   - Loss = baseline - actual

---

## ⚠️ Catatan Penting

### **1. Delivery Date ≠ Production Date**

- **`tanggal_kirim` (delivery_date):** Tanggal vendor mengirim material ke warehouse
- **Production Date:** Tanggal produksi dimulai (bisa berbeda dengan delivery date)

**Contoh:**
- Vendor kirim material: `2024-12-20`
- Produksi dimulai: `2024-12-22` (2 hari kemudian)

### **2. Data Vendor Bisa Berisi MO yang Belum Diproduksi**

- Data vendor di-sync berdasarkan `delivery_date`
- MO yang sudah dikirim vendor belum tentu langsung diproduksi
- Bisa ada delay antara delivery dan production

**Solusi:** Gunakan filter berdasarkan `delivery_date` untuk mendapatkan MO yang tersedia untuk diproduksi.

### **3. Marketing Code = MO Number (dalam konteks ini)**

- Di sistem ini, `marketing_code` dari vendor = `MO number` di produksi
- Ini adalah konvensi yang digunakan di sistem ini
- Bisa berbeda di sistem lain

---

## 🔄 Workflow Lengkap

### **Scenario: MO Baru dari Vendor**

```
1. Vendor mengirim material dengan marketing_code "FBAS77558981"
   ↓
2. Warehouse input data ke sistem warehouse
   ↓
3. Data di-sync ke database lokal via Warehouse API:
   - marketing_code: "FBAS77558981"
   - roll: "000"
   - authenticity_code: 1000001-1001000
   - tanggal_kirim: "2024-12-20"
   ↓
4. Data tersimpan di tabel `master_vendor`
   ↓
5. User buka form produksi → sistem load MO list dari warehouse
   ↓
6. User pilih MO "FBAS77558981" → auto-fill SKU dan authenticity
   ↓
7. User mulai produksi → sistem validasi:
   - ✅ MO ada di master_vendor
   - ✅ Roll valid
   - ✅ Authenticity code dalam range
   ↓
8. Produksi dimulai dengan MO "FBAS77558981"
   ↓
9. Setelah produksi selesai → loss tracking:
   - Baseline: Data dari master_vendor
   - Actual: Data dari produksi
   - Loss: Baseline - Actual
```

---

## 📝 Kesimpulan Final

### **✅ Data Vendor dari Warehouse API adalah:**

1. **Data MO yang akan diproduksi** (atau sudah tersedia untuk diproduksi)
2. **Data yang digunakan untuk validasi** sebelum produksi dimulai
3. **Data baseline** untuk loss tracking
4. **Data yang digunakan untuk auto-fill** form produksi

### **❌ Data Vendor BUKAN:**

1. ❌ Data historis yang tidak ada kaitannya dengan produksi
2. ❌ Data yang hanya untuk tracking vendor saja
3. ❌ Data yang tidak digunakan di sistem produksi

### **🎯 Rekomendasi:**

1. ✅ **Sync data vendor secara berkala** (setiap hari) untuk mendapatkan MO terbaru
2. ✅ **Gunakan delivery_date** untuk filter MO yang tersedia untuk diproduksi
3. ✅ **Validasi data vendor** sebelum digunakan di produksi
4. ✅ **Monitor loss tracking** untuk memastikan data vendor akurat

---

## 📚 Referensi

- [Warehouse API Usage](./WAREHOUSE_API_USAGE.md)
- [Get MO List Guide](./GET_MO_LIST_GUIDE.md)
- [Loss Tracking Guide](./LOSS_TRACKING_GUIDE.md)
- [Scheduled Sync Guide](./SCHEDULED_SYNC_GUIDE.md)
- [Database Structure](./DATABASE_STRUCTURE_CURRENT.md)

---

**Dibuat:** Analisis lengkap tentang hubungan data vendor dengan produksi

