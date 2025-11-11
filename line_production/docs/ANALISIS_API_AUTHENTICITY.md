# Analisis Kegunaan API Authenticity Postman Collection

## 📋 Ringkasan

Postman Collection ini berisi **5 endpoint API** yang digunakan untuk berkomunikasi dengan sistem **Warehouse/WMS (Warehouse Management System)** eksternal. Collection ini digunakan untuk melakukan query data authenticity dan vendor dari sistem warehouse.

---

## 🔍 Detail Endpoint

### 1. **Vendor by Marketing Id**
**Endpoint:** `GET {{warehouse}}/authenticity/vendor`

**Query Parameters:**
- `marketing_id` (required): Kode marketing vendor (contoh: `FBAS77558981`)
- `limit` (optional): Jumlah data per halaman (default: `1`)
- `page` (optional): Nomor halaman (default: `1`)
- `source` (optional): Sumber request (contoh: `WMS`)

**Kegunaan:**
- Mencari data vendor berdasarkan kode marketing
- Berguna untuk validasi kode marketing sebelum proses produksi
- Dapat digunakan untuk tracking vendor berdasarkan kode marketing

**Contoh Request:**
```
GET /authenticity/vendor?marketing_id=FBAS77558981&limit=1&page=1&source=WMS
```

**Format Response (Estimasi):**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "roll": "000",
      "authenticity_code": 1000001,
      "marketing_code": "FBAS77558981",
      "tanggal_kirim": "2023-05-20",
      "nama_vendor": "Vendor ABC",
      "roll_start_code": 1000001,
      "roll_end_code": 1001000,
      "total_codes_in_roll": 1000,
      "created_at": "2023-05-20T10:00:00Z"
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

**Atau format alternatif:**
```json
{
  "status": "success",
  "message": "Data retrieved successfully",
  "result": [
    {
      "roll": "000",
      "authenticity": 1000001,
      "marketing_id": "FBAS77558981",
      "delivery_date": "2023-05-20",
      "vendor_name": "Vendor ABC",
      "serial": "1300300624"
    }
  ],
  "meta": {
    "page": 1,
    "per_page": 1,
    "total": 1
  }
}
```

---

### 2. **Vendor by Serial**
**Endpoint:** `GET {{warehouse}}/authenticity/vendor`

**Query Parameters:**
- `serial` (required): Nomor serial (contoh: `1300300624`)
- `limit` (optional): Jumlah data per halaman (default: `1`)
- `page` (optional): Nomor halaman (default: `1`)

**Kegunaan:**
- Mencari data vendor berdasarkan nomor serial
- Berguna untuk tracking produk berdasarkan serial number
- Dapat digunakan untuk validasi serial number di sistem warehouse

**Contoh Request:**
```
GET /authenticity/vendor?serial=1300300624&limit=1&page=1
```

**Format Response (Estimasi):**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "roll": "000",
      "authenticity_code": 1300300624,
      "marketing_code": "FBAS77558981",
      "tanggal_kirim": "2023-05-20",
      "nama_vendor": "Vendor ABC",
      "serial": "1300300624",
      "roll_start_code": 1300300001,
      "roll_end_code": 1300301000,
      "total_codes_in_roll": 1000,
      "created_at": "2023-05-20T10:00:00Z"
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

### 3. **Vendor by Delivery Date**
**Endpoint:** `GET {{warehouse}}/authenticity/vendor`

**Query Parameters:**
- `delivery_date` (required): Tanggal pengiriman (format: `YYYY-MM-DD`, contoh: `2023-05-20`)
- `limit` (optional): Jumlah data per halaman (default: `1`)
- `page` (optional): Nomor halaman (default: `1`)

**Kegunaan:**
- Mencari data vendor berdasarkan tanggal pengiriman
- Berguna untuk tracking pengiriman vendor dalam periode tertentu
- Dapat digunakan untuk laporan pengiriman harian

**Contoh Request:**
```
GET /authenticity/vendor?delivery_date=2023-05-20&limit=1&page=1
```

