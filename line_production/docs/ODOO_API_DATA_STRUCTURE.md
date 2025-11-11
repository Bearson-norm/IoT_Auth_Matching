# Odoo API - Struktur Data dan Format Response

## 📋 Ringkasan

Dokumentasi ini menjelaskan **data apa saja yang bisa diambil dari Odoo API** dan **seperti apa bentuk/formatnya**.

---

## 🔧 Format API Request & Response

### Request Format (JSON-RPC 2.0)

Odoo menggunakan **JSON-RPC 2.0** untuk komunikasi API:

```json
{
  "jsonrpc": "2.0",
  "method": "call",
  "params": {
    "model": "stock.picking",
    "method": "search_read",
    "args": [],
    "kwargs": {
      "domain": [["picking_type_id", "=", 347]],
      "fields": ["id", "name", "origin", "state"],
      "limit": 10,
      "offset": 0
    }
  }
}
```

### Response Format

```json
{
  "jsonrpc": "2.0",
  "id": null,
  "result": [
    {
      "id": 660465,
      "name": "PROD/SFP/18144",
      "origin": "PROD/MO/19131",
      "state": "done"
    }
  ]
}
```

---

## 📦 Model-Model yang Bisa Diakses

### 1. **stock.picking** (Stock Picking / Transfer)

Model untuk **stock transfer/picking** - perpindahan stock dari satu lokasi ke lokasi lain.

#### Field-Field yang Tersedia

| Field | Tipe | Deskripsi | Contoh |
|-------|------|-----------|--------|
| `id` | Integer | ID unik picking | `660465` |
| `name` | String | Nomor picking | `"PROD/SFP/18144"` |
| `origin` | String | Referensi asal (biasanya MO number) | `"PROD/MO/19131"` |
| `partner_id` | Many2one | Partner/Customer | `[123, "PT ABC"]` |
| `scheduled_date` | Datetime | Tanggal jadwal | `"2025-01-15 10:30:00"` |
| `date_done` | Datetime | Tanggal selesai | `"2025-01-15 14:20:00"` |
| `picking_type_id` | Many2one | Tipe picking | `[347, "PRODUCTION: Store Finished Product"]` |
| `location_id` | Many2one | Lokasi asal | `[593, "PROD/QC"]` |
| `location_dest_id` | Many2one | Lokasi tujuan | `[579, "FGCKP/Stock"]` |
| `state` | Selection | Status picking | `"done"`, `"assigned"`, `"draft"` |
| `create_date` | Datetime | Tanggal dibuat | `"2025-01-15 08:00:00"` |
| `move_ids_without_package` | One2many | Array of move IDs | `[2070636, 2070637]` |

#### Contoh Response Lengkap

```json
{
  "id": 660465,
  "name": "PROD/SFP/18144",
  "origin": "PROD/MO/19131",
  "partner_id": [123, "PT ABC Company"],
  "scheduled_date": "2025-01-15 10:30:00",
  "date_done": "2025-01-15 14:20:00",
  "picking_type_id": [347, "PRODUCTION: Store Finished Product"],
  "location_id": [593, "PROD/QC"],
  "location_dest_id": [579, "FGCKP/Stock"],
  "state": "done",
  "create_date": "2025-01-15 08:00:00",
  "move_ids_without_package": [2070636, 2070637]
}
```

#### Status (state) yang Mungkin

- `"draft"` - Draft
- `"waiting"` - Menunggu
- `"confirmed"` - Dikonfirmasi
- `"assigned"` - Ditetapkan
- `"done"` - Selesai
- `"cancel"` - Dibatalkan

---

### 2. **stock.move** (Stock Move)

Model untuk **pergerakan stock** - detail produk yang dipindahkan dalam picking.

#### Field-Field yang Tersedia

| Field | Tipe | Deskripsi | Contoh |
|-------|------|-----------|--------|
| `id` | Integer | ID unik move | `2070636` |
| `product_id` | Many2one | Produk | `[456, "Product ABC"]` |
| `product_uom_qty` | Float | Quantity yang direncanakan | `100.0` |
| `quantity_done` | Float | Quantity yang sudah selesai | `100.0` |
| `product_uom` | Many2one | Unit of Measure | `[1, "Units"]` |
| `picking_id` | Many2one | Picking terkait | `[660465, "PROD/SFP/18144"]` |
| `state` | Selection | Status move | `"done"`, `"assigned"` |
| `location_id` | Many2one | Lokasi asal | `[593, "PROD/QC"]` |
| `location_dest_id` | Many2one | Lokasi tujuan | `[579, "FGCKP/Stock"]` |

#### Contoh Response Lengkap

```json
{
  "id": 2070636,
  "product_id": [456, "Product ABC - SKU123"],
  "product_uom_qty": 100.0,
  "quantity_done": 100.0,
  "product_uom": [1, "Units"],
  "picking_id": [660465, "PROD/SFP/18144"],
  "state": "done",
  "location_id": [593, "PROD/QC"],
  "location_dest_id": [579, "FGCKP/Stock"]
}
```

---

### 3. **mrp.production** (Manufacturing Order / MO)

