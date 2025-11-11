# Warehouse API Service - Panduan Penggunaan

## 📋 Ringkasan

Service layer dan script testing untuk integrasi dengan API Warehouse/WMS. File-file yang dibuat:

1. **`warehouseService.js`** - Service layer untuk komunikasi dengan API warehouse
2. **`test_warehouse_api.js`** - Script testing untuk semua endpoint warehouse API
3. **`config.js`** - Updated dengan konfigurasi warehouse

---

## 🚀 Quick Start

### 1. Konfigurasi

Tambahkan konfigurasi warehouse API URL ke environment variable atau `config.js`:

**Via Environment Variable (Recommended):**
```bash
# Windows (PowerShell)
$env:WAREHOUSE_API_URL="http://warehouse-api.example.com"
$env:WAREHOUSE_USERNAME="foom"
$env:WAREHOUSE_PASSWORD="foom"

# Linux/Mac
export WAREHOUSE_API_URL="http://warehouse-api.example.com"
export WAREHOUSE_USERNAME="foom"
export WAREHOUSE_PASSWORD="foom"
```

**Via config.js:**
```javascript
warehouse: {
    baseURL: 'http://warehouse-api.example.com',
    username: 'foom',
    password: 'foom',
    timeout: 30000
}
```

### 2. Testing API

Jalankan script testing:

```bash
npm run test-warehouse
```

Atau langsung:

```bash
node test_warehouse_api.js
```

---

## 📚 Penggunaan WarehouseService

### Import Service

```javascript
const WarehouseService = require('./warehouseService');
```

### Inisialisasi

```javascript
// Menggunakan konfigurasi default (dari config.js atau env)
const service = new WarehouseService();

// Atau dengan parameter custom
const service = new WarehouseService(
    'http://warehouse-api.example.com',
    'username',
    'password'
);
```

### Method yang Tersedia

#### 1. **getToken(username, password)**

Mendapatkan authentication token.

```javascript
try {
    const token = await service.getToken();
    console.log('Token:', token);
} catch (error) {
    console.error('Error:', error);
}
```

#### 2. **getVendorByMarketingId(marketingId, limit, page, source)**

Query vendor berdasarkan marketing ID.

```javascript
try {
    const result = await service.getVendorByMarketingId('FBAS77558981', 10, 1, 'WMS');
    console.log('Data:', result.data);
    console.log('Pagination:', result.pagination);
} catch (error) {
    console.error('Error:', error);
}
```

#### 3. **getVendorBySerial(serial, limit, page)**

Query vendor berdasarkan serial number.

```javascript
try {
    const result = await service.getVendorBySerial('1300300624', 10, 1);
    console.log('Data:', result.data);
} catch (error) {
    console.error('Error:', error);
}
```

#### 4. **getVendorByDeliveryDate(deliveryDate, limit, page)**

Query vendor berdasarkan tanggal pengiriman.

```javascript
try {
    const result = await service.getVendorByDeliveryDate('2023-05-20', 10, 1);
    console.log('Data:', result.data);
} catch (error) {
    console.error('Error:', error);
}
```

#### 5. **getRepackingByAuthenticityId(authenticityId, source)**

Query repacking berdasarkan authenticity ID (memerlukan token).

```javascript
try {
    const result = await service.getRepackingByAuthenticityId('01024585539', 'CRM');
    console.log('Repacking data:', result.data);
} catch (error) {
    console.error('Error:', error);
}
```

#### 6. **testConnection()**

Test koneksi ke API warehouse.

```javascript
try {
    const result = await service.testConnection();
    if (result.success) {
        console.log('Connection OK!');
    } else {
        console.error('Connection failed:', result.message);
    }
} catch (error) {
    console.error('Error:', error);
}
```

---

## 💡 Contoh Penggunaan Lengkap

### Contoh 1: Validasi Marketing Code

```javascript
const WarehouseService = require('./warehouseService');

async function validateMarketingCode(marketingCode) {
    const service = new WarehouseService();
    
    try {
        const result = await service.getVendorByMarketingId(marketingCode);
        
        if (result.success && result.data && result.data.length > 0) {
            const vendor = result.data[0];
            console.log('Vendor found:', vendor.nama_vendor);
            console.log('Roll:', vendor.roll);
            console.log('Delivery Date:', vendor.tanggal_kirim);
            return vendor;
        } else {
            console.log('Marketing code not found');
            return null;
        }
    } catch (error) {
        console.error('Validation error:', error);
        return null;
    }
}

// Usage
validateMarketingCode('FBAS77558981');
```

### Contoh 2: Sync Data dari Warehouse

```javascript
const WarehouseService = require('./warehouseService');
const postgresql = require('./postgresql');

async function syncVendorDataFromWarehouse(deliveryDate) {
    const service = new WarehouseService();
    await postgresql.connect();
    
    try {
        let page = 1;
        let hasMore = true;
        let totalSynced = 0;
        
        while (hasMore) {
            const result = await service.getVendorByDeliveryDate(deliveryDate, 100, page);
            
            if (result.success && result.data && result.data.length > 0) {
                // Insert ke database lokal
                for (const vendor of result.data) {
                    await postgresql.query(
                        `INSERT INTO master_vendor 
                         (roll, authenticity_code, marketing_code, tanggal_kirim, nama_vendor)
                         VALUES ($1, $2, $3, $4, $5)
                         ON CONFLICT DO NOTHING`,
                        [
                            vendor.roll,
                            vendor.authenticity_code,
                            vendor.marketing_code,
                            vendor.tanggal_kirim,
                            vendor.nama_vendor
                        ]
                    );
                    totalSynced++;
                }
                
                // Check jika ada halaman berikutnya
                const pagination = result.pagination;
                hasMore = pagination && pagination.has_next;
                page++;
            } else {
                hasMore = false;
            }
        }
        
        console.log(`Synced ${totalSynced} records`);
        return totalSynced;
    } catch (error) {
        console.error('Sync error:', error);
        throw error;
    }
}

// Usage
syncVendorDataFromWarehouse('2023-05-20');
```

