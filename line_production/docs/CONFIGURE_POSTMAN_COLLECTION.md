# Cara Konfigurasi Postman Collection

## 📋 Ringkasan

File `API Authenticity.postman_collection.json` **perlu dikonfigurasi** sebelum digunakan untuk setup otomatis. Konfigurasi utama adalah **variable `warehouse`** yang berisi base URL API warehouse.

---

## ⚙️ Konfigurasi yang Diperlukan

### 1. Variable `warehouse` (Base URL)

**Status saat ini:** Variable `warehouse` masih kosong (`"value": ""`)

**Yang perlu dilakukan:** Set base URL warehouse API

---

## 🔧 Cara Konfigurasi

### **Opsi 1: Konfigurasi via Postman App (Recommended)**

1. **Buka Postman**
   - Install Postman jika belum ada: https://www.postman.com/downloads/

2. **Import Collection**
   - Klik "Import" di Postman
   - Pilih file `API Authenticity.postman_collection.json`
   - Collection akan muncul di sidebar

3. **Edit Collection Variables**
   - Klik kanan pada collection "API Authenticity"
   - Pilih "Edit"
   - Buka tab "Variables"

4. **Set Variable `warehouse`**
   - Cari variable `warehouse`
   - Isi **Initial Value** dengan base URL warehouse API
     - Contoh: `http://warehouse-api.example.com`
     - Contoh: `https://api.warehouse.company.com`
   - **Current Value** akan otomatis terisi sama
   - Klik "Save"

5. **Save Collection**
   - Klik "Save" untuk menyimpan perubahan
   - File JSON akan ter-update otomatis

### **Opsi 2: Edit File JSON Langsung**

1. **Buka file** `API Authenticity.postman_collection.json`

2. **Cari section `variable`** (baris 201-210)

3. **Update variable `warehouse`:**

   **Sebelum:**
   ```json
   "variable": [
       {
           "key": "warehouse",
           "value": ""    // ← KOSONG
       },
       {
           "key": "token",
           "value": ""
       }
   ]
   ```

   **Sesudah:**
   ```json
   "variable": [
       {
           "key": "warehouse",
           "value": "http://warehouse-api.example.com"    // ← ISI DENGAN BASE URL
       },
       {
           "key": "token",
           "value": ""
       }
   ]
   ```

4. **Save file**

---

## ✅ Verifikasi Konfigurasi

Setelah konfigurasi, verifikasi dengan:

```bash
cd line_production
npm run load-postman
```

Output yang benar:
```
Collection: API Authenticity
Base URL: http://warehouse-api.example.com    ← HARUS ADA URL
Username: foom
Password: foom
```

Jika masih kosong:
```
Base URL: (not set in collection)    ← MASIH KOSONG
```

---

## 🚀 Setelah Konfigurasi

Setelah variable `warehouse` di-set, jalankan setup:

```bash
npm run setup-from-postman
```

Script akan:
- ✅ Membaca base URL dari collection
- ✅ Setup environment variables
- ✅ Update config.js
- ✅ Buat .env file
- ✅ Option untuk test connection

---

## 🔄 Alternatif: Setup Manual (Tanpa Edit Collection)

Jika tidak ingin edit Postman collection, bisa setup manual:

### **Opsi A: Input Manual saat Setup**

```bash
npm run setup-from-postman
```

Script akan detect bahwa base URL kosong dan meminta input:
```
⚠️  Base URL not set in Postman collection variable "warehouse"
ℹ️  Please enter the Warehouse API base URL:
  Base URL: [INPUT DI SINI]
```

### **Opsi B: Set Environment Variable Langsung**

```powershell
# PowerShell (Windows)
$env:WAREHOUSE_API_URL="http://warehouse-api.example.com"
$env:WAREHOUSE_USERNAME="foom"
$env:WAREHOUSE_PASSWORD="foom"

# Test
npm run test-warehouse
```

```bash
# Linux/Mac
export WAREHOUSE_API_URL="http://warehouse-api.example.com"
export WAREHOUSE_USERNAME="foom"
export WAREHOUSE_PASSWORD="foom"

# Test
npm run test-warehouse
```

### **Opsi C: Edit config.js Langsung**

Edit `line_production/config.js`:

```javascript
warehouse: {
    baseURL: 'http://warehouse-api.example.com',  // ← ISI DI SINI
    username: 'foom',
    password: 'foom',
    timeout: 30000
}
```

---

## 📝 Checklist Konfigurasi

- [ ] Variable `warehouse` di Postman collection sudah di-set dengan base URL
- [ ] Username & password sudah benar (default: `foom` / `foom`)
- [ ] File collection sudah di-save
- [ ] Verifikasi dengan `npm run load-postman`
- [ ] Setup dengan `npm run setup-from-postman`
- [ ] Test connection dengan `npm run test-warehouse`

---

## 🔍 Troubleshooting

### Problem: Base URL masih kosong setelah edit

**Solusi:**
1. Pastikan edit di **Initial Value** (bukan Current Value saja)
2. Pastikan file collection sudah di-save
3. Cek dengan `npm run load-postman`

### Problem: Tidak tahu base URL warehouse

**Solusi:**
1. Tanya ke tim backend/warehouse
2. Cek dokumentasi API warehouse
3. Cek environment variable di server warehouse
4. Gunakan setup manual (input saat diminta)

### Problem: Collection tidak ter-update setelah edit di Postman

**Solusi:**
1. Pastikan collection di-save di Postman
2. Export ulang collection dari Postman
3. Atau edit file JSON langsung

---

## 💡 Tips

1. **Gunakan Postman App** untuk edit collection (lebih mudah)
2. **Backup collection** sebelum edit
3. **Jangan commit** base URL yang sensitif ke git (gunakan .env)
4. **Gunakan environment variables** untuk production

---

## 📚 Referensi

- [Postman Setup Guide](./POSTMAN_SETUP_GUIDE.md)
- [Warehouse API Usage](./WAREHOUSE_API_USAGE.md)
- [Setup Warehouse API](./SETUP_WAREHOUSE_API.md)

---

**Kesimpulan:** Ya, Postman collection perlu dikonfigurasi (set variable `warehouse`), tapi ada alternatif setup manual jika tidak ingin edit collection.


