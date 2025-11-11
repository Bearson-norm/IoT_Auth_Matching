# Panduan Menggunakan Postman untuk Test Warehouse API

## 📋 Ringkasan

Panduan lengkap untuk menggunakan Postman Collection `API Authenticity.postman_collection.json` untuk test dan menjalankan API warehouse.

---

## 🚀 Quick Start

### 1. Import Collection ke Postman

1. **Buka Postman**
   - Download & install Postman: https://www.postman.com/downloads/
   - Atau gunakan Postman Web: https://web.postman.co/

2. **Import Collection**
   - Klik tombol **"Import"** (kiri atas)
   - Pilih tab **"File"**
   - Klik **"Upload Files"**
   - Pilih file: `line_production/API Authenticity.postman_collection.json`
   - Klik **"Import"**

3. **Collection Ter-import**
   - Collection "API Authenticity" akan muncul di sidebar kiri
   - Berisi 5 endpoint yang siap digunakan

---

## ⚙️ Setup Environment/Collection Variables

### **Cara 1: Set Collection Variables (Recommended)**

1. **Buka Collection**
   - Klik kanan pada collection "API Authenticity"
   - Pilih **"Edit"**

2. **Buka Tab Variables**
   - Klik tab **"Variables"** di bagian atas

3. **Set Variable `warehouse`**
   - Cari variable `warehouse`
   - Isi **Initial Value** dengan base URL warehouse API
     - Contoh: `http://warehouse-api.example.com`
     - Contoh: `https://api.warehouse.company.com`
   - **Current Value** akan otomatis terisi
   - Klik **"Save"**

4. **Set Variable `token` (Optional)**
   - Variable `token` akan otomatis terisi setelah mendapatkan token
   - Bisa di-set manual jika sudah punya token

### **Cara 2: Buat Environment (Alternatif)**

1. **Buat Environment Baru**
   - Klik icon **"Environments"** di sidebar (atau icon gear di kanan atas)
   - Klik **"+"** atau **"Create Environment"**
   - Nama: `Warehouse API`

2. **Tambah Variables**
   - Klik **"Add"**
   - Variable: `warehouse`
   - Initial Value: `http://warehouse-api.example.com`
   - Current Value: `http://warehouse-api.example.com`
   - Klik **"Save"**

3. **Gunakan Environment**
   - Pilih environment "Warehouse API" di dropdown kanan atas
   - Collection akan menggunakan variable dari environment

---

## 📡 Menjalankan Request

### **1. Get Token (Langkah Pertama)**

1. **Buka Request "Get Token"**
   - Klik pada collection "API Authenticity"
   - Pilih request **"Get Token"**

2. **Check Request**
   - Method: `POST`
   - URL: `{{warehouse}}/get-token`
   - Body: JSON dengan username & password
   ```json
   {
     "username": "foom",
     "password": "foom"
   }
   ```

3. **Send Request**
   - Klik tombol **"Send"** (biru di kanan)
   - Tunggu response

4. **Save Token (Optional)**
   - Jika response berhasil, copy token
   - Buka Collection Variables
   - Set variable `token` dengan token yang didapat
   - Atau gunakan script auto-save (lihat bagian Scripts)

### **2. Vendor by Marketing Id**

1. **Buka Request "Vendor by Marketing Id"**
2. **Check URL & Parameters**
   - URL: `{{warehouse}}/authenticity/vendor`
   - Query params:
     - `marketing_id`: `FBAS77558981`
     - `limit`: `1`
     - `page`: `1`
     - `source`: `WMS`

3. **Edit Parameter (Optional)**
   - Klik tab **"Params"**
   - Edit value sesuai kebutuhan

4. **Send Request**
   - Klik **"Send"**
   - Lihat response di bagian bawah

### **3. Vendor by Serial**

1. **Buka Request "Vendor by Serial"**
2. **Check Parameters**
   - `serial`: `1300300624`
   - `limit`: `1`
   - `page`: `1`

3. **Send Request**

### **4. Vendor by Delivery Date**

1. **Buka Request "Vendor by Delivery Date"**
2. **Check Parameters**
   - `delivery_date`: `2023-05-20` (format: YYYY-MM-DD)
   - `limit`: `1`
   - `page`: `1`

3. **Edit Date (Optional)**
   - Ganti `delivery_date` dengan tanggal yang diinginkan

4. **Send Request**

### **5. Repacking by Authenticity Id**

1. **Buka Request "Repacking by Authenticty Id"**
2. **Check Authentication**
   - Request ini memerlukan Bearer Token
   - Token sudah di-set di collection (tapi mungkin expired)

3. **Update Token (Jika Perlu)**
   - Jika token expired, dapatkan token baru dari request "Get Token"
   - Update variable `token` di collection

4. **Check Parameters**
   - `authenticity_id`: `01024585539`
   - `source`: `CRM`

5. **Send Request**

---

## 🔧 Advanced: Auto-Save Token dengan Scripts

### **Setup Auto-Save Token di Collection**

1. **Edit Collection**
   - Klik kanan collection → **"Edit"**
   - Buka tab **"Tests"** (di bagian bawah)

2. **Tambah Script untuk Get Token Request**

   Edit request **"Get Token"**, tambahkan di tab **"Tests"**:

   ```javascript
   // Auto-save token to collection variable
   if (pm.response.code === 200) {
       const responseJson = pm.response.json();
       
       // Handle different response formats
       let token = null;
       if (responseJson.token) {
           token = responseJson.token;
       } else if (responseJson.success && responseJson.data && responseJson.data.token) {
           token = responseJson.data.token;
       }
       
       if (token) {
           // Save to collection variable
           pm.collectionVariables.set("token", token);
           console.log("Token saved to collection variable");
           
           // Also save to environment if using environment
           if (pm.environment.get("token") !== undefined) {
               pm.environment.set("token", token);
           }
       }
   }
   ```

