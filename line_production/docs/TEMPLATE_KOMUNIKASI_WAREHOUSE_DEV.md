# Template Komunikasi ke Developer Warehouse API

## 📋 Situasi

Anda berhasil mendapatkan token dari Warehouse API, tetapi mendapatkan error 404 Not Found ketika mencoba mengakses endpoint vendor data.

---

## 📧 Template Email/Pesan ke Developer Warehouse

### **Subject:**
```
[API Issue] Error 404 Not Found pada Endpoint /authenticity/vendor
```

### **Isi Pesan:**

```
Halo Tim Warehouse API,

Saya mengalami error 404 Not Found ketika mencoba mengakses endpoint vendor data, 
meskipun authentication berhasil.

**Detail Error:**
- Endpoint: GET /authenticity/vendor
- Response: {"detail": "Not Found"}
- Status Code: 404

**Request yang Dicoba:**
1. GET /authenticity/vendor?marketing_id=FBAS77558981&limit=1&page=1&source=WMS
2. GET /authenticity/vendor?delivery_date=2024-12-20&limit=10&page=1
3. GET /authenticity/vendor?serial=1300300624&limit=1&page=1

**Authentication:**
- ✅ POST /get-token berhasil
- ✅ Token berhasil didapatkan
- ✅ Token masih valid (belum expired)

**Pertanyaan:**
1. Apakah endpoint /authenticity/vendor memerlukan authentication token di header?
   - Jika ya, format header seperti apa? (Bearer token atau format lain?)
   
2. Apakah format parameter query sudah benar?
   - Apakah parameter `marketing_id`, `delivery_date`, `serial` sudah sesuai?
   - Apakah ada parameter wajib yang belum saya sertakan?
   
3. Apakah data vendor sudah ada di database warehouse?
   - Apakah perlu data dummy untuk testing?
   - Bagaimana cara mendapatkan contoh data yang valid?
   
4. Apakah ada dokumentasi API yang bisa saya akses?
   - Swagger/OpenAPI documentation?
   - Postman collection?
   - README atau dokumentasi endpoint?

5. Apakah ada environment/staging yang bisa digunakan untuk testing?
   - Apakah URL yang saya gunakan sudah benar?
   - Apakah ada URL alternatif untuk testing?

**Informasi Tambahan:**
- Base URL yang digunakan: [MASUKKAN BASE URL ANDA]
- Username: [MASUKKAN USERNAME]
- Token yang didapat: [OPSIONAL - bisa di-redact jika sensitif]

Mohon bantuannya untuk menyelesaikan issue ini.

Terima kasih.
```

---

## 🔍 Checklist Sebelum Kontak Developer

Sebelum menghubungi developer warehouse, pastikan Anda sudah:

- [ ] ✅ **Test authentication berhasil** (sudah dapat token)
- [ ] ✅ **Test dengan berbagai parameter** (marketing_id, delivery_date, serial)
- [ ] ✅ **Test dengan berbagai tanggal** (hari ini, kemarin, tanggal lain)
- [ ] ✅ **Cek format URL** (apakah ada typo atau path salah)
- [ ] ✅ **Cek format parameter** (apakah format sudah benar)
- [ ] ✅ **Cek dokumentasi** (jika ada)

---

## 🐛 Kemungkinan Penyebab & Solusi

### **1. Endpoint Memerlukan Authentication Token**

**Kemungkinan:**
- Endpoint `/authenticity/vendor` memerlukan Bearer token di header
- Token yang didapat dari `/get-token` harus digunakan di header

**Solusi:**
- Tambahkan header `Authorization: Bearer <token>` di request
- Test di Postman dengan menambahkan Authorization header

**Cara Test di Postman:**
1. Buka request "Vendor by Marketing Id"
2. Klik tab **Authorization**
3. Pilih **Bearer Token**
4. Paste token yang didapat dari "Get Token"
5. Klik **Send**

### **2. Format Parameter Salah**