### Contoh 3: Check Repacking Status

```javascript
const WarehouseService = require('./warehouseService');

async function checkRepackingStatus(authenticityId) {
    const service = new WarehouseService();
    
    try {
        const result = await service.getRepackingByAuthenticityId(authenticityId);
        
        if (result.success && result.data) {
            const repacking = result.data;
            console.log('Repacking ID:', repacking.repacking_id);
            console.log('Status:', repacking.status);
            console.log('Original:', repacking.original_authenticity);
            console.log('New:', repacking.new_authenticity);
            return repacking;
        } else {
            console.log('No repacking found');
            return null;
        }
    } catch (error) {
        if (error.status === 404) {
            console.log('Repacking not found');
        } else {
            console.error('Error:', error);
        }
        return null;
    }
}

// Usage
checkRepackingStatus('01024585539');
```

---

## 🧪 Testing

### Menjalankan Test

```bash
npm run test-warehouse
```

### Test yang Dilakukan

1. **Connection Test** - Test koneksi ke API warehouse
2. **Get Token** - Test mendapatkan authentication token
3. **Vendor by Marketing ID** - Test query vendor by marketing ID
4. **Vendor by Serial** - Test query vendor by serial
5. **Vendor by Delivery Date** - Test query vendor by delivery date
6. **Repacking by Authenticity ID** - Test query repacking (requires token)

### Output Test

Test script akan menampilkan:
- ✅ Status setiap test (PASS/FAIL)
- 📊 Response data dari API
- ❌ Error messages jika ada
- 📈 Summary hasil semua test

---

## 🔧 Error Handling

Service ini menangani berbagai jenis error:

### Connection Error

```javascript
{
    status: 0,
    error: 'Request timeout',
    code: 'ETIMEDOUT'
}
```

### HTTP Error

```javascript
{
    status: 404,
    error: 'Not Found',
    data: { ... }
}
```

### API Error

```javascript
{
    status: 400,
    error: 'Bad Request',
    data: {
        success: false,
        message: 'Invalid parameter'
    }
}
```

### Contoh Error Handling

```javascript
try {
    const result = await service.getVendorByMarketingId('FBAS77558981');
} catch (error) {
    if (error.status === 0) {
        console.error('Connection error:', error.error);
    } else if (error.status === 401) {
        console.error('Authentication failed');
    } else if (error.status === 404) {
        console.error('Data not found');
    } else {
        console.error('API error:', error.error);
    }
}
```

---

## ⚙️ Konfigurasi

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `WAREHOUSE_API_URL` | Base URL warehouse API | - |
| `WAREHOUSE_USERNAME` | Username untuk authentication | `foom` |
| `WAREHOUSE_PASSWORD` | Password untuk authentication | `foom` |
| `WAREHOUSE_TIMEOUT` | Request timeout (ms) | `30000` |

### Config.js

```javascript
warehouse: {
    baseURL: process.env.WAREHOUSE_API_URL || '',
    username: process.env.WAREHOUSE_USERNAME || 'foom',
    password: process.env.WAREHOUSE_PASSWORD || 'foom',
    timeout: parseInt(process.env.WAREHOUSE_TIMEOUT) || 30000
}
```

---

## 📝 Catatan Penting

1. **Token Management**
   - Token akan di-cache secara otomatis
   - Token akan di-refresh jika expired
   - Token diperlukan untuk endpoint repacking

2. **Pagination**
   - Semua endpoint vendor mendukung pagination
   - Default limit: 1, default page: 1
   - Response selalu menyertakan informasi pagination

3. **Timeout**
   - Default timeout: 30 detik
   - Dapat diubah via config atau environment variable

4. **Error Handling**
   - Semua method mengembalikan Promise
   - Error akan di-throw sebagai exception
   - Selalu gunakan try-catch untuk error handling

---

## 🔗 Integrasi dengan Server

Untuk mengintegrasikan dengan `server.js`, tambahkan endpoint baru:

```javascript
const WarehouseService = require('./warehouseService');

// Initialize service
const warehouseService = new WarehouseService();

// Endpoint untuk validasi marketing code
app.get('/api/warehouse/validate-marketing', async (req, res) => {
    try {
        const { marketing_id } = req.query;
        if (!marketing_id) {
            return res.status(400).json({
                success: false,
                error: 'marketing_id is required'
            });
        }
        
        const result = await warehouseService.getVendorByMarketingId(marketing_id);
        res.json(result);
    } catch (error) {
        res.status(error.status || 500).json({
            success: false,
            error: error.error || error.message
        });
    }
});
```

---

## 📚 Referensi

- [Analisis API Authenticity](./ANALISIS_API_AUTHENTICITY.md) - Dokumentasi lengkap API warehouse
- [Postman Collection](./API%20Authenticity.postman_collection.json) - Collection untuk testing manual

---

**Dibuat:** Service layer dan testing script untuk integrasi Warehouse API



