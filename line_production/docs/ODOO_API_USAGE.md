# Odoo API Service - Panduan Penggunaan

## 📋 Ringkasan

Service layer dan script testing untuk integrasi dengan API Odoo ERP. File-file yang dibuat:

1. **`odooService.js`** - Service layer untuk komunikasi dengan API Odoo
2. **`test_odoo_api.js`** - Script testing untuk semua endpoint Odoo API
3. **`config.js`** - Updated dengan konfigurasi Odoo

---

## 🚀 Quick Start

### 1. Konfigurasi

Tambahkan konfigurasi Odoo API URL dan session ID ke environment variable atau `config.js`:

**Via Environment Variable (Recommended):**
```bash
# Windows (PowerShell)
$env:ODOO_API_URL="https://foomx.odoo.com"
$env:ODOO_SESSION_ID="your_session_id_here"

# Linux/Mac
export ODOO_API_URL="https://foomx.odoo.com"
export ODOO_SESSION_ID="your_session_id_here"
```

**Via config.js:**
```javascript
odoo: {
    baseURL: 'https://foomx.odoo.com',
    sessionId: 'your_session_id_here',
    timeout: 30000
}
```

### 2. Testing API

Jalankan script testing:

```bash
npm run test-odoo
```

Atau langsung:

```bash
node test_odoo_api.js
```

---

## 📚 Penggunaan OdooService

### Import Service

```javascript
const OdooService = require('./odooService');
```

### Inisialisasi

```javascript
// Menggunakan konfigurasi default (dari config.js atau env)
const service = new OdooService();

// Atau dengan parameter custom
const service = new OdooService(
    'https://foomx.odoo.com',
    'your_session_id_here'
);
```

### Method yang Tersedia

#### 1. **searchStockPicking(domain, fields, limit, offset)**

Mencari stock.picking dengan filter domain.

```javascript
// Tanpa filter
const pickings = await service.searchStockPicking([], null, 10, 0);

// Dengan filter picking_type_id
const pickings = await service.searchStockPicking(
    [["picking_type_id", "=", 347]], 
    null, 
    10, 
    0
);

// Dengan custom fields
const pickings = await service.searchStockPicking(
    [],
    ["id", "name", "origin", "state"],
    10,
    0
);
```

#### 2. **getStockPickingByType(pickingTypeId, fields, limit, offset)**

Mendapatkan stock.picking berdasarkan picking_type_id.

```javascript
const pickings = await service.getStockPickingByType(347, null, 10, 0);
```

#### 3. **searchStockMove(moveIds, fields)**

Mencari stock.move berdasarkan array of move IDs.

```javascript
const moveIds = [10123, 10124, 10125];
const moves = await service.searchStockMove(moveIds);

// Dengan custom fields
const moves = await service.searchStockMove(
    moveIds,
    ["id", "product_id", "quantity_done", "state"]
);
```

#### 4. **getStockMoveFromPicking(pickingRecords, fields)**

Mendapatkan stock.move dari array of stock.picking records.

```javascript
// Get pickings first
const pickings = await service.searchStockPicking([], null, 10, 0);

// Get moves for those pickings
const result = await service.getStockMoveFromPicking(pickings);

console.log(`Found ${result.pickings.length} pickings`);
console.log(`Found ${result.moves.length} unique moves`);

// Each picking now has a 'moves' array
result.pickings.forEach(picking => {
    console.log(`Picking ${picking.name} has ${picking.moves.length} moves`);
});
```

#### 5. **getStockPickingWithMoves(domain, limit, offset)**

Mendapatkan stock.picking beserta stock.move dalam satu call.

```javascript
// Get pickings with picking_type_id = 347 and their moves
const domain = [["picking_type_id", "=", 347]];
const result = await service.getStockPickingWithMoves(domain, 10, 0);

console.log(`Found ${result.pickings.length} pickings`);
console.log(`Found ${result.moves.length} unique moves`);

// Each picking has moves attached
result.pickings.forEach(picking => {
    console.log(`Picking ${picking.name}:`);
    picking.moves.forEach(move => {
        console.log(`  - Move ${move.id}: ${move.product_id[1]} (Qty: ${move.quantity_done})`);
    });
});
```

#### 6. **callKW(model, method, args, kwargs)**

Generic method untuk memanggil Odoo JSON-RPC API.

```javascript
// Contoh: Call custom model/method
const result = await service.callKW(
    'stock.picking',
    'search_read',
    [],
    {
        domain: [["state", "=", "done"]],
        fields: ["id", "name"],
        limit: 5
    }
);
```

#### 7. **setSessionId(sessionId)**

Set session ID untuk authentication.

```javascript
service.setSessionId('new_session_id_here');
```

#### 8. **testConnection()**

Test koneksi ke API Odoo.

```javascript
const result = await service.testConnection();
if (result.success) {
    console.log('Connection OK!');
} else {
    console.error('Connection failed:', result.message);
}
```

---

## 📝 Contoh Penggunaan Lengkap

