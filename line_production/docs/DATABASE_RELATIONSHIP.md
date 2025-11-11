# Hubungan SQLite dan PostgreSQL

## ⚠️ Penting: SQLite dan PostgreSQL TIDAK Terhubung

**SQLite dan PostgreSQL adalah database yang terpisah dan TIDAK saling terhubung.**

---

## 🔄 Cara Kerja Sistem

### 1. Sistem Hanya Menggunakan SATU Database pada Satu Waktu

Sistem ini dirancang untuk menggunakan **salah satu** database, bukan keduanya bersamaan:

```
┌─────────────────────────────────────┐
│         Server Start                │
└──────────────┬──────────────────────┘
               │
               ▼
    ┌──────────────────────┐
    │ Check Config:        │
    │ primary = 'postgresql'│
    └──────────┬───────────┘
               │
        ┌──────┴──────┐
        │             │
        ▼             ▼
   ┌─────────┐   ┌──────────┐
   │PostgreSQL│   │  SQLite  │
   │  (Try)   │   │(Fallback)│
   └────┬────┘   └────┬─────┘
        │             │
        │ Success?    │
        │             │
   ┌────┴─────┐       │
   │   YES    │       │
   │ Use PG   │◄──────┘
   └──────────┘
```

### 2. Flow Koneksi Database

```javascript
// Dari server.js
if (usePostgreSQL) {
    try {
        await postgresql.connect();  // Coba PostgreSQL
        db = postgresql;              // Jika berhasil, gunakan PostgreSQL
    } catch (pgError) {
        await database.connect();     // Jika gagal, fallback ke SQLite
        db = database;                // Gunakan SQLite
    }
} else {
    await database.connect();         // Langsung gunakan SQLite
    db = database;
}
```

**Kesimpulan:** Hanya **SATU** database yang aktif (`db` variable).

---

## 📊 Perbandingan

| Aspek | SQLite | PostgreSQL |
|-------|--------|------------|
| **Tipe** | File-based (local) | Server-based (network) |
| **Koneksi** | File: `data/production.db` | Network: `localhost:5432` |
| **Data** | Terpisah | Terpisah |
| **Sync** | ❌ Tidak ada | ❌ Tidak ada |
| **Kapan Digunakan** | Fallback / Development | Production / Analysis |

---

## 🎯 Rekomendasi

### ✅ Gunakan PostgreSQL Saja (Recommended)

**Jika PostgreSQL sudah setup dan berjalan:**

1. **Ubah config** untuk hanya menggunakan PostgreSQL:
   ```javascript
   // config.js
   database: {
       primary: 'postgresql',  // Hanya PostgreSQL
       // ...
   }
   ```

2. **Atau set environment variable:**
   ```bash
   DB_PRIMARY=postgresql
   ```

3. **Keuntungan:**
   - ✅ Fitur analisis lengkap tersedia
   - ✅ Performa lebih baik untuk data besar
   - ✅ Support concurrent access
   - ✅ Stored procedures dan views
   - ✅ Backup dan maintenance lebih mudah

### ⚠️ Gunakan SQLite (Development Only)

**Hanya jika:**
- PostgreSQL belum setup
- Development/testing lokal
- Tidak perlu fitur analisis

**Keterbatasan:**
- ❌ Fitur analisis tidak tersedia
- ❌ Tidak cocok untuk production
- ❌ Concurrent access terbatas

---

## 🔄 Migrasi Data (Jika Perlu)

**Data TIDAK otomatis di-sync.** Jika Anda punya data di SQLite dan ingin pindah ke PostgreSQL:

### Option 1: Export/Import Manual

1. **Export dari SQLite:**
   ```bash
   sqlite3 data/production.db .dump > sqlite_export.sql
   ```

2. **Convert dan Import ke PostgreSQL:**
   - Convert SQL syntax (SQLite → PostgreSQL)
   - Import ke PostgreSQL

### Option 2: Script Migrasi (Perlu Dibuat)

Buat script untuk:
1. Read data dari SQLite
2. Insert ke PostgreSQL
3. Handle data yang sudah ada

### Option 3: Mulai Fresh

Jika data tidak penting, cukup:
1. Setup PostgreSQL
2. Mulai dengan database kosong
3. Data baru akan masuk ke PostgreSQL

---

## 📝 Checklist

### Jika Menggunakan PostgreSQL:
- [x] PostgreSQL terinstall dan berjalan
- [x] Database `iot_auth_matching` dibuat
- [x] User `iot_app_user` dibuat dengan password
- [x] Config `primary: 'postgresql'`
- [x] Server connect ke PostgreSQL (cek log)
- [x] Tabel dibuat otomatis saat pertama kali connect

### Jika Menggunakan SQLite:
- [x] Config `primary: 'sqlite'`
- [x] Folder `data/` ada
- [x] File `production.db` akan dibuat otomatis
- [x] Tabel dibuat otomatis saat pertama kali connect

---

## 🚨 FAQ

### Q: Apakah data di SQLite dan PostgreSQL sama?
**A:** TIDAK. Mereka adalah database terpisah. Data yang masuk ke SQLite tidak akan muncul di PostgreSQL, dan sebaliknya.

### Q: Bisakah menggunakan keduanya bersamaan?
**A:** TIDAK. Sistem hanya menggunakan satu database pada satu waktu. Tidak ada fitur sync atau replication.

### Q: Bagaimana cara pindah dari SQLite ke PostgreSQL?
**A:** 
1. Setup PostgreSQL
2. Ubah config `primary: 'postgresql'`
3. Restart server
4. Data baru akan masuk ke PostgreSQL
5. Data lama di SQLite tetap ada (tidak terhapus)

### Q: Apakah data di SQLite akan hilang jika pindah ke PostgreSQL?
**A:** TIDAK. File SQLite tetap ada di `data/production.db`. Tapi data baru akan masuk ke PostgreSQL, bukan SQLite.

### Q: Bagaimana cara kembali ke SQLite?
**A:** Ubah config `primary: 'sqlite'` dan restart server. Data di SQLite akan tetap ada.

---

## 💡 Best Practice

1. **Development:** Gunakan SQLite untuk testing cepat
2. **Production:** Gunakan PostgreSQL untuk fitur lengkap
3. **Backup:** Backup database yang aktif secara teratur
4. **Monitoring:** Monitor log untuk memastikan database yang benar digunakan

---

## 📌 Kesimpulan

**SQLite dan PostgreSQL TIDAK terhubung.** Mereka adalah database terpisah.

**Rekomendasi:**
- ✅ **Gunakan PostgreSQL saja** jika sudah setup
- ✅ **SQLite hanya untuk fallback** atau development
- ✅ **Tidak perlu menggunakan keduanya bersamaan**

Sistem akan otomatis memilih database berdasarkan config, dan hanya menggunakan satu database pada satu waktu.