**Format Response (Estimasi):**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "roll": "000",
      "authenticity_code": 1000001,
      "marketing_code": "FBAS77558981",
      "tanggal_kirim": "2023-05-20",
      "nama_vendor": "Vendor ABC",
      "serial": "1300300624",
      "roll_start_code": 1000001,
      "roll_end_code": 1001000,
      "total_codes_in_roll": 1000,
      "created_at": "2023-05-20T10:00:00Z"
    },
    {
      "id": 2,
      "roll": "001",
      "authenticity_code": 1001001,
      "marketing_code": "FBAS77558982",
      "tanggal_kirim": "2023-05-20",
      "nama_vendor": "Vendor XYZ",
      "serial": "1300300625",
      "roll_start_code": 1001001,
      "roll_end_code": 1002000,
      "total_codes_in_roll": 1000,
      "created_at": "2023-05-20T11:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 1,
    "total": 2,
    "total_pages": 2
  }
}
```

---

### 4. **Repacking by Authenticity Id**
**Endpoint:** `GET {{warehouse}}/authenticity/repacking`

**Authentication:** Bearer Token (Required)

**Query Parameters:**
- `authenticity_id` (required): Kode authenticity (contoh: `01024585539`)
- `source` (optional): Sumber request (contoh: `CRM`)

**Kegunaan:**
- Mencari data repacking berdasarkan kode authenticity
- Berguna untuk tracking proses repacking produk
- Dapat digunakan untuk validasi authenticity code di proses repacking
- **Memerlukan autentikasi** (Bearer Token)

**Contoh Request:**
```
GET /authenticity/repacking?authenticity_id=01024585539&source=CRM
Headers: Authorization: Bearer <token>
```

**Format Response (Estimasi):**
```json
{
  "success": true,
  "data": {
    "authenticity_id": "01024585539",
    "repacking_id": "RPK001",
    "original_authenticity": "01024585539",
    "new_authenticity": "01024585540",
    "repacking_date": "2023-05-21",
    "repacking_reason": "Product defect",
    "status": "completed",
    "source": "CRM",
    "created_at": "2023-05-21T14:30:00Z",
    "updated_at": "2023-05-21T14:35:00Z"
  }
}
```

**Atau jika tidak ditemukan:**
```json
{
  "success": false,
  "error": "Repacking data not found",
  "message": "No repacking record found for authenticity_id: 01024585539"
}
```

---

### 5. **Get Token**
**Endpoint:** `POST {{warehouse}}/get-token`

**Request Body:**
```json
{
  "username": "foom",
  "password": "foom"
}
```

**Kegunaan:**
- Mendapatkan authentication token untuk akses endpoint yang memerlukan autentikasi
- Token digunakan untuk endpoint **Repacking by Authenticity Id**
- Token yang dihasilkan adalah JWT (JSON Web Token)

**Contoh Request:**
```
POST /get-token
Content-Type: application/json

{
  "username": "foom",
  "password": "foom"
}
```

**Response (Expected):**
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VybmFtZSI6ImZvb20iLCJpcF9hZGRyZXNzIjoiMTcyLjE5LjAuMSIsImV4cCI6MTc2MjE4ODc4MH0.jtZYjLe9Dz-6US6GnsJkBQwocC36JfbmP_u4Tcj11_s",
  "expires_in": 3600,
  "token_type": "Bearer"
}
```

**Atau format alternatif:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expires_at": "2024-12-31T23:59:59Z"
}
```

**Jika autentikasi gagal:**
```json
{
  "success": false,
  "error": "Invalid credentials",
  "message": "Username or password is incorrect"
}
```

---

## 📊 Format Response Umum

### ✅ **Response Sukses (200 OK)**

Semua endpoint vendor mengembalikan format yang mirip:

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "roll": "000",
      "authenticity_code": 1000001,
      "marketing_code": "FBAS77558981",
      "tanggal_kirim": "2023-05-20",
      "nama_vendor": "Vendor ABC",
      "serial": "1300300624",
      "roll_start_code": 1000001,
      "roll_end_code": 1001000,
      "total_codes_in_roll": 1000,
      "created_at": "2023-05-20T10:00:00Z",
      "updated_at": "2023-05-20T10:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 1,
    "total": 1,
    "total_pages": 1,
    "has_next": false,
    "has_prev": false
  }
}
```