### Contoh 1: Get Production Stock Pickings

```javascript
const OdooService = require('./odooService');

async function getProductionPickings() {
    const service = new OdooService();
    
    try {
        // Get pickings with picking_type_id = 347 (PRODUCTION: Store Finished Product)
        const pickings = await service.getStockPickingByType(347, null, 50, 0);
        
        console.log(`Found ${pickings.length} production pickings`);
        
        pickings.forEach(picking => {
            console.log(`\nPicking: ${picking.name}`);
            console.log(`  Origin: ${picking.origin}`);
            console.log(`  State: ${picking.state}`);
            console.log(`  Scheduled: ${picking.scheduled_date}`);
            console.log(`  Done: ${picking.date_done}`);
        });
    } catch (error) {
        console.error('Error:', error);
    }
}

getProductionPickings();
```

### Contoh 2: Get Pickings with Moves

```javascript
const OdooService = require('./odooService');

async function getPickingsWithMoves() {
    const service = new OdooService();
    
    try {
        // Get pickings with picking_type_id = 347 and their moves
        const domain = [["picking_type_id", "=", 347]];
        const result = await service.getStockPickingWithMoves(domain, 10, 0);
        
        console.log(`Found ${result.pickings.length} pickings`);
        console.log(`Found ${result.moves.length} unique moves\n`);
        
        result.pickings.forEach(picking => {
            console.log(`\n${'='.repeat(60)}`);
            console.log(`Picking: ${picking.name}`);
            console.log(`Origin: ${picking.origin}`);
            console.log(`State: ${picking.state}`);
            console.log(`Moves: ${picking.moves.length}`);
            
            picking.moves.forEach(move => {
                const productName = move.product_id ? move.product_id[1] : 'N/A';
                console.log(`  - ${productName}: ${move.quantity_done} ${move.product_uom ? move.product_uom[1] : ''}`);
            });
        });
    } catch (error) {
        console.error('Error:', error);
    }
}

getPickingsWithMoves();
```

### Contoh 3: Get Stock Moves by IDs

```javascript
const OdooService = require('./odooService');

async function getMovesByIds() {
    const service = new OdooService();
    
    try {
        // Get moves by IDs (from move_ids_without_package)
        const moveIds = [2070636, 10123, 10124];
        const moves = await service.searchStockMove(moveIds);
        
        console.log(`Found ${moves.length} moves\n`);
        
        moves.forEach(move => {
            const productName = move.product_id ? move.product_id[1] : 'N/A';
            console.log(`Move ID: ${move.id}`);
            console.log(`  Product: ${productName}`);
            console.log(`  Quantity: ${move.quantity_done} ${move.product_uom ? move.product_uom[1] : ''}`);
            console.log(`  State: ${move.state}`);
            console.log('');
        });
    } catch (error) {
        console.error('Error:', error);
    }
}

getMovesByIds();
```

---

## 🔧 Konfigurasi Domain Filter

Odoo menggunakan domain filter untuk query data. Berikut beberapa contoh:

```javascript
// Filter by picking_type_id
[["picking_type_id", "=", 347]]

// Filter by state
[["state", "=", "done"]]

// Filter by date range
[["date_done", ">=", "2025-01-01"], ["date_done", "<=", "2025-12-31"]]

// Multiple conditions (AND)
[["picking_type_id", "=", 347], ["state", "=", "done"]]

// OR condition
["|", ["picking_type_id", "=", 347], ["picking_type_id", "=", 333]]

// Complex filter
[
    "&",
    ["picking_type_id", "=", 347],
    "|",
    ["state", "=", "done"],
    ["state", "=", "assigned"]
]
```

---

## ⚠️ Catatan Penting

1. **Session ID**: Odoo API memerlukan session ID untuk authentication. Dapatkan session ID dari cookie browser setelah login ke Odoo.

2. **Rate Limiting**: Odoo mungkin memiliki rate limiting. Gunakan delay antara requests jika melakukan banyak calls.

3. **Error Handling**: Selalu wrap API calls dalam try-catch untuk handle errors dengan baik.

4. **Pagination**: Gunakan `limit` dan `offset` untuk pagination jika data banyak.

5. **Fields**: Spesifikasikan fields yang diperlukan untuk mengurangi response size.

---

## 🐛 Troubleshooting

### Error: "Invalid session"
- Pastikan session ID masih valid
- Session ID mungkin expired, perlu login ulang

### Error: "Access denied"
- Pastikan user memiliki permission untuk model yang diakses
- Check user role di Odoo

### Error: "Request timeout"
- Increase timeout di config
- Check network connection
- Odoo server mungkin sedang overload

### No data returned
- Check domain filter
- Pastikan data memang ada di Odoo
- Check user permissions

---

## 📖 Referensi

- [Odoo JSON-RPC API Documentation](https://www.odoo.com/documentation/16.0/developer/reference/backend/orm.html)
- [Odoo Domain Syntax](https://www.odoo.com/documentation/16.0/developer/reference/backend/orm.html#domain)


