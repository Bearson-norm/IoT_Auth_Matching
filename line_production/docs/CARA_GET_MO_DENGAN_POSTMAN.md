# Panduan: Cara Mendapatkan Nomor MO dengan Postman

## 📋 Ringkasan

Panduan lengkap untuk mendapatkan **Nomor MO (Manufacturing Order)** menggunakan Postman Collection `API Authenticity.postman_collection.json` dengan mengakses Warehouse API.

---

## 🎯 Informasi Penting

**MO Number** biasanya ada di field **`marketing_code`** dari response vendor data. Ada 3 cara untuk mendapatkan data vendor (yang berisi MO):

1. **By Marketing ID** - Jika Anda sudah tahu marketing code/MO number
2. **By Serial** - Jika Anda tahu serial number
3. **By Delivery Date** - Untuk mendapatkan semua MO pada tanggal tertentu

---

## 🚀 Langkah-langkah Setup Postman

### **1. Import Postman Collection**

1. Buka aplikasi **Postman**
2. Klik **Import** (kiri atas)
3. Pilih file `API Authenticity.postman_collection.json`
4. Klik **Import**

### **2. Setup Environment Variables**

Collection ini menggunakan variable `{{warehouse}}` untuk base URL. Anda perlu mengisi variable ini:

1. Di Postman, klik **Environments** (kiri)
2. Klik **+** untuk membuat environment baru (atau gunakan "Globals")
3. Tambahkan variable:
   - **Variable name:** `warehouse`
   - **Initial value:** `https://warehouse.foomid.id` (atau URL warehouse API Anda)
   - **Current value:** (sama dengan initial value)
4. **Save** environment
5. Pilih environment yang baru dibuat di dropdown (kanan atas)

**Atau langsung di Collection:**
1. Klik collection **"API Authenticity"**
2. Klik tab **Variables**
3. Edit variable `warehouse` dengan base URL yang benar
4. **Save**

---

## 📡 Cara Mendapatkan Nomor MO

### **Cara 1: Get MO by Marketing ID (Jika Sudah Tahu MO Number)**

Jika Anda sudah tahu MO number (marketing code), gunakan endpoint ini untuk validasi dan mendapatkan detail lengkap:

1. Di Postman, buka request **"Vendor by Marketing Id"**
2. Pastikan variable `{{warehouse}}` sudah di-set
3. Edit query parameter `marketing_id` dengan MO number yang ingin dicari
   - Contoh: `FBAS77558981`
4. Klik **Send**

**Contoh Request:**
```
GET {{warehouse}}/authenticity/vendor?marketing_id=FBAS77558981&limit=1&page=1&source=WMS
```