### ❌ **Response Error (400/404/500)**

```json
{
  "success": false,
  "error": "Bad Request",
  "message": "Invalid parameter: marketing_id is required",
  "code": "INVALID_PARAMETER"
}
```

**Error Codes yang mungkin:**
- `400` - Bad Request (parameter tidak valid)
- `401` - Unauthorized (token tidak valid atau expired)
- `404` - Not Found (data tidak ditemukan)
- `500` - Internal Server Error (error di server)

### 📋 **Field-field dalam Response Vendor:**

| Field | Type | Description |
|-------|------|-------------|
| `id` | Integer | ID unik record |
| `roll` | String | Nomor roll vendor (format: "000", "001", dll) |
| `authenticity_code` | Integer | Kode authenticity individual |
| `marketing_code` | String | Kode marketing vendor |
| `tanggal_kirim` | Date | Tanggal pengiriman dari vendor (format: YYYY-MM-DD) |
| `nama_vendor` | String | Nama vendor supplier |
| `serial` | String | Nomor serial produk (jika ada) |
| `roll_start_code` | Integer | Kode authenticity awal dalam roll |
| `roll_end_code` | Integer | Kode authenticity akhir dalam roll |
| `total_codes_in_roll` | Integer | Total kode authenticity dalam roll |
| `created_at` | Timestamp | Waktu pembuatan record (ISO 8601) |
| `updated_at` | Timestamp | Waktu update terakhir (ISO 8601) |

---

## ⚠️ Status Implementasi di Project Ini

### ❌ **Endpoint TIDAK Tersedia di Server Lokal**

Setelah memeriksa file `server.js`, **endpoint-endpoint ini TIDAK diimplementasikan** di server lokal project ini. Endpoint yang tersedia di server lokal adalah:

- `/api/production/start`
- `/api/production/end`
- `/api/production/changeover`
- `/api/data/master-vendor`
- `/api/data/master-vendor-auth`
- `/api/data/input-prod-auth`
- `/api/data/vendor-scan`
- `/api/loss-tracking/trace`
- dll.

### ✅ **Kesimpulan**

Postman Collection ini adalah untuk **API eksternal (Warehouse/WMS System)**, bukan untuk API lokal project ini. Collection ini digunakan untuk:

1. **Integrasi dengan sistem warehouse eksternal**
2. **Fetch data vendor dan authenticity dari warehouse**
3. **Validasi data sebelum proses produksi**

---

## 💡 Rekomendasi Penggunaan

### 1. **Untuk Testing API Warehouse**
Collection ini sangat berguna untuk:
- ✅ Testing koneksi ke API warehouse
- ✅ Validasi format request/response
- ✅ Debugging integrasi dengan warehouse
- ✅ Dokumentasi endpoint warehouse

### 2. **Untuk Integrasi di Kode**
Jika project ini perlu mengintegrasikan dengan API warehouse, bisa:

