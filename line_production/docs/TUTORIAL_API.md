# Tutorial Lengkap: Menggunakan Warehouse API dan Odoo API

## 📚 Daftar Isi

1. [Persiapan](#1-persiapan)
2. [Tutorial Warehouse API](#2-tutorial-warehouse-api)
3. [Tutorial Odoo API](#3-tutorial-odoo-api)
4. [Contoh Penggunaan Bersama](#4-contoh-penggunaan-bersama)
5. [Troubleshooting](#5-troubleshooting)

---

## 1. Persiapan

### 1.1 Install Dependencies

Pastikan semua dependencies sudah terinstall:

```bash
cd line_production
npm install
```

### 1.2 Setup Environment Variables

Buat file `.env` atau set environment variables:

**Windows PowerShell:**
```powershell
# Warehouse API
$env:WAREHOUSE_API_URL="http://warehouse-api.example.com"
$env:WAREHOUSE_USERNAME="foom"
$env:WAREHOUSE_PASSWORD="foom"

# Odoo API
$env:ODOO_API_URL="https://foomx.odoo.com"
$env:ODOO_SESSION_ID="your_session_id_here"
```

**Linux/Mac:**
```bash
# Warehouse API
export WAREHOUSE_API_URL="http://warehouse-api.example.com"
export WAREHOUSE_USERNAME="foom"
export WAREHOUSE_PASSWORD="foom"

# Odoo API
export ODOO_API_URL="https://foomx.odoo.com"
export ODOO_SESSION_ID="your_session_id_here"
```

**Atau edit `config.js` langsung:**
```javascript
warehouse: {
    baseURL: 'http://warehouse-api.example.com',
    username: 'foom',
    password: 'foom'
},
odoo: {
    baseURL: 'https://foomx.odoo.com',
    sessionId: 'your_session_id_here'
}
```

### 1.3 Cara Mendapatkan Session ID Odoo

1. Login ke Odoo: `https://foomx.odoo.com`
2. Buka Developer Tools (F12)
3. Buka tab **Application** → **Cookies**
4. Cari cookie `session_id`
5. Copy value-nya

---

## 2. Tutorial Warehouse API

### 2.1 Import Service

```javascript
const WarehouseService = require('./warehouseService');
```

### 2.2 Inisialisasi Service

```javascript
// Menggunakan config default (dari config.js atau env)
const warehouseService = new WarehouseService();

// Atau dengan parameter custom
const warehouseService = new WarehouseService(
    'http://warehouse-api.example.com',
    'username',
    'password'
);
```

### 2.3 Test Koneksi

```javascript
async function testConnection() {
    try {
        const result = await warehouseService.testConnection();
        if (result.success) {
            console.log('✅ Warehouse API connected!');
        } else {
            console.error('❌ Connection failed:', result.message);
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

testConnection();
```

### 2.4 Get Authentication Token

```javascript
async function getToken() {
    try {
        const token = await warehouseService.getToken();
        console.log('Token:', token);
        return token;
    } catch (error) {
        console.error('Error getting token:', error);
    }
}

getToken();
```

### 2.5 Query Vendor by Marketing ID

**Contoh 1: Basic Query**
```javascript
async function getVendorByMarketingId() {
    try {
        const marketingId = 'FBAS77558981';
        const result = await warehouseService.getVendorByMarketingId(
            marketingId,
            1,  // limit
            1,  // page
            'WMS' // source
        );
        
        console.log('Result:', JSON.stringify(result, null, 2));
        
        if (result.success && result.data && result.data.length > 0) {
            const vendor = result.data[0];
            console.log('\nVendor Info:');
            console.log('  Marketing ID:', vendor.marketing_id || vendor.marketing_code);
            console.log('  Authenticity:', vendor.authenticity || vendor.authenticity_code);
            console.log('  Vendor Name:', vendor.vendor_name || vendor.nama_vendor);
            console.log('  Serial:', vendor.serial);
            console.log('  Delivery Date:', vendor.delivery_date || vendor.tanggal_kirim);
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

getVendorByMarketingId();
```

**Contoh 2: Dengan Error Handling**
```javascript
async function getVendorByMarketingIdSafe(marketingId) {
    try {
        if (!marketingId) {
            throw new Error('Marketing ID is required');
        }
        
        const result = await warehouseService.getVendorByMarketingId(marketingId);
        
        if (!result.success) {
            throw new Error(result.message || 'Failed to get vendor data');
        }
        
        if (!result.data || result.data.length === 0) {
            console.log('⚠️ No vendor found for marketing ID:', marketingId);
            return null;
        }
        
        return result.data[0];
    } catch (error) {
        console.error('❌ Error getting vendor:', error.message);
        return null;
    }
}

// Usage
const vendor = await getVendorByMarketingIdSafe('FBAS77558981');
if (vendor) {
    console.log('Vendor found:', vendor);
}
```

### 2.6 Query Vendor by Serial Number

```javascript
async function getVendorBySerial() {
    try {
        const serial = '1300300624';
        const result = await warehouseService.getVendorBySerial(serial, 1, 1);
        
        console.log('Result:', JSON.stringify(result, null, 2));
        
        if (result.success && result.data && result.data.length > 0) {
            const vendor = result.data[0];
            console.log('\nVendor by Serial:');
            console.log('  Serial:', vendor.serial);
            console.log('  Marketing ID:', vendor.marketing_id);
            console.log('  Authenticity:', vendor.authenticity);
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

getVendorBySerial();
```

### 2.7 Query Vendor by Delivery Date

```javascript
async function getVendorByDeliveryDate() {
    try {
        const deliveryDate = '2023-05-20'; // Format: YYYY-MM-DD
        const result = await warehouseService.getVendorByDeliveryDate(
            deliveryDate,
            10, // limit
            1   // page
        );
        
        console.log(`Found ${result.data?.length || 0} vendors for date ${deliveryDate}`);
        
        if (result.data && result.data.length > 0) {
            result.data.forEach((vendor, index) => {
                console.log(`\nVendor ${index + 1}:`);
                console.log('  Marketing ID:', vendor.marketing_id);
                console.log('  Authenticity:', vendor.authenticity);
                console.log('  Vendor Name:', vendor.vendor_name);
            });
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

getVendorByDeliveryDate();
```

### 2.8 Query Repacking Data

```javascript
async function getRepackingData() {
    try {
        const authenticityId = '01024585539';
        const result = await warehouseService.getRepackingByAuthenticityId(
            authenticityId,
            'CRM' // source
        );
        
        console.log('Repacking Result:', JSON.stringify(result, null, 2));
    } catch (error) {
        console.error('Error:', error);
    }
}

getRepackingData();
```

### 2.9 Contoh Lengkap: Validasi Authenticity

```javascript
async function validateAuthenticity(marketingId, authenticityCode) {
    try {
        console.log(`\n🔍 Validating authenticity for Marketing ID: ${marketingId}`);
        
        // 1. Get vendor data
        const vendor = await warehouseService.getVendorByMarketingId(marketingId);
        
        if (!vendor.success || !vendor.data || vendor.data.length === 0) {
            console.log('❌ Vendor not found');
            return { valid: false, reason: 'Vendor not found' };
        }
        
        const vendorData = vendor.data[0];
        const startCode = vendorData.roll_start_code || vendorData.authenticity;
        const endCode = vendorData.roll_end_code || startCode + 1000;
        
        // 2. Check if authenticity code is in range
        if (authenticityCode >= startCode && authenticityCode <= endCode) {
            console.log('✅ Authenticity code is valid!');
            console.log(`   Range: ${startCode} - ${endCode}`);
            console.log(`   Code: ${authenticityCode}`);
            return {
                valid: true,
                vendor: vendorData,
                range: { start: startCode, end: endCode }
            };
        } else {
            console.log('❌ Authenticity code is out of range');
            console.log(`   Expected range: ${startCode} - ${endCode}`);
            console.log(`   Provided code: ${authenticityCode}`);
            return {
                valid: false,
                reason: 'Code out of range',
                range: { start: startCode, end: endCode }
            };
        }
    } catch (error) {
        console.error('❌ Error validating authenticity:', error);
        return { valid: false, reason: error.message };
    }
}

// Usage
const result = await validateAuthenticity('FBAS77558981', 1000001);
console.log('Validation result:', result);
```

---

## 3. Tutorial Odoo API

### 3.1 Import Service

```javascript
const OdooService = require('./odooService');
```

### 3.2 Inisialisasi Service

```javascript
// Menggunakan config default
const odooService = new OdooService();

// Atau dengan parameter custom
const odooService = new OdooService(
    'https://foomx.odoo.com',
    'your_session_id_here'
);
```

### 3.3 Test Koneksi

```javascript
async function testOdooConnection() {
    try {
        const result = await odooService.testConnection();
        if (result.success) {
            console.log('✅ Odoo API connected!');
            console.log('   Has Session:', result.hasSession ? 'Yes' : 'No');
        } else {
            console.error('❌ Connection failed:', result.message);
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

testOdooConnection();
```

### 3.4 Search Stock Picking (Basic)

```javascript
async function searchStockPicking() {
    try {
        // Search tanpa filter
        const pickings = await odooService.searchStockPicking([], null, 10, 0);
        
        console.log(`Found ${pickings.length} pickings\n`);
        
        pickings.forEach((picking, index) => {
            console.log(`Picking ${index + 1}:`);
            console.log('  ID:', picking.id);
            console.log('  Name:', picking.name);
            console.log('  Origin:', picking.origin);
            console.log('  State:', picking.state);
            console.log('  Scheduled Date:', picking.scheduled_date);
            console.log('  Date Done:', picking.date_done);
            console.log('');
        });
    } catch (error) {
        console.error('Error:', error);
    }
}

searchStockPicking();
```

### 3.5 Get Stock Picking by Type

```javascript
async function getProductionPickings() {
    try {
        // picking_type_id = 347 adalah "PRODUCTION: Store Finished Product"
        const pickings = await odooService.getStockPickingByType(347, null, 10, 0);
        
        console.log(`Found ${pickings.length} production pickings\n`);
        
        pickings.forEach(picking => {
            console.log(`${picking.name} (${picking.origin})`);
            console.log(`  State: ${picking.state}`);
            console.log(`  From: ${picking.location_id[1]}`);
            console.log(`  To: ${picking.location_dest_id[1]}`);
            console.log(`  Moves: ${picking.move_ids_without_package?.length || 0}`);
            console.log('');
        });
    } catch (error) {
        console.error('Error:', error);
    }
}

getProductionPickings();
```

### 3.6 Search Stock Move by IDs

```javascript
async function getStockMoves() {
    try {
        // Get move IDs dari picking terlebih dahulu
        const pickings = await odooService.searchStockPicking([], null, 1, 0);
        
        if (pickings.length === 0) {
            console.log('No pickings found');
            return;
        }
        
        const firstPicking = pickings[0];
        const moveIds = firstPicking.move_ids_without_package || [];
        
        if (moveIds.length === 0) {
            console.log('No moves found in picking');
            return;
        }
        
        console.log(`Getting moves for picking: ${firstPicking.name}`);
        console.log(`Move IDs: ${moveIds.join(', ')}\n`);
        
        // Get stock moves
        const moves = await odooService.searchStockMove(moveIds);
        
        console.log(`Found ${moves.length} moves\n`);
        
        moves.forEach(move => {
            const productName = move.product_id ? move.product_id[1] : 'N/A';
            const uom = move.product_uom ? move.product_uom[1] : '';
            
            console.log(`Move ID: ${move.id}`);
            console.log(`  Product: ${productName}`);
            console.log(`  Quantity: ${move.quantity_done} ${uom}`);
            console.log(`  State: ${move.state}`);
            console.log('');
        });
    } catch (error) {
        console.error('Error:', error);
    }
}

getStockMoves();
```

### 3.7 Get Stock Picking with Moves (Combined)

```javascript
async function getPickingsWithMoves() {
    try {
        // Get pickings dengan picking_type_id = 347 dan moves-nya
        const domain = [["picking_type_id", "=", 347]];
        const result = await odooService.getStockPickingWithMoves(domain, 5, 0);
        
        console.log(`Found ${result.pickings.length} pickings`);
        console.log(`Found ${result.moves.length} unique moves\n`);
        
        result.pickings.forEach(picking => {
            console.log(`${'='.repeat(60)}`);
            console.log(`Picking: ${picking.name}`);
            console.log(`Origin: ${picking.origin}`);
            console.log(`State: ${picking.state}`);
            console.log(`Date Done: ${picking.date_done}`);
            console.log(`Moves: ${picking.moves.length}`);
            
            if (picking.moves && picking.moves.length > 0) {
                console.log('\n  Moves:');
                picking.moves.forEach(move => {
                    const productName = move.product_id ? move.product_id[1] : 'N/A';
                    console.log(`    - ${productName}: ${move.quantity_done} ${move.product_uom ? move.product_uom[1] : ''}`);
                });
            }
            console.log('');
        });
    } catch (error) {
        console.error('Error:', error);
    }
}

getPickingsWithMoves();
```

### 3.8 Filter Stock Picking dengan Domain

```javascript
async function filterPickings() {
    try {
        // Filter: picking_type_id = 347 AND state = "done"
        const domain = [
            ["picking_type_id", "=", 347],
            ["state", "=", "done"]
        ];
        
        const pickings = await odooService.searchStockPicking(domain, null, 10, 0);
        
        console.log(`Found ${pickings.length} completed production pickings\n`);
        
        // Filter by date range
        const dateDomain = [
            ["picking_type_id", "=", 347],
            ["date_done", ">=", "2025-01-01"],
            ["date_done", "<=", "2025-12-31"]
        ];
        
        const datePickings = await odooService.searchStockPicking(dateDomain, null, 10, 0);
        console.log(`Found ${datePickings.length} pickings in date range\n`);
    } catch (error) {
        console.error('Error:', error);
    }
}

filterPickings();
```

### 3.9 Contoh Lengkap: Track Production by MO

```javascript
async function trackProductionByMO(moNumber) {
    try {
        console.log(`\n🔍 Tracking production for MO: ${moNumber}`);
        
        // 1. Search picking by origin (MO number)
        const domain = [["origin", "=", moNumber]];
        const pickings = await odooService.searchStockPicking(domain, null, 10, 0);
        
        if (pickings.length === 0) {
            console.log('❌ No pickings found for MO:', moNumber);
            return null;
        }
        
        console.log(`✅ Found ${pickings.length} picking(s)\n`);
        
        // 2. Get moves for each picking
        const result = await odooService.getStockMoveFromPicking(pickings);
        
        // 3. Display summary
        result.pickings.forEach((picking, index) => {
            console.log(`${'='.repeat(60)}`);
            console.log(`Picking ${index + 1}: ${picking.name}`);
            console.log(`  State: ${picking.state}`);
            console.log(`  Scheduled: ${picking.scheduled_date}`);
            console.log(`  Done: ${picking.date_done || 'Not done'}`);
            console.log(`  Location: ${picking.location_id[1]} → ${picking.location_dest_id[1]}`);
            console.log(`  Moves: ${picking.moves.length}`);
            
            if (picking.moves.length > 0) {
                console.log('\n  Products:');
                picking.moves.forEach(move => {
                    const productName = move.product_id ? move.product_id[1] : 'N/A';
                    const qty = move.quantity_done || move.product_uom_qty || 0;
                    const uom = move.product_uom ? move.product_uom[1] : '';
                    console.log(`    - ${productName}: ${qty} ${uom}`);
                });
            }
            console.log('');
        });
        
        return result;
    } catch (error) {
        console.error('❌ Error tracking production:', error);
        return null;
    }
}

// Usage
const result = await trackProductionByMO('PROD/MO/19131');
```

---

## 4. Contoh Penggunaan Bersama

### 4.1 Validasi Authenticity dan Track Produksi

```javascript
const WarehouseService = require('./warehouseService');
const OdooService = require('./odooService');

async function validateAndTrack(marketingId, moNumber) {
    const warehouseService = new WarehouseService();
    const odooService = new OdooService();
    
    try {
        console.log('\n' + '='.repeat(60));
        console.log('VALIDATION & TRACKING WORKFLOW');
        console.log('='.repeat(60));
        
        // Step 1: Validasi authenticity dari Warehouse API
        console.log('\n📦 Step 1: Validating authenticity...');
        const vendor = await warehouseService.getVendorByMarketingId(marketingId);
        
        if (!vendor.success || !vendor.data || vendor.data.length === 0) {
            console.log('❌ Vendor validation failed');
            return;
        }
        
        const vendorData = vendor.data[0];
        console.log('✅ Vendor validated:');
        console.log('   Marketing ID:', vendorData.marketing_id);
        console.log('   Vendor Name:', vendorData.vendor_name);
        console.log('   Authenticity Range:', 
            vendorData.roll_start_code, '-', vendorData.roll_end_code);
        
        // Step 2: Track produksi dari Odoo API
        console.log('\n🏭 Step 2: Tracking production...');
        const domain = [["origin", "=", moNumber]];
        const pickings = await odooService.searchStockPicking(domain, null, 10, 0);
        
        if (pickings.length === 0) {
            console.log('❌ No production found for MO:', moNumber);
            return;
        }
        
        console.log(`✅ Found ${pickings.length} picking(s):`);
        pickings.forEach(picking => {
            console.log(`   - ${picking.name} (${picking.state})`);
        });
        
        // Step 3: Get detailed moves
        console.log('\n📊 Step 3: Getting production details...');
        const result = await odooService.getStockMoveFromPicking(pickings);
        
        console.log(`✅ Production details:`);
        console.log(`   Total Moves: ${result.moves.length}`);
        
        result.pickings.forEach(picking => {
            console.log(`\n   Picking: ${picking.name}`);
            picking.moves.forEach(move => {
                const productName = move.product_id ? move.product_id[1] : 'N/A';
                console.log(`     - ${productName}: ${move.quantity_done}`);
            });
        });
        
        console.log('\n✅ Workflow completed successfully!');
        
    } catch (error) {
        console.error('❌ Error in workflow:', error);
    }
}

// Usage
validateAndTrack('FBAS77558981', 'PROD/MO/19131');
```

### 4.2 Batch Processing

```javascript
async function batchProcess(marketingIds, moNumbers) {
    const warehouseService = new WarehouseService();
    const odooService = new OdooService();
    
    const results = [];
    
    for (let i = 0; i < marketingIds.length; i++) {
        const marketingId = marketingIds[i];
        const moNumber = moNumbers[i];
        
        try {
            console.log(`\nProcessing ${i + 1}/${marketingIds.length}: ${marketingId}`);
            
            // Validate vendor
            const vendor = await warehouseService.getVendorByMarketingId(marketingId);
            
            // Track production
            const domain = [["origin", "=", moNumber]];
            const pickings = await odooService.searchStockPicking(domain, null, 10, 0);
            
            results.push({
                marketingId,
                moNumber,
                vendorValid: vendor.success && vendor.data && vendor.data.length > 0,
                pickingsFound: pickings.length
            });
            
            // Delay untuk avoid rate limiting
            await new Promise(resolve => setTimeout(resolve, 500));
            
        } catch (error) {
            console.error(`Error processing ${marketingId}:`, error);
            results.push({
                marketingId,
                moNumber,
                error: error.message
            });
        }
    }
    
    // Summary
    console.log('\n' + '='.repeat(60));
    console.log('BATCH PROCESSING SUMMARY');
    console.log('='.repeat(60));
    results.forEach(result => {
        console.log(`${result.marketingId}: ${result.vendorValid ? '✅' : '❌'} Vendor, ${result.pickingsFound || 0} Pickings`);
    });
    
    return results;
}

// Usage
const marketingIds = ['FBAS77558981', 'FBAS77558982'];
const moNumbers = ['PROD/MO/19131', 'PROD/MO/19132'];
await batchProcess(marketingIds, moNumbers);
```

---

## 5. Troubleshooting

### 5.1 Warehouse API Issues

**Problem: Token expired**
```javascript
// Solution: Get new token
const token = await warehouseService.getToken();
```

**Problem: Connection timeout**
```javascript
// Solution: Increase timeout in config
warehouse: {
    timeout: 60000 // 60 seconds
}
```

**Problem: No data returned**
```javascript
// Check if data exists
const result = await warehouseService.getVendorByMarketingId('FBAS77558981');
if (!result.data || result.data.length === 0) {
    console.log('No data found - check marketing ID');
}
```

### 5.2 Odoo API Issues

**Problem: Invalid session**
```javascript
// Solution: Get new session ID from browser
// Login to Odoo → F12 → Application → Cookies → session_id
odooService.setSessionId('new_session_id');
```

**Problem: Access denied**
```javascript
// Check user permissions in Odoo
// Make sure user has access to stock.picking and stock.move models
```

**Problem: No data returned**
```javascript
// Check domain filter
const domain = [["picking_type_id", "=", 347]];
const pickings = await odooService.searchStockPicking(domain);
console.log('Found:', pickings.length);
```

### 5.3 Common Errors

**Error: "ECONNREFUSED"**
- Check if API URL is correct
- Check if server is running
- Check firewall/network

**Error: "Request timeout"**
- Increase timeout value
- Check network connection
- Server might be overloaded

**Error: "Invalid JSON response"**
- Check API endpoint
- Check authentication
- Check request format

---

## 📝 Latihan

### Latihan 1: Validasi Authenticity
Buat script yang:
1. Menerima marketing ID dari input
2. Validasi authenticity code dari Warehouse API
3. Tampilkan informasi vendor

### Latihan 2: Track Production
Buat script yang:
1. Menerima MO number dari input
2. Query stock picking dari Odoo API
3. Tampilkan detail produksi dengan moves

### Latihan 3: Integrated Workflow
Buat script yang:
1. Validasi authenticity dari Warehouse API
2. Track produksi dari Odoo API
3. Generate report dalam format JSON

---

## 🎯 Next Steps

1. ✅ Test koneksi ke kedua API
2. ✅ Coba semua contoh di atas
3. ✅ Buat script custom sesuai kebutuhan
4. ✅ Integrasikan dengan aplikasi utama

---

## 📚 Referensi

- **Warehouse API**: `WAREHOUSE_API_USAGE.md`
- **Odoo API**: `ODOO_API_USAGE.md`
- **Perbandingan**: `API_COMPARISON.md`
- **Test Scripts**: 
  - `test_warehouse_api.js`
  - `test_odoo_api.js`