**Response yang Dikembalikan:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "roll": "000",
      "authenticity_code": 1000001,
      "marketing_code": "FBAS77558981",  // ← Ini adalah MO Number
      "tanggal_kirim": "2023-05-20",
      "nama_vendor": "Vendor ABC",
      "serial": "1300300624",
      "roll_start_code": 1000001,
      "roll_end_code": 1001000
    }
  ]
}
```

**MO Number = `marketing_code`** (dalam contoh: `FBAS77558981`)

---

### **Cara 2: Get MO by Serial Number**

Jika Anda tahu serial number produk:

1. Buka request **"Vendor by Serial"**
2. Edit query parameter `serial` dengan serial number
   - Contoh: `1300300624`
3. Klik **Send**

**Contoh Request:**
```
GET {{warehouse}}/authenticity/vendor?serial=1300300624&limit=1&page=1
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "marketing_code": "FBAS77558981",  // ← MO Number
      "serial": "1300300624",
      "tanggal_kirim": "2023-05-20",
      "nama_vendor": "Vendor ABC"
    }
  ]
}
```

---

### **Cara 3: Get Semua MO by Delivery Date (Paling Berguna!)**

Untuk mendapatkan **semua nomor MO** pada tanggal tertentu:

1. Buka request **"Vendor by Delivery Date"**
2. Edit query parameter `delivery_date` dengan tanggal (format: `YYYY-MM-DD`)
   - Contoh: `2023-05-20`
3. **PENTING:** Ubah `limit` menjadi angka besar (misalnya `100` atau `1000`) untuk mendapatkan semua data
4. Klik **Send**

**Contoh Request:**
```
GET {{warehouse}}/authenticity/vendor?delivery_date=2023-05-20&limit=100&page=1
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "marketing_code": "FBAS77558981",  // ← MO Number 1
      "tanggal_kirim": "2023-05-20",
      "nama_vendor": "Vendor ABC"
    },
    {
      "marketing_code": "FBAS77558982",  // ← MO Number 2
      "tanggal_kirim": "2023-05-20",
      "nama_vendor": "Vendor XYZ"
    },
    {
      "marketing_code": "FBAS77558983",  // ← MO Number 3
      "tanggal_kirim": "2023-05-20",
      "nama_vendor": "Vendor DEF"
    }
    // ... dan seterusnya
  ],
  "pagination": {
    "page": 1,
    "limit": 100,
    "total": 25,  // Total MO pada tanggal tersebut
    "total_pages": 1
  }
}
```

**Tips:**
- Jika `total` lebih besar dari `limit`, gunakan parameter `page=2`, `page=3`, dst untuk mendapatkan semua data
- Atau tingkatkan `limit` menjadi lebih besar

---

## 🔍 Cara Mengekstrak MO Number dari Response

### **Dari Response JSON:**

1. **Lihat field `marketing_code`** - Ini adalah MO Number
2. **Jika ada multiple data**, loop melalui array `data` dan ambil semua `marketing_code`
3. **Deduplicate** jika ada MO yang sama (karena bisa ada multiple roll untuk MO yang sama)

### **Contoh Ekstraksi Manual:**

Dari response di atas, MO numbers yang didapat:
- `FBAS77558981`
- `FBAS77558982`
- `FBAS77558983`

### **Menggunakan Postman Test Script (Otomatis):**

Anda bisa menambahkan test script di Postman untuk otomatis mengekstrak MO numbers:

1. Buka request yang ingin digunakan
2. Klik tab **Tests**
3. Tambahkan script berikut:

```javascript
// Extract MO numbers from response
if (pm.response.code === 200) {
    const jsonData = pm.response.json();
    
    if (jsonData.success && jsonData.data) {
        // Extract unique MO numbers
        const moNumbers = [];
        const seen = new Set();
        
        jsonData.data.forEach(item => {
            const moNumber = item.marketing_code || item.marketing_id;
            if (moNumber && !seen.has(moNumber)) {
                seen.add(moNumber);
                moNumbers.push(moNumber);
            }
        });
        
        // Set as environment variable
        pm.environment.set("mo_numbers", JSON.stringify(moNumbers));
        
        // Log to console
        console.log("MO Numbers found:", moNumbers);
        console.log("Total MO:", moNumbers.length);
        
        // Test assertion
        pm.test("MO numbers extracted", function () {
            pm.expect(moNumbers.length).to.be.above(0);
        });
    }
}
```

4. Setelah request berhasil, MO numbers akan tersimpan di environment variable `mo_numbers`
5. Bisa diakses di request lain dengan `{{mo_numbers}}`

---

## 📊 Contoh Penggunaan Praktis

### **Skenario 1: Cari MO untuk Tanggal Hari Ini**

1. Buka **"Vendor by Delivery Date"**
2. Set `delivery_date` = tanggal hari ini (format: `2024-12-20`)
3. Set `limit` = `1000`
4. Klik **Send**
5. Lihat semua `marketing_code` di response = semua MO number untuk hari ini

### **Skenario 2: Validasi MO Number**

1. Buka **"Vendor by Marketing Id"**
2. Set `marketing_id` = MO number yang ingin divalidasi
3. Klik **Send**
4. Jika response `success: true` dan ada data → MO valid
5. Jika response `success: false` atau `404` → MO tidak ditemukan

### **Skenario 3: Cari MO dari Serial Number**

1. Buka **"Vendor by Serial"**
2. Set `serial` = serial number produk
3. Klik **Send**
4. Lihat `marketing_code` di response = MO number untuk serial tersebut

---

## 🔐 Authentication (Jika Diperlukan)

Beberapa endpoint mungkin memerlukan authentication. Untuk endpoint **"Repacking by Authenticity Id"**:

1. **Pertama, dapatkan token:**
   - Buka request **"Get Token"**
   - Pastikan body berisi:
     ```json
     {
       "username": "foom",
       "password": "foom"
     }
     ```
   - Klik **Send**
   - Copy token dari response

2. **Gunakan token:**
   - Buka request yang memerlukan auth
   - Di tab **Authorization**, pilih **Bearer Token**
   - Paste token yang didapat
   - Klik **Send**

**Atau setup auto-token:**
- Tambahkan script di Collection Pre-request Script untuk auto-get token (lihat dokumentasi lengkap di `ANALISIS_API_AUTHENTICITY.md`)

---

## ⚠️ Troubleshooting

### **Error: "Variable warehouse is not defined"**

**Solusi:**
1. Pastikan environment variable `warehouse` sudah di-set
2. Atau edit langsung di Collection Variables
3. Pastikan environment yang dipilih di dropdown (kanan atas) sudah benar

### **Error: "404 Not Found" dengan response `{"detail": "Not Found"}`**

Ini adalah error yang paling umum! Ada beberapa kemungkinan penyebab:

#### **Kemungkinan 1: Variable `{{warehouse}}` Belum Di-Set**

**Cek:**
1. Di Postman, lihat URL request Anda
2. Apakah masih terlihat `{{warehouse}}` di URL? (contoh: `{{warehouse}}/authenticity/vendor`)
3. Jika ya, berarti variable belum di-set!

**Solusi:**
1. Klik collection **"API Authenticity"** di sidebar kiri
2. Klik tab **Variables**
3. Edit variable `warehouse` dengan base URL yang benar:
   - Contoh: `https://warehouse.foomid.id`
   - Atau: `http://warehouse-api.example.com`