**Kemungkinan:**
- Format parameter tidak sesuai dengan yang diharapkan API
- Parameter wajib belum disertakan

**Solusi:**
- Tanyakan ke developer format parameter yang benar
- Cek apakah ada parameter wajib yang belum disertakan

**Contoh yang Perlu Ditanyakan:**
- Apakah `marketing_id` harus uppercase/lowercase?
- Apakah `delivery_date` format `YYYY-MM-DD` sudah benar?
- Apakah parameter `source` wajib?

### **3. Data Tidak Ada di Database**

**Kemungkinan:**
- Data vendor belum di-input ke database warehouse
- Data untuk parameter yang dicari memang tidak ada

**Solusi:**
- Minta contoh data yang valid untuk testing
- Minta data dummy untuk development/testing
- Tanyakan bagaimana cara input data ke warehouse system

### **4. Endpoint Path Salah**

**Kemungkinan:**
- Path endpoint berbeda dari yang digunakan
- Mungkin ada prefix `/api` atau path lain

**Solusi:**
- Tanyakan path endpoint yang benar
- Cek apakah ada dokumentasi API

**Contoh Path yang Mungkin:**
- `/api/authenticity/vendor`
- `/v1/authenticity/vendor`
- `/warehouse/authenticity/vendor`

### **5. Environment/URL Salah**

**Kemungkinan:**
- URL yang digunakan adalah production, tapi data ada di staging
- Atau sebaliknya

**Solusi:**
- Tanyakan URL yang benar untuk testing
- Tanyakan apakah ada environment staging/development

---

## 📝 Informasi yang Perlu Disiapkan

Sebelum menghubungi developer, siapkan informasi berikut:

### **1. Detail Error**
```
- Endpoint yang dicoba
- Parameter yang digunakan
- Response yang diterima
- Status code
```

### **2. Request yang Dicoba**
```
- URL lengkap
- Method (GET/POST)
- Headers
- Query parameters
- Body (jika POST)
```

### **3. Authentication Info**
```
- Username yang digunakan
- Apakah token berhasil didapatkan
- Token expiry time
```

### **4. Environment Info**
```
- Base URL yang digunakan
- Environment (production/staging/development)
- Timestamp error
```

---

## 🧪 Test Cases untuk Developer

Berikan test cases berikut ke developer untuk membantu debugging:

### **Test Case 1: Get Token**
```
Request:
POST /get-token
Body: {"username": "foom", "password": "foom"}

Expected: 200 OK dengan token
Actual: ✅ Berhasil
```

### **Test Case 2: Get Vendor by Marketing ID**
```
Request:
GET /authenticity/vendor?marketing_id=FBAS77558981&limit=1&page=1&source=WMS
Headers: (apakah perlu Authorization?)

Expected: 200 OK dengan data vendor
Actual: ❌ 404 Not Found
```

### **Test Case 3: Get Vendor by Delivery Date**
```
Request:
GET /authenticity/vendor?delivery_date=2024-12-20&limit=10&page=1
Headers: (apakah perlu Authorization?)

Expected: 200 OK dengan data vendor
Actual: ❌ 404 Not Found
```

### **Test Case 4: Get Vendor by Serial**
```
Request:
GET /authenticity/vendor?serial=1300300624&limit=1&page=1
Headers: (apakah perlu Authorization?)

Expected: 200 OK dengan data vendor
Actual: ❌ 404 Not Found
```

---

## 💡 Pertanyaan yang Perlu Ditanyakan

### **Tentang Authentication:**
1. Apakah endpoint `/authenticity/vendor` memerlukan authentication?
2. Jika ya, format header seperti apa? (Bearer token, API key, dll)
3. Apakah token dari `/get-token` bisa digunakan untuk semua endpoint?

### **Tentang Endpoint:**
1. Apakah path endpoint sudah benar? (`/authenticity/vendor`)
2. Apakah ada prefix path? (`/api`, `/v1`, dll)
3. Apakah method sudah benar? (GET)

