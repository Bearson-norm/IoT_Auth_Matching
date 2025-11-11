# Panduan: Get Marketing ID & Vendor List

## 📋 Ringkasan

Script `get_vendor_list.js` untuk mendapatkan daftar **Marketing ID** dan **Nama Vendor** dari Warehouse API.

---

## 🚀 Quick Start

### **1. Get Vendor List (Default: Last 30 Days)**

```bash
npm run get-vendor-list
```

Atau langsung:

```bash
node get_vendor_list.js
```

Script akan:
- ✅ Search data vendor untuk 30 hari terakhir
- ✅ Menampilkan semua marketing_id yang ditemukan
- ✅ Menampilkan nama vendor
- ✅ Menampilkan summary per vendor

---

## 📊 Output Format

### **1. Table Format (Default)**

Menampilkan data dalam format tabel yang mudah dibaca:

```
======================================================================
  Vendor List
======================================================================

1. Marketing ID: FBAS77558981
   Serial: 1300300624
   Vendor Name: Vendor ABC
   Delivery Date: 2023-05-20
   Roll: 000
   Authenticity Range: 1000001 - 1001000

2. Marketing ID: FBAS77558982
   Serial: 1300300625
   Vendor Name: Vendor XYZ
   Delivery Date: 2023-05-21
   Roll: 001
   Authenticity Range: 1001001 - 1002000

======================================================================
  Summary by Vendor Name
======================================================================

  Vendor ABC: 5 marketing ID(s)
  Vendor XYZ: 3 marketing ID(s)
```

### **2. JSON Format**

```bash
node get_vendor_list.js --format json
```

Output:
```json
[
  {
    "marketing_id": "FBAS77558981",
    "serial": "1300300624",
    "vendor_name": "Vendor ABC",
    "delivery_date": "2023-05-20",
    "roll": "000",
    "authenticity_start": 1000001,
    "authenticity_end": 1001000
  }
]
```

### **3. CSV Format**

```bash
node get_vendor_list.js --format csv
```

Output:
```csv
Marketing ID,Serial,Vendor Name,Delivery Date,Roll,Authenticity Start,Authenticity End
"FBAS77558981","1300300624","Vendor ABC","2023-05-20","000","1000001","1001000"
```

---

## 🔧 Options

### **1. Search Specific Date**

```bash
node get_vendor_list.js --date 2024-11-10
```

### **2. Search Last N Days**

```bash
# Search last 7 days
node get_vendor_list.js --days 7

# Search last 60 days
node get_vendor_list.js --days 60
```

### **3. Limit Per Request**

```bash
# Limit 50 per request
node get_vendor_list.js --limit 50
```

### **4. Save to File**

```bash
# Save to default filename
node get_vendor_list.js --save

# Save to custom filename
node get_vendor_list.js --save vendor_list.json
```

### **5. Combine Options**

```bash
# Search last 7 days, output JSON, save to file
node get_vendor_list.js --days 7 --format json --save vendors.json
```

---

## 📝 Contoh Penggunaan

### **Contoh 1: Get All Vendors (Last 30 Days)**

```bash
npm run get-vendor-list
```

### **Contoh 2: Get Vendors for Specific Date**

```bash
node get_vendor_list.js --date 2024-11-10
```

### **Contoh 3: Export to JSON File**

```bash
node get_vendor_list.js --format json --save vendor_list.json
```

### **Contoh 4: Get Last Week's Data**

```bash
node get_vendor_list.js --days 7 --format table
```

---

## 📊 Data yang Dikembalikan

Setiap vendor record berisi:

| Field | Description |
|-------|-------------|
| `marketing_id` | Marketing ID / Marketing Code |
| `serial` | Serial Number |
| `vendor_name` | Nama Vendor |
| `delivery_date` | Tanggal Pengiriman |
| `roll` | Nomor Roll |
| `authenticity_start` | Authenticity Code Awal |
| `authenticity_end` | Authenticity Code Akhir |

---

## 💡 Use Cases

### **1. Get List Marketing ID untuk Testing**

```bash
node get_vendor_list.js --format json > marketing_ids.json
```

### **2. Get Vendor Names**

```bash
node get_vendor_list.js --format json | grep vendor_name
```

### **3. Find Marketing ID by Vendor Name**

```bash
node get_vendor_list.js --format json | grep "Vendor ABC"
```

### **4. Export untuk Import ke Database**

```bash
node get_vendor_list.js --format csv --save vendors.csv
```

---

## 🔍 Tips

1. **Gunakan `--days` kecil** untuk hasil lebih cepat (misal: `--days 7`)
2. **Gunakan `--format json`** untuk processing lebih lanjut
3. **Gunakan `--save`** untuk menyimpan hasil
4. **Check summary** untuk melihat distribusi vendor

---

## 📚 Referensi

- [Warehouse API Usage](./WAREHOUSE_API_USAGE.md)
- [Troubleshooting 404](./TROUBLESHOOTING_404.md)

---

**Dibuat:** Script untuk mendapatkan list Marketing ID dan Vendor dari Warehouse API