Model untuk **Manufacturing Order** - order produksi.

#### Field-Field yang Tersedia

| Field | Tipe | Deskripsi | Contoh |
|-------|------|-----------|--------|
| `id` | Integer | ID unik MO | `19131` |
| `name` | String | Nomor MO | `"PROD/MO/19131"` |
| `product_id` | Many2one | Produk yang diproduksi | `[456, "Product ABC"]` |
| `product_qty` | Float | Quantity produksi | `100.0` |
| `product_uom_id` | Many2one | Unit of Measure | `[1, "Units"]` |
| `initial_qty_target` | Float | Target quantity awal | `100.0` |
| `note` | Text | Catatan | `"Production notes"` |
| `group_worker` | Many2one | Group worker | `[10, "Group A"]` |
| `date_start` | Datetime | Tanggal mulai | `"2025-01-15 08:00:00"` |
| `date_finished` | Datetime | Tanggal selesai | `"2025-01-15 16:00:00"` |
| `date_deadline` | Datetime | Deadline | `"2025-01-15 18:00:00"` |
| `state` | Selection | Status MO | `"done"`, `"progress"` |
| `origin` | String | Asal referensi | `"SO123"` |
| `create_date` | Datetime | Tanggal dibuat | `"2025-01-14 10:00:00"` |

#### Contoh Response Lengkap

```json
{
  "id": 19131,
  "name": "PROD/MO/19131",
  "product_id": [456, "Product ABC - SKU123"],
  "product_qty": 100.0,
  "product_uom_id": [1, "Units"],
  "initial_qty_target": 100.0,
  "note": "Production untuk order SO123",
  "group_worker": [10, "Production Line 1"],
  "date_start": "2025-01-15 08:00:00",
  "date_finished": "2025-01-15 16:00:00",
  "date_deadline": "2025-01-15 18:00:00",
  "state": "done",
  "origin": "SO123",
  "create_date": "2025-01-14 10:00:00"
}
```

---

## 🔗 Tipe Data Relasi

Odoo menggunakan format khusus untuk field relasi:

### Many2one (Relasi ke satu record)

Format: `[id, "display_name"]`

```json
"product_id": [456, "Product ABC - SKU123"]
//          [ID,  Display Name]
```

**Cara Mengakses:**
```javascript
const productId = move.product_id[0];        // 456
const productName = move.product_id[1];      // "Product ABC - SKU123"
```

### One2many (Array of IDs)

Format: `[id1, id2, id3, ...]`

```json
"move_ids_without_package": [2070636, 2070637, 2070638]
```

**Cara Mengakses:**
```javascript
const moveIds = picking.move_ids_without_package;  // [2070636, 2070637, 2070638]
```

### Many2many (Array of IDs)

Format: `[id1, id2, id3, ...]`

Sama seperti One2many, berupa array of IDs.

---

## 📊 Contoh Data Lengkap

### Contoh 1: Stock Picking dengan Moves

```json
{
  "pickings": [
    {
      "id": 660465,
      "name": "PROD/SFP/18144",
      "origin": "PROD/MO/19131",
      "picking_type_id": [347, "PRODUCTION: Store Finished Product"],
      "location_id": [593, "PROD/QC"],
      "location_dest_id": [579, "FGCKP/Stock"],
      "state": "done",
      "scheduled_date": "2025-01-15 10:30:00",
      "date_done": "2025-01-15 14:20:00",
      "move_ids_without_package": [2070636, 2070637],
      "moves": [
        {
          "id": 2070636,
          "product_id": [456, "Product ABC - SKU123"],
          "product_uom_qty": 100.0,
          "quantity_done": 100.0,
          "product_uom": [1, "Units"],
          "state": "done"
        },
        {
          "id": 2070637,
          "product_id": [457, "Product XYZ - SKU456"],
          "product_uom_qty": 50.0,
          "quantity_done": 50.0,
          "product_uom": [1, "Units"],
          "state": "done"
        }
      ]
    }
  ],
  "moves": [
    {
      "id": 2070636,
      "product_id": [456, "Product ABC - SKU123"],
      "product_uom_qty": 100.0,
      "quantity_done": 100.0,
      "product_uom": [1, "Units"],
      "state": "done"
    },
    {
      "id": 2070637,
      "product_id": [457, "Product XYZ - SKU456"],
      "product_uom_qty": 50.0,
      "quantity_done": 50.0,
      "product_uom": [1, "Units"],
      "state": "done"
    }
  ]
}
```

---

## 🎯 Model Lain yang Bisa Diakses

Selain 3 model di atas, Odoo memiliki banyak model lain yang bisa diakses melalui API:

### Model Umum

- **`product.product`** - Produk
- **`product.template`** - Template produk
- **`stock.location`** - Lokasi stock
- **`stock.quant`** - Stock quantity
- **`res.partner`** - Partner/Customer/Vendor
- **`res.users`** - User
- **`res.company`** - Company

### Model Produksi

- **`mrp.bom`** - Bill of Materials
- **`mrp.workorder`** - Work Order
- **`mrp.routing`** - Routing

### Model Inventory

