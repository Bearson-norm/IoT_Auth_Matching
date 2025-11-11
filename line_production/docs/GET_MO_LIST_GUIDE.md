# Panduan: Get Nomor MO (Manufacturing Order) Produksi

## 📋 Ringkasan

Script `get_mo_list.js` untuk mendapatkan **Nomor MO (Manufacturing Order)** produksi dari Warehouse API dan/atau Odoo API.

---

## 🎯 Sumber Data MO

### **1. Warehouse API**
- Extract MO number dari vendor data
- MO number biasanya = marketing_code atau serial
- Data berdasarkan delivery_date

### **2. Odoo API** (jika tersedia)
- Get MO dari stock picking dengan `picking_type_id = 347` (production)
- MO number di field `origin`
- Data lebih lengkap dengan state, scheduled_date, dll

---

## 🚀 Quick Start

### **1. Get MO List dari Semua Sumber**

```bash
npm run get-mo-list
```

Atau:

```bash
node get_mo_list.js
```

Script akan:
- ✅ Search MO dari Warehouse API (30 hari terakhir)
- ✅ Search MO dari Odoo API (jika tersedia)
- ✅ Combine dan deduplicate MO numbers
- ✅ Tampilkan semua MO yang ditemukan

### **2. Get MO List dari Warehouse Saja**

```bash
node get_mo_list.js --source warehouse
```

### **3. Get MO List dari Odoo Saja**

```bash
node get_mo_list.js --source odoo
```

---

## 📊 Output Format

### **Table Format (Default)**

```
======================================================================
  MO List
======================================================================

1. MO Number: FBAS77558981
   Marketing Code: FBAS77558981
   SKU Name: SKU-ABC
   Vendor: Vendor ABC
   Delivery Date: 2023-05-20
   Source: warehouse

2. MO Number: PROD/MO/19131
   Picking Name: WH/OUT/00123
   State: done
   Scheduled Date: 2024-11-10
   Source: odoo
```

### **JSON Format**

```bash
node get_mo_list.js --format json
```

### **CSV Format**

```bash
node get_mo_list.js --format csv
```

---

## 🔧 Options

### **1. Search Specific Date**

```bash
node get_mo_list.js --date 2024-11-10
```

### **2. Search Last N Days**

```bash
# Last 7 days
node get_mo_list.js --days 7

# Last 60 days
node get_mo_list.js --days 60
```

### **3. Choose Source**

```bash
# From warehouse only
node get_mo_list.js --source warehouse

# From Odoo only
node get_mo_list.js --source odoo

# From both (default)
node get_mo_list.js --source all
```

### **4. Save to File**

```bash
# Save to default filename
node get_mo_list.js --save

# Save to custom filename
node get_mo_list.js --save mo_list.json
```

### **5. Combine Options**

```bash
# Last 7 days, warehouse only, JSON format, save to file
node get_mo_list.js --days 7 --source warehouse --format json --save mo_list.json
```

---

## 📡 API Endpoint

### **Get MO List (Warehouse Only)**

```
GET /api/warehouse/mo-list?date=2024-11-10
```

### **Get All MO List (Warehouse + Odoo)**

```
GET /api/warehouse/mo-list-all?date=2024-11-10&days=30&source=all
```

**Query Parameters:**
- `date` (optional): Specific date (YYYY-MM-DD)
- `days` (optional): Last N days (default: 30)
- `source` (optional): `warehouse`, `odoo`, or `all` (default: `all`)

---

## 📝 Contoh Penggunaan

### **Contoh 1: Get All MO (Default)**

```bash
npm run get-mo-list
```

### **Contoh 2: Get MO dari Warehouse untuk Tanggal Tertentu**

```bash
node get_mo_list.js --date 2024-11-10 --source warehouse
```

### **Contoh 3: Get MO dari Odoo**

```bash
node get_mo_list.js --source odoo
```

### **Contoh 4: Export ke JSON**

```bash
node get_mo_list.js --format json --save mo_list.json
```

### **Contoh 5: Get MO Last Week**

```bash
node get_mo_list.js --days 7 --format table
```

---

## 🔍 Data yang Dikembalikan

### **MO dari Warehouse:**

```json
{
  "mo_number": "FBAS77558981",
  "marketing_code": "FBAS77558981",
  "sku_name": "SKU-ABC",
  "vendor_name": "Vendor ABC",
  "delivery_date": "2023-05-20",
  "authenticity_start": 1000001,
  "authenticity_end": 1001000,
  "roll": "000",
  "source": "warehouse"
}
```

### **MO dari Odoo:**

```json
{
  "mo_number": "PROD/MO/19131",
  "picking_name": "WH/OUT/00123",
  "state": "done",
  "scheduled_date": "2024-11-10",
  "date_done": "2024-11-10 14:30:00",
  "location_from": "Production",
  "location_to": "Finished Goods",
  "source": "odoo"
}
```

---

## 💡 Tips

1. **Gunakan `--source all`** untuk mendapatkan MO dari semua sumber
2. **Gunakan `--days` kecil** untuk hasil lebih cepat
3. **Gunakan `--format json`** untuk processing lebih lanjut
4. **Check source** untuk mengetahui dari mana MO berasal

---

## 🔄 Integrasi dengan Frontend

MO list bisa digunakan untuk:
- ✅ Dropdown MO number di form production
- ✅ Auto-fill MO ketika user pilih
- ✅ Validasi MO number
- ✅ Tracking production by MO

---

## 📚 Referensi

- [Get Vendor List](./GET_VENDOR_LIST_GUIDE.md)
- [Warehouse API Usage](./WAREHOUSE_API_USAGE.md)
- [Odoo API Examples](./examples/example_odoo_api.js)

---

**Dibuat:** Script untuk mendapatkan Nomor MO Produksi dari Warehouse dan Odoo API

