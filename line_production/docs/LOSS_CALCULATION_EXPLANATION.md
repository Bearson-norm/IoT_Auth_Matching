# 📊 Penjelasan Perhitungan Loss Tracking

## Data Sumber (Quantities)

### 1. **Master Vendor Qty** (`master_vendor_qty`)
- **Sumber**: Tabel `master_vendor`
- **Cara Hitung**: Jumlah total authenticity codes dalam roll yang digunakan
- **Contoh**: Roll "000" memiliki 10,000 codes
- **Rumus**: `COUNT(*) FROM master_vendor WHERE roll = 'roll_number'`

### 2. **Input Production Qty** (`input_prod_qty`)
- **Sumber**: Tabel `input_prod_auth`
- **Cara Hitung**: Jumlah authenticity codes yang digunakan dalam produksi
- **Rumus**: `authenticity_last_scanned - authenticity_first_scanned + 1`
- **Contoh**: First = 1, Last = 900 → Input Qty = 900 codes

### 3. **Vendor Scan Qty** (`vendor_scan_qty`)
- **Sumber**: Tabel `vendor_scan`
- **Cara Hitung**: Jumlah distinct authenticity labels yang di-scan oleh vendor
- **Rumus**: `COUNT(DISTINCT authenticity_label) WHERE manufacturing_order_id = 'MO'`
- **Contoh**: 850 labels di-scan dari 900 yang diproduksi

### 4. **Final Scan Qty** (`final_scan_qty`)
- **Sumber**: Tabel `final_scan`
- **Cara Hitung**: Jumlah produk yang berhasil di-scan di final inspection
- **Rumus**: `SUM(count_product) WHERE manufacturing_order_id = 'MO'`
- **Contoh**: 845 produk berhasil di-scan

---

## Perhitungan Loss - Disederhanakan

**Catatan**: Perhitungan loss tracking telah disederhanakan. Hanya menghitung **Total Loss** saja, yang merupakan loss aktual dari produksi sampai final inspection.

Loss metrics lainnya (`loss_input_prod`, `loss_vendor_scan`, `loss_final_scan`) diset ke 0 karena tidak digunakan dalam perhitungan yang disederhanakan.

---

## **Total Loss** (`total_loss`)

### Rumus:
```
total_loss = Input Qty - Final Qty
```

### Penjelasan:
**Total Loss** adalah **loss aktual dari produksi** yang menunjukkan berapa banyak produk yang diproduksi tetapi tidak sampai ke final inspection.

**Contoh**:
- Input Qty = 900 (yang diproduksi)
- Final Qty = 845 (yang sampai final)
- Total Loss = 900 - 845 = **55 products**

**Artinya**: Dari 900 produk yang diproduksi, hanya 845 yang sampai ke final inspection. Ada 55 produk yang hilang di sepanjang proses.

---

## **Loss Percentage** (`loss_percentage`)

### Rumus:
```
loss_percentage = (Total Loss / Input Qty) × 100
```

### Penjelasan:
Persentase loss berdasarkan jumlah yang **benar-benar diproduksi** (Input Qty), bukan dari master vendor.

**Contoh**:
- Total Loss = 55
- Input Qty = 900
- Loss Percentage = (55 / 900) × 100 = **6.11%**

**Artinya**: Dari produk yang diproduksi, 6.11% hilang sebelum sampai ke final inspection.

---

## Alur Data dan Loss (Disederhanakan)

```
Input Production (900 codes) ← Yang benar-benar diproduksi
    ↓
    [Total Loss: 55] ← Products yang hilang dari produksi sampai final
    ↓
Final Scan (845 products) ← Yang sampai final inspection
```

**Total Loss = Input Production Qty - Final Scan Qty = 900 - 845 = 55 products (6.11%)**

---

## Mengapa Total Loss = Input Qty - Final Qty?

1. **Input Qty** adalah jumlah yang **benar-benar diproduksi** (yang digunakan dari roll)
2. **Final Qty** adalah jumlah yang **benar-benar sampai ke final inspection**
3. **Total Loss** adalah selisih antara keduanya, yang menunjukkan **loss aktual produksi**

**Tidak menggunakan Master Qty** karena:
- Master Qty adalah total codes di roll (10,000)
- Tidak semua codes digunakan untuk produksi
- Loss yang relevan adalah dari yang **benar-benar diproduksi**, bukan dari total roll

---

## Contoh Lengkap

### Data:
- **Master Vendor Qty**: 10,000 codes
- **Input Production Qty**: 900 codes
- **Vendor Scan Qty**: 850 codes
- **Final Scan Qty**: 845 products

### Perhitungan Loss:
1. **Loss Input Prod** = 10,000 - 900 = **9,100 codes**
2. **Loss Vendor Scan** = 900 - 850 = **50 codes**
3. **Loss Final Scan** = 850 - 845 = **5 products**
4. **Total Loss** = 900 - 845 = **55 products**
5. **Loss Percentage** = (55 / 900) × 100 = **6.11%**

### Interpretasi:
- Dari 10,000 codes di roll, hanya 900 yang digunakan (9,100 tidak digunakan)
- Dari 900 yang diproduksi, 850 di-scan vendor (50 tidak di-scan)
- Dari 850 yang di-scan vendor, 845 sampai final (5 hilang)
- **Total loss aktual**: 55 produk (6.11% dari yang diproduksi)