3. **Auto-Use Token di Repacking Request**

   Edit request **"Repacking by Authenticty Id"**, di tab **"Pre-request Script"**:

   ```javascript
   // Auto-get token if not set
   if (!pm.collectionVariables.get("token")) {
       console.log("Token not found, getting new token...");
       
       pm.sendRequest({
           url: pm.collectionVariables.get("warehouse") + "/get-token",
           method: 'POST',
           header: {
               'Content-Type': 'application/json'
           },
           body: {
               mode: 'raw',
               raw: JSON.stringify({
                   username: "foom",
                   password: "foom"
               })
           }
       }, function (err, res) {
           if (!err && res.json().token) {
               pm.collectionVariables.set("token", res.json().token);
               console.log("Token auto-retrieved and saved");
           }
       });
   }
   ```

---

## 📊 View Response

### **Response Format**

Setelah send request, response akan muncul di bagian bawah:

**Success Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "roll": "000",
      "authenticity_code": 1000001,
      "marketing_code": "FBAS77558981",
      ...
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 1,
    "total": 1
  }
}
```

**Error Response:**
```json
{
  "success": false,
  "error": "Bad Request",
  "message": "Invalid parameter"
}
```

### **Response Tabs**

- **Body**: Response body (JSON, XML, dll)
- **Headers**: Response headers
- **Test Results**: Hasil test scripts (jika ada)
- **Status**: HTTP status code

---

## 🧪 Testing dengan Postman

### **1. Test Individual Request**

- Send request
- Check response status (harus 200)
- Check response body format
- Verify data sesuai ekspektasi

### **2. Run Collection (Batch Test)**

1. **Buka Collection Runner**
   - Klik kanan collection "API Authenticity"
   - Pilih **"Run collection"**

2. **Configure Run**
   - Pilih requests yang ingin di-test
   - Set iterations (berapa kali dijalankan)
   - Set delay (delay antar request)

3. **Run**
   - Klik **"Run API Authenticity"**
   - Lihat hasil test di runner

### **3. Add Test Scripts**

Tambahkan test di tab **"Tests"** setiap request:

**Contoh Test untuk Vendor Request:**
```javascript
// Test status code
pm.test("Status code is 200", function () {
    pm.response.to.have.status(200);
});

// Test response format
pm.test("Response has success field", function () {
    const jsonData = pm.response.json();
    pm.expect(jsonData).to.have.property('success');
});

// Test data structure
pm.test("Response has data array", function () {
    const jsonData = pm.response.json();
    pm.expect(jsonData.data).to.be.an('array');
});
```

---

## 🔄 Integrasi dengan Script Node.js

### **Cara 1: Export Collection untuk Script**

1. **Export Collection**
   - Klik kanan collection → **"Export"**
   - Pilih format **"Collection v2.1"**
   - Save file

2. **Gunakan di Script**
   ```bash
   npm run setup-from-postman
   ```

### **Cara 2: Gunakan Postman CLI (Newman)**

1. **Install Newman**
   ```bash
   npm install -g newman
   ```

2. **Run Collection via CLI**
   ```bash
   newman run "API Authenticity.postman_collection.json" \
     --env-var "warehouse=http://warehouse-api.example.com"
   ```

3. **Run dengan Environment File**
   ```bash
   newman run "API Authenticity.postman_collection.json" \
     -e "warehouse-api.postman_environment.json"
   ```

---

## 📝 Tips & Best Practices

1. **Organize dengan Folders**
   - Buat folder untuk group request yang related
   - Contoh: "Vendor Endpoints", "Repacking Endpoints"

2. **Use Environments**
   - Buat environment untuk dev, staging, production
   - Switch environment sesuai kebutuhan

3. **Save Examples**
   - Setelah dapat response yang benar, save sebagai example
   - Klik "Save Response" → "Save as Example"

4. **Documentation**
   - Tambahkan description di setiap request
   - Edit request → tab "Description"

5. **Version Control**
   - Export collection secara berkala
   - Commit ke git untuk backup

---

## 🔍 Troubleshooting

### Problem: Variable `{{warehouse}}` tidak ter-resolve

**Solusi:**
- Pastikan variable `warehouse` sudah di-set di collection atau environment
- Pastikan environment yang aktif sudah benar
- Check di tab "Variables" collection

### Problem: Token expired

**Solusi:**
- Jalankan request "Get Token" lagi
- Update variable `token` di collection
- Atau gunakan auto-save script (lihat Advanced section)

### Problem: Request timeout

**Solusi:**
- Check koneksi internet
- Check apakah warehouse API server sedang berjalan
- Increase timeout di Postman settings

### Problem: CORS error

**Solusi:**
- Install Postman Desktop App (bukan web version)
- Atau gunakan Postman Interceptor

---

## 📚 Referensi

- [Postman Documentation](https://learning.postman.com/docs/)
- [Newman CLI Documentation](https://learning.postman.com/docs/running-collections/using-newman-cli/command-line-integration-with-newman/)
- [Warehouse API Usage](./WAREHOUSE_API_USAGE.md)
- [Configure Postman Collection](./CONFIGURE_POSTMAN_COLLECTION.md)

---

**Dibuat:** Panduan lengkap penggunaan Postman untuk test Warehouse API