### **Tentang Parameter:**
1. Apakah format parameter sudah benar?
2. Apakah ada parameter wajib yang belum disertakan?
3. Apakah ada validasi khusus untuk parameter? (format, range, dll)

### **Tentang Data:**
1. Apakah data vendor sudah ada di database?
2. Bagaimana cara mendapatkan contoh data yang valid?
3. Apakah ada data dummy untuk testing?

### **Tentang Dokumentasi:**
1. Apakah ada dokumentasi API yang bisa diakses?
2. Apakah ada Swagger/OpenAPI documentation?
3. Apakah ada Postman collection yang bisa digunakan?

---

## 📋 Template Response dari Developer (Yang Diharapkan)

Developer seharusnya memberikan informasi berikut:

### **1. Authentication Requirements**
```
✅ Endpoint /authenticity/vendor memerlukan Bearer token
✅ Format header: Authorization: Bearer <token>
✅ Token dari /get-token bisa digunakan
```

### **2. Endpoint Details**
```
✅ Path: /authenticity/vendor (tidak ada prefix)
✅ Method: GET
✅ Content-Type: application/json
```

### **3. Parameter Details**
```
✅ marketing_id: String, optional (jika tidak ada, return semua)
✅ delivery_date: String, format YYYY-MM-DD, optional
✅ serial: String, optional
✅ limit: Integer, default 10, max 100
✅ page: Integer, default 1
✅ source: String, optional (WMS, CRM, dll)
```

### **4. Example Request**
```
GET /authenticity/vendor?marketing_id=FBAS77558981&limit=1&page=1&source=WMS
Headers:
  Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
  Content-Type: application/json
```

### **5. Example Response**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "roll": "000",
      "authenticity_code": 1000001,
      "marketing_code": "FBAS77558981",
      "tanggal_kirim": "2024-12-20",
      "nama_vendor": "Vendor ABC",
      "serial": "1300300624",
      "roll_start_code": 1000001,
      "roll_end_code": 1001000
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 1,
    "total": 1,
    "total_pages": 1
  }
}
```

---

## 🔧 Quick Fix: Test dengan Authorization Header

Sebelum menghubungi developer, coba test dengan menambahkan Authorization header:

### **Di Postman:**

1. **Buka request "Vendor by Marketing Id"**
2. **Klik tab "Authorization"**
3. **Pilih "Bearer Token"**
4. **Paste token yang didapat dari "Get Token"**
5. **Klik "Send"**

### **Atau dengan cURL:**

```bash
# Get token dulu
curl -X POST "https://warehouse.foomid.id/get-token" \
  -H "Content-Type: application/json" \
  -d '{"username":"foom","password":"foom"}'

# Gunakan token untuk request vendor
curl -X GET "https://warehouse.foomid.id/authenticity/vendor?marketing_id=FBAS77558981&limit=1&page=1&source=WMS" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json"
```

---

## 📞 Kontak Developer

**Format Komunikasi:**
- Email (untuk dokumentasi)
- Slack/Teams (untuk quick question)
- Meeting (untuk complex issue)

**Informasi yang Perlu Diberikan:**
- ✅ Detail error (sudah ada di template di atas)
- ✅ Request yang dicoba
- ✅ Response yang diterima
- ✅ Environment info
- ✅ Test cases

---

## ✅ Checklist Setelah Mendapat Response

Setelah developer memberikan informasi, pastikan:

- [ ] ✅ **Authentication sudah benar** (header, format, dll)
- [ ] ✅ **Endpoint path sudah benar**
- [ ] ✅ **Parameter format sudah benar**
- [ ] ✅ **Data sudah ada di database** (atau sudah di-input)
- [ ] ✅ **Test dengan contoh data yang diberikan developer**
- [ ] ✅ **Update dokumentasi** jika ada perubahan

---

**Dibuat:** Template komunikasi untuk developer Warehouse API