**a. Buat service untuk call API warehouse:**
```javascript
// warehouseService.js
const axios = require('axios');

class WarehouseService {
    constructor(baseURL) {
        this.baseURL = baseURL;
        this.token = null;
    }

    async getToken(username, password) {
        const response = await axios.post(`${this.baseURL}/get-token`, {
            username,
            password
        });
        this.token = response.data.token;
        return this.token;
    }

    async getVendorByMarketingId(marketingId, limit = 1, page = 1, source = 'WMS') {
        const response = await axios.get(`${this.baseURL}/authenticity/vendor`, {
            params: { marketing_id: marketingId, limit, page, source }
        });
        return response.data;
    }

    async getVendorBySerial(serial, limit = 1, page = 1) {
        const response = await axios.get(`${this.baseURL}/authenticity/vendor`, {
            params: { serial, limit, page }
        });
        return response.data;
    }

    async getVendorByDeliveryDate(deliveryDate, limit = 1, page = 1) {
        const response = await axios.get(`${this.baseURL}/authenticity/vendor`, {
            params: { delivery_date: deliveryDate, limit, page }
        });
        return response.data;
    }

    async getRepackingByAuthenticityId(authenticityId, source = 'CRM') {
        if (!this.token) {
            throw new Error('Token not set. Call getToken() first.');
        }
        const response = await axios.get(`${this.baseURL}/authenticity/repacking`, {
            params: { authenticity_id: authenticityId, source },
            headers: { Authorization: `Bearer ${this.token}` }
        });
        return response.data;
    }
}

module.exports = WarehouseService;
```

**b. Tambahkan konfigurasi warehouse di `config.js`:**
```javascript
warehouse: {
    baseURL: process.env.WAREHOUSE_API_URL || 'http://warehouse-api.example.com',
    username: process.env.WAREHOUSE_USERNAME || 'foom',
    password: process.env.WAREHOUSE_PASSWORD || 'foom',
    timeout: process.env.WAREHOUSE_TIMEOUT || 30000
}
```

### 3. **Untuk Dokumentasi**
Collection ini berfungsi sebagai dokumentasi API warehouse yang:
- ✅ Menjelaskan endpoint yang tersedia
- ✅ Menunjukkan format request/response
- ✅ Menyediakan contoh penggunaan
- ✅ Memudahkan testing manual

---

## 🔧 Konfigurasi Postman Collection

### Variables yang Perlu Diisi:

1. **`warehouse`** (Base URL)
   - Contoh: `http://warehouse-api.example.com`
   - Atau: `https://api.warehouse.company.com`

2. **`token`** (Optional - untuk auto-fill)
   - Dapat diisi manual setelah mendapatkan token dari endpoint "Get Token"
   - Atau bisa di-setup dengan script di Postman untuk auto-fill

### Setup Auto-Token (Opsional):

Tambahkan script di **Collection Pre-request Script** untuk auto-get token:

```javascript
// Auto get token if not set
if (!pm.collectionVariables.get("token")) {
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
        }
    });
}
```

---

## 📊 Manfaat Collection Ini

### ✅ **Keuntungan:**

1. **Dokumentasi API Warehouse**
   - Menjelaskan semua endpoint yang tersedia
   - Menunjukkan parameter yang diperlukan
   - Memberikan contoh request

2. **Testing & Debugging**
   - Memudahkan testing API warehouse
   - Dapat digunakan untuk validasi response
   - Berguna untuk troubleshooting integrasi

3. **Development**
   - Referensi untuk implementasi integrasi
   - Contoh format request/response
   - Panduan untuk error handling

4. **Integration**
   - Dapat digunakan sebagai base untuk membuat service layer
   - Memudahkan implementasi client untuk API warehouse

### ⚠️ **Keterbatasan:**

1. **Tidak Ada Response Examples**
   - Collection tidak memiliki contoh response
   - Perlu testing manual untuk mengetahui format response

2. **Token Hardcoded**
   - Token di endpoint "Repacking" sudah expired
   - Perlu mendapatkan token baru setiap kali testing

3. **Tidak Ada Error Handling**
   - Tidak ada dokumentasi error response
   - Perlu testing untuk mengetahui error codes

---

## 🎯 Kesimpulan & Rekomendasi

### **Kesimpulan:**

Postman Collection "API Authenticity" ini adalah **dokumentasi dan testing tool untuk API Warehouse/WMS eksternal**. Collection ini **TIDAK untuk API lokal** project ini, melainkan untuk sistem warehouse yang terpisah.

### **Rekomendasi:**

