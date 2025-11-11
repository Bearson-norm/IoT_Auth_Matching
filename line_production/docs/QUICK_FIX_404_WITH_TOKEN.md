# Quick Fix: Error 404 dengan Token

## 🎯 Situasi

Anda mendapatkan:
- ✅ **Token berhasil** dari POST `/get-token`
- ❌ **Error 404** dari GET `/authenticity/vendor`

## 🔧 Solusi Cepat: Tambahkan Token ke Request

### **Step 1: Dapatkan Token**

1. Buka request **"Get Token"** di Postman
2. Klik **Send**
3. Copy token dari response:
   ```json
   {
     "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
   }
   ```

### **Step 2: Tambahkan Token ke Request Vendor**

#### **Cara 1: Per Request (Recommended untuk Testing)**

1. Buka request **"Vendor by Marketing Id"** (atau request vendor lainnya)
2. Klik tab **Authorization**
3. Pilih **Bearer Token**
4. Paste token yang didapat dari Step 1
5. Klik **Send**

#### **Cara 2: Collection Level (Untuk Semua Request)**

1. Klik collection **"API Authenticity"** di sidebar kiri
2. Klik tab **Authorization**
3. Pilih **Bearer Token**
4. Paste token di field **Token**
5. **Save**
6. Sekarang semua request di collection akan menggunakan token ini

### **Step 3: Test Request**

Setelah menambahkan token, coba request lagi:

```
GET {{warehouse}}/authenticity/vendor?marketing_id=FBAS77558981&limit=1&page=1&source=WMS
Headers:
  Authorization: Bearer <your_token_here>
```

## 📝 Template Request dengan Token

### **Di Postman:**

**Request:**
- Method: `GET`
- URL: `{{warehouse}}/authenticity/vendor?marketing_id=FBAS77558981&limit=1&page=1&source=WMS`

**Authorization:**
- Type: `Bearer Token`
- Token: `[paste token dari Get Token response]`

**Headers:**
- `Content-Type: application/json` (optional)

### **Dengan cURL:**

```bash
# 1. Get token
TOKEN=$(curl -X POST "https://warehouse.foomid.id/get-token" \
  -H "Content-Type: application/json" \
  -d '{"username":"foom","password":"foom"}' | jq -r '.token')

# 2. Use token untuk request vendor
curl -X GET "https://warehouse.foomid.id/authenticity/vendor?marketing_id=FBAS77558981&limit=1&page=1&source=WMS" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json"
```

## ⚠️ Catatan Penting

1. **Token Expiry:**
   - Token memiliki expiry time (lihat `expired_at` di response)
   - Jika token expired, dapatkan token baru

2. **Token Format:**
   - Pastikan format header: `Authorization: Bearer <token>`
   - Jangan lupa spasi setelah "Bearer"

3. **Jika Masih 404:**
   - Kemungkinan data memang tidak ada
   - Coba dengan parameter yang berbeda
   - Atau hubungi developer warehouse (lihat `TEMPLATE_KOMUNIKASI_WAREHOUSE_DEV.md`)

## 🔍 Debugging

Jika masih error setelah menambahkan token:

1. **Cek Token:**
   - Apakah token masih valid? (cek `expired_at`)
   - Apakah format token benar?

2. **Cek Header:**
   - Apakah header `Authorization` sudah ditambahkan?
   - Apakah format `Bearer <token>` sudah benar?

3. **Cek Parameter:**
   - Apakah parameter query sudah benar?
   - Apakah data untuk parameter tersebut ada di database?

4. **Cek Response:**
   - Apakah masih 404?
   - Atau error lain? (401 Unauthorized, 400 Bad Request, dll)

## 📞 Jika Masih Error

Jika masih error setelah menambahkan token, lihat:
- `TEMPLATE_KOMUNIKASI_WAREHOUSE_DEV.md` - Template untuk komunikasi ke developer
- `CARA_GET_MO_DENGAN_POSTMAN.md` - Troubleshooting lengkap

---

**Dibuat:** Quick fix untuk error 404 dengan menambahkan token