4. Klik **Save**
5. Pastikan di dropdown kanan atas, environment yang dipilih sudah benar
6. Coba request lagi

#### **Kemungkinan 2: Base URL Salah atau Tidak Bisa Diakses**

**Test koneksi:**
1. Buka browser atau terminal
2. Test akses ke base URL:
   ```powershell
   # PowerShell
   curl "https://warehouse.foomid.id/get-token" -Method POST -Body '{"username":"foom","password":"foom"}' -ContentType "application/json"
   ```
3. Jika error → base URL salah atau tidak bisa diakses

**Solusi:**
- Pastikan base URL benar (tanyakan ke tim warehouse)
- Check apakah perlu VPN atau akses khusus
- Test dengan browser: buka `https://warehouse.foomid.id` (harus bisa diakses)

#### **Kemungkinan 3: Data Tidak Ditemukan**

**Ini NORMAL jika:**
- Marketing ID yang dicari tidak ada di database warehouse
- Serial number tidak ditemukan
- Tanggal delivery tidak ada data

**Cara cek:**
1. Test dengan endpoint **"Get Token"** dulu
   - Jika berhasil → koneksi OK, masalahnya di data
   - Jika gagal → masalah koneksi/base URL
2. Coba dengan parameter yang berbeda:
   - Coba tanggal yang berbeda (misalnya tanggal kemarin atau hari ini)
   - Coba marketing ID yang lain
   - Coba serial number yang lain

**Solusi:**
- Pastikan data benar-benar ada di sistem warehouse
- Tanyakan ke tim warehouse untuk contoh data yang valid
- Gunakan endpoint "Vendor by Delivery Date" dengan tanggal yang pasti ada datanya

#### **Kemungkinan 4: Endpoint Memerlukan Authentication Token**

**Kemungkinan:**
- Endpoint `/authenticity/vendor` mungkin memerlukan Bearer token di header
- Meskipun endpoint "Get Token" berhasil, endpoint vendor mungkin memerlukan token

**Solusi:**
1. **Dapatkan token dulu:**
   - Buka request **"Get Token"**
   - Klik **Send**
   - Copy token dari response

2. **Tambahkan token ke request vendor:**
   - Buka request **"Vendor by Marketing Id"** (atau request vendor lainnya)
   - Klik tab **Authorization**
   - Pilih **Bearer Token**
   - Paste token yang didapat
   - Klik **Send**

3. **Atau setup di Collection level:**
   - Klik collection **"API Authenticity"**
   - Klik tab **Authorization**
   - Pilih **Bearer Token**
   - Set token di sini (akan digunakan untuk semua request di collection)