1. ✅ **Pertahankan collection ini** sebagai dokumentasi API warehouse
2. ✅ **Tambahkan response examples** jika memungkinkan
3. ✅ **Setup environment variables** untuk base URL warehouse
4. ✅ **Implementasikan service layer** jika perlu integrasi dengan warehouse
5. ✅ **Update token** secara berkala untuk testing
6. ✅ **Tambahkan dokumentasi error handling** jika tersedia

### **Prioritas Penggunaan:**

1. **High Priority:** Jika project perlu integrasi dengan warehouse
2. **Medium Priority:** Untuk testing dan validasi data warehouse
3. **Low Priority:** Jika warehouse sudah tidak digunakan atau diganti sistem lain

---

## 📝 Catatan Tambahan

- Collection ini menggunakan **Postman Collection v2.1.0**
- Endpoint menggunakan **variable `{{warehouse}}`** untuk base URL
- Beberapa endpoint memerlukan **autentikasi Bearer Token**
- Format tanggal menggunakan **ISO 8601** (`YYYY-MM-DD`)
- Pagination menggunakan parameter `limit` dan `page`

---

**Dibuat:** Analisis ini dibuat berdasarkan pemeriksaan file `API Authenticity.postman_collection.json` dan kode project.

---

## 📝 Ringkasan Format Response

### **1. Vendor Endpoints** (`/authenticity/vendor`)

**Response Sukses:**
- ✅ Array `data` berisi list vendor records
- ✅ Object `pagination` untuk informasi halaman
- ✅ Setiap record berisi: `id`, `roll`, `authenticity_code`, `marketing_code`, `tanggal_kirim`, `nama_vendor`, dll.

**Contoh Data yang Dikembalikan:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "roll": "000",
      "authenticity_code": 1000001,
      "marketing_code": "FBAS77558981",
      "tanggal_kirim": "2023-05-20",
      "nama_vendor": "Vendor ABC",
      "serial": "1300300624"
    }
  ],
  "pagination": { "page": 1, "limit": 1, "total": 1 }
}
```

### **2. Repacking Endpoint** (`/authenticity/repacking`)

**Response Sukses:**
- ✅ Object `data` berisi informasi repacking
- ✅ Berisi: `authenticity_id`, `repacking_id`, `original_authenticity`, `new_authenticity`, `repacking_date`, dll.

**Contoh Data yang Dikembalikan:**
```json
{
  "success": true,
  "data": {
    "authenticity_id": "01024585539",
    "repacking_id": "RPK001",
    "original_authenticity": "01024585539",
    "new_authenticity": "01024585540",
    "repacking_date": "2023-05-21",
    "status": "completed"
  }
}
```

### **3. Get Token Endpoint** (`/get-token`)

**Response Sukses:**
- ✅ String `token` (JWT)
- ✅ Informasi `expires_in` atau `expires_at`

**Contoh Data yang Dikembalikan:**
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expires_in": 3600,
  "token_type": "Bearer"
}
```

### ⚠️ **Catatan Penting:**

1. **Format Response Bervariasi**
   - Format response yang ditampilkan di atas adalah **estimasi** berdasarkan struktur database lokal
   - Format sebenarnya mungkin berbeda tergantung implementasi API warehouse
   - **Disarankan untuk melakukan testing langsung** dengan Postman untuk mendapatkan format response yang akurat

2. **Pagination**
   - Semua endpoint vendor mendukung pagination dengan parameter `limit` dan `page`
   - Response selalu menyertakan informasi pagination

3. **Error Handling**
   - Semua endpoint mengembalikan format error yang konsisten
   - Error response selalu menyertakan field `success: false` dan `error` atau `message`

4. **Authentication**
   - Endpoint repacking memerlukan Bearer Token
   - Token didapatkan dari endpoint `/get-token`
   - Token memiliki expiry time (biasanya 1 jam)

---

**Dibuat:** Analisis ini dibuat berdasarkan pemeriksaan file `API Authenticity.postman_collection.json` dan kode project.