- **`stock.inventory`** - Stock Inventory
- **`stock.warehouse`** - Warehouse
- **`stock.picking.type`** - Picking Type

### Model Sales & Purchase

- **`sale.order`** - Sales Order
- **`purchase.order`** - Purchase Order
- **`account.move`** - Invoice

---

## 💡 Cara Mengakses Model Lain

Gunakan method `callKW()` untuk mengakses model apapun:

```javascript
const OdooService = require('./services/odooService');
const service = new OdooService();

// Contoh: Get product data
const products = await service.callKW(
    'product.product',
    'search_read',
    [],
    {
        domain: [["active", "=", true]],
        fields: ["id", "name", "default_code", "list_price"],
        limit: 10
    }
);

// Contoh: Get partner data
const partners = await service.callKW(
    'res.partner',
    'search_read',
    [],
    {
        domain: [["is_company", "=", true]],
        fields: ["id", "name", "email", "phone"],
        limit: 10
    }
);

// Contoh: Get stock location
const locations = await service.callKW(
    'stock.location',
    'search_read',
    [],
    {
        domain: [["usage", "=", "internal"]],
        fields: ["id", "name", "complete_name"],
        limit: 10
    }
);
```

---

## 🔍 Cara Mengetahui Field yang Tersedia

### Method 1: Gunakan `fields_get`

```javascript
// Get semua field yang tersedia untuk model
const fields = await service.callKW(
    'stock.picking',
    'fields_get',
    [],
    {}
);

console.log(JSON.stringify(fields, null, 2));
```

### Method 2: Lihat di Odoo Web Interface

1. Login ke Odoo
2. Aktifkan Developer Mode
3. Buka model yang diinginkan
4. Lihat field-field yang tersedia

### Method 3: Gunakan Odoo API Documentation

- [Odoo ORM Documentation](https://www.odoo.com/documentation/16.0/developer/reference/backend/orm.html)
- [Odoo Model Reference](https://www.odoo.com/documentation/16.0/developer/reference/backend/orm.html#model-reference)

---

## 📝 Contoh Penggunaan Lengkap

```javascript
const OdooService = require('./services/odooService');

async function contohLengkap() {
    const service = new OdooService();
    
    try {
        // 1. Get stock picking
        const pickings = await service.searchStockPicking(
            [["picking_type_id", "=", 347]],
            null,
            10,
            0
        );
        
        console.log('Stock Pickings:');
        pickings.forEach(picking => {
            console.log(`  - ${picking.name} (${picking.state})`);
            console.log(`    Origin: ${picking.origin}`);
            console.log(`    From: ${picking.location_id[1]}`);
            console.log(`    To: ${picking.location_dest_id[1]}`);
        });
        
        // 2. Get stock moves
        if (pickings.length > 0) {
            const moveIds = pickings[0].move_ids_without_package;
            const moves = await service.searchStockMove(moveIds);
            
            console.log('\nStock Moves:');
            moves.forEach(move => {
                console.log(`  - ${move.product_id[1]}`);
                console.log(`    Qty: ${move.quantity_done} ${move.product_uom[1]}`);
            });
        }
        
        // 3. Get manufacturing orders
        const mos = await service.callKW(
            'mrp.production',
            'search_read',
            [],
            {
                domain: [["state", "=", "done"]],
                fields: ["id", "name", "product_id", "product_qty", "date_finished"],
                limit: 10
            }
        );
        
        console.log('\nManufacturing Orders:');
        mos.forEach(mo => {
            console.log(`  - ${mo.name}`);
            console.log(`    Product: ${mo.product_id[1]}`);
            console.log(`    Qty: ${mo.product_qty}`);
            console.log(`    Finished: ${mo.date_finished}`);
        });
        
    } catch (error) {
        console.error('Error:', error);
    }
}

contohLengkap();
```

---

## ⚠️ Catatan Penting

1. **Field Selection**: Spesifikasikan field yang diperlukan untuk mengurangi response size
2. **Pagination**: Gunakan `limit` dan `offset` untuk data yang banyak
3. **Domain Filter**: Gunakan domain filter untuk mendapatkan data yang relevan
4. **Many2one Format**: Field Many2one selalu berupa array `[id, "display_name"]`
5. **One2many Format**: Field One2many berupa array of IDs `[id1, id2, ...]`
6. **Permission**: Pastikan user memiliki permission untuk mengakses model yang diinginkan

---

## 📚 Referensi

- [Odoo JSON-RPC API](https://www.odoo.com/documentation/16.0/developer/reference/backend/orm.html)
- [Odoo Domain Syntax](https://www.odoo.com/documentation/16.0/developer/reference/backend/orm.html#domain)
- [Odoo Model Reference](https://www.odoo.com/documentation/16.0/developer/reference/backend/orm.html#model-reference)

---

## 🔗 Dokumentasi Terkait

- **`ODOO_API_USAGE.md`** - Panduan penggunaan Odoo API
- **`API_COMPARISON.md`** - Perbandingan Warehouse API vs Odoo API
- **`example_odoo_api.js`** - Contoh-contoh penggunaan