#### **Kemungkinan 5: Format URL Salah**

**Cek URL di Postman:**
- URL harus seperti: `https://warehouse.foomid.id/authenticity/vendor?marketing_id=FBAS77558981`
- Bukan: `https://warehouse.foomid.id/api/authenticity/vendor` (jika tidak ada `/api`)

**Solusi:**
- Pastikan path endpoint benar: `/authenticity/vendor` (bukan `/api/authenticity/vendor`)
- Check dokumentasi warehouse API untuk path yang benar

#### **Step-by-Step Debugging:**

1. **Test Get Token dulu:**
   ```
   POST {{warehouse}}/get-token
   Body: {"username": "foom", "password": "foom"}
   ```
   - Jika berhasil → koneksi OK, lanjut ke step 2
   - Jika 404 → variable `warehouse` belum di-set atau base URL salah

2. **Test dengan Delivery Date:**
   ```
   GET {{warehouse}}/authenticity/vendor?delivery_date=2024-12-20&limit=10&page=1
   ```
   - Ganti tanggal dengan tanggal yang pasti ada datanya
   - Jika berhasil → endpoint OK, masalahnya di parameter query
   - Jika 404 → endpoint path salah

3. **Test dengan Marketing ID:**
   ```
   GET {{warehouse}}/authenticity/vendor?marketing_id=FBAS77558981&limit=1&page=1&source=WMS
   ```
   - Ganti dengan marketing ID yang valid
   - Jika 404 → data tidak ditemukan (normal jika ID tidak ada)

### **Response Kosong atau `data: []`**

**Kemungkinan:**
- Tidak ada data untuk parameter yang dicari
- Tanggal yang dicari tidak ada data
- Marketing ID/Serial tidak ditemukan

**Solusi:**
1. Coba dengan tanggal lain
2. Pastikan format tanggal benar (`YYYY-MM-DD`)
3. Cek apakah data benar-benar ada di sistem warehouse

### **Error: "Connection timeout"**

**Solusi:**
1. Check koneksi internet
2. Pastikan warehouse API bisa diakses
3. Check firewall/network settings
4. Pastikan base URL benar dan bisa diakses dari browser

---

## 💡 Tips & Best Practices

1. **Gunakan Delivery Date untuk mendapatkan semua MO:**
   - Paling mudah untuk mendapatkan list semua MO pada periode tertentu
   - Set `limit` besar untuk mendapatkan semua data sekaligus

2. **Simpan MO numbers di Environment Variable:**
   - Gunakan test script untuk auto-extract dan save
   - Bisa digunakan di request lain

3. **Gunakan Pagination:**
   - Jika data banyak, gunakan `page` parameter
   - Loop melalui semua halaman untuk mendapatkan semua MO

4. **Validasi Response:**
   - Selalu check `success: true` di response
   - Check `pagination.total` untuk mengetahui total data

5. **Export Response:**
   - Klik **Save Response** untuk menyimpan hasil
   - Bisa digunakan untuk dokumentasi atau analisis

---

## 📝 Ringkasan Quick Reference

| Endpoint | Parameter | MO Number Location |
|----------|-----------|-------------------|
| Vendor by Marketing Id | `marketing_id` | `data[].marketing_code` |
| Vendor by Serial | `serial` | `data[].marketing_code` |
| Vendor by Delivery Date | `delivery_date` | `data[].marketing_code` (array) |

**Format Tanggal:** `YYYY-MM-DD` (contoh: `2023-05-20`)

**MO Number Field:** `marketing_code` atau `marketing_id` di response

---

## 📚 Referensi

- [Analisis API Authenticity](./ANALISIS_API_AUTHENTICITY.md) - Detail lengkap semua endpoint
- [Get MO List Guide](./GET_MO_LIST_GUIDE.md) - Panduan menggunakan script Node.js
- [Postman Setup Guide](./POSTMAN_SETUP_GUIDE.md) - Setup otomatis dari collection
- [Warehouse API Usage](./WAREHOUSE_API_USAGE.md) - Dokumentasi integrasi

---

**Dibuat:** Panduan lengkap untuk mendapatkan Nomor MO menggunakan Postman Collection

