# Troubleshooting PostgreSQL Connection

## Error: "password authentication failed for user 'iot_app_user'"

Error ini terjadi karena:
1. User PostgreSQL belum dibuat
2. Password yang digunakan salah
3. User tidak memiliki permission untuk database

---

## Solusi 1: Setup Otomatis (Recommended)

Jalankan script setup otomatis:

```bash
cd line_production
node setup_postgresql.js
```

Script ini akan:
- Membuat database `iot_auth_matching`
- Membuat user `iot_app_user`
- Memberikan semua permission yang diperlukan
- Update file `config.js` secara otomatis

**Persyaratan:**
- PostgreSQL sudah terinstall dan berjalan
- Anda memiliki akses sebagai admin (biasanya user `postgres`)

---

## Solusi 2: Setup Manual

### Step 1: Connect ke PostgreSQL sebagai Admin

```bash
# Windows (Command Prompt)
psql -U postgres

# Windows (PowerShell)
psql -U postgres -d postgres

# Linux/Mac
sudo -u postgres psql
```

### Step 2: Buat Database

```sql
CREATE DATABASE iot_auth_matching;
```

### Step 3: Buat User

```sql
CREATE USER iot_app_user WITH PASSWORD 'your_secure_password_here';
```

**Ganti `your_secure_password_here` dengan password yang aman!**

### Step 4: Berikan Permission

```sql
-- Grant database access
GRANT ALL PRIVILEGES ON DATABASE iot_auth_matching TO iot_app_user;

-- Connect to the database
\c iot_auth_matching

-- Grant schema permissions
GRANT ALL ON SCHEMA public TO iot_app_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO iot_app_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO iot_app_user;
```

### Step 5: Update Config

Edit file `line_production/config.js`:

```javascript
database: {
    primary: 'postgresql',
    postgresql: {
        host: 'localhost',
        port: 5432,
        database: 'iot_auth_matching',
        user: 'iot_app_user',
        password: 'your_secure_password_here'  // Ganti dengan password yang Anda buat
    }
}
```

---

## Solusi 3: Gunakan Environment Variables

Daripada menyimpan password di config file, gunakan environment variables:

### Windows (Command Prompt)
```cmd
set DB_PRIMARY=postgresql
set PG_HOST=localhost
set PG_PORT=5432
set PG_DATABASE=iot_auth_matching
set PG_USER=iot_app_user
set PG_PASSWORD=your_secure_password_here
npm start
```

### Windows (PowerShell)
```powershell
$env:DB_PRIMARY="postgresql"
$env:PG_HOST="localhost"
$env:PG_PORT="5432"
$env:PG_DATABASE="iot_auth_matching"
$env:PG_USER="iot_app_user"
$env:PG_PASSWORD="your_secure_password_here"
npm start
```

### Linux/Mac
```bash
export DB_PRIMARY=postgresql
export PG_HOST=localhost
export PG_PORT=5432
export PG_DATABASE=iot_auth_matching
export PG_USER=iot_app_user
export PG_PASSWORD=your_secure_password_here
npm start
```

---

## Solusi 4: Gunakan SQLite (Temporary)

Jika PostgreSQL belum siap, sistem akan otomatis fallback ke SQLite. Atau ubah config:

```javascript
database: {
    primary: 'sqlite',  // Gunakan SQLite
    // ...
}
```

**Catatan:** Fitur analisis hanya tersedia dengan PostgreSQL.

---

## Troubleshooting Lainnya

### Error: "connection refused"

**Penyebab:** PostgreSQL service tidak berjalan

**Solusi:**
```bash
# Windows (Services)
# Buka Services, cari "postgresql", klik Start

# Linux (systemd)
sudo systemctl start postgresql

# Mac (Homebrew)
brew services start postgresql
```

---

### Error: "database does not exist"

**Penyebab:** Database belum dibuat

**Solusi:**
```sql
CREATE DATABASE iot_auth_matching;
```

---

### Error: "permission denied"

**Penyebab:** User tidak memiliki permission

**Solusi:**
```sql
GRANT ALL PRIVILEGES ON DATABASE iot_auth_matching TO iot_app_user;
\c iot_auth_matching
GRANT ALL ON SCHEMA public TO iot_app_user;
```

---

### Error: "role does not exist"

**Penyebab:** User belum dibuat

**Solusi:**
```sql
CREATE USER iot_app_user WITH PASSWORD 'your_password';
```

---

## Verifikasi Setup

### Test Koneksi

```bash
# Test dengan psql
psql -U iot_app_user -d iot_auth_matching -h localhost

# Atau test dengan Node.js
node -e "const pg = require('./postgresql'); pg.connect().then(() => { console.log('✅ Connected!'); process.exit(0); }).catch(e => { console.error('❌ Error:', e.message); process.exit(1); });"
```

### Check Tables

Setelah server berjalan, tabel akan dibuat otomatis. Verifikasi:

```sql
\c iot_auth_matching
\dt
```

Anda harus melihat tabel:
- `production_start`
- `production_end`
- `production_changeover`

---

## Checklist Setup

- [ ] PostgreSQL terinstall dan berjalan
- [ ] Database `iot_auth_matching` dibuat
- [ ] User `iot_app_user` dibuat
- [ ] Password user sudah di-set
- [ ] Permission diberikan ke user
- [ ] Config file atau environment variables sudah di-update
- [ ] Server dapat connect ke PostgreSQL

---

## Tips Keamanan

1. **Jangan commit password ke Git**
   - Gunakan environment variables
   - Atau gunakan `.env` file (tambahkan ke `.gitignore`)

2. **Gunakan password yang kuat**
   - Minimal 12 karakter
   - Kombinasi huruf, angka, dan simbol

3. **Batasi akses network**
   - Jika hanya local, set `listen_addresses = 'localhost'` di `postgresql.conf`
   - Gunakan firewall untuk membatasi akses

---

## Bantuan Lebih Lanjut

Jika masih mengalami masalah:

1. Check PostgreSQL logs:
   - Windows: `C:\Program Files\PostgreSQL\<version>\data\log\`
   - Linux: `/var/log/postgresql/`
   - Mac: Check dengan `brew services info postgresql`

2. Test koneksi manual:
   ```bash
   psql -U iot_app_user -d iot_auth_matching -h localhost
   ```

3. Check PostgreSQL service status:
   ```bash
   # Windows
   sc query postgresql
   
   # Linux
   sudo systemctl status postgresql
   
   # Mac
   brew services list
   ```



