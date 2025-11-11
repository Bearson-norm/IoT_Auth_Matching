# Setup Warehouse API - Quick Guide

## 🚨 Masalah yang Sering Terjadi

### 1. Port 3000 Sudah Digunakan (EADDRINUSE)

**Error:**
```
Error: listen EADDRINUSE: address already in use ::1:3000
```

**Solusi:**

**a. Cek port yang tersedia:**
```bash
npm run check-port
```

**b. Gunakan port lain:**
```powershell
# PowerShell (Windows)
$env:PORT=3001
npm start
```

```bash
# Linux/Mac
export PORT=3001
npm start
```

**c. Atau stop process yang menggunakan port 3000:**

**Windows (PowerShell):**
```powershell
# Cari process yang menggunakan port 3000
netstat -ano | findstr :3000

# Kill process (ganti PID dengan nomor dari hasil di atas)
taskkill /PID <PID> /F
```

**Linux/Mac:**
```bash
# Cari process yang menggunakan port 3000
lsof -i :3000

# Kill process (ganti PID dengan nomor dari hasil di atas)
kill -9 <PID>
```

---

### 2. Warehouse API URL Tidak Dikonfigurasi

**Error:**
```
❌ Warehouse API URL not configured!
```

**Solusi:**

**a. Setup via Environment Variable (Recommended):**

**Windows (PowerShell):**
```powershell
# Set untuk session saat ini
$env:WAREHOUSE_API_URL="http://warehouse-api.example.com"
$env:WAREHOUSE_USERNAME="foom"
$env:WAREHOUSE_PASSWORD="foom"

# Test
npm run test-warehouse
```

**Windows (Command Prompt):**
```cmd
set WAREHOUSE_API_URL=http://warehouse-api.example.com
set WAREHOUSE_USERNAME=foom
set WAREHOUSE_PASSWORD=foom

npm run test-warehouse
```

**Linux/Mac:**
```bash
export WAREHOUSE_API_URL="http://warehouse-api.example.com"
export WAREHOUSE_USERNAME="foom"
export WAREHOUSE_PASSWORD="foom"

npm run test-warehouse
```

**b. Setup Permanen (Windows):**

Tambahkan ke System Environment Variables:
1. Buka "System Properties" → "Environment Variables"
2. Tambahkan variable baru:
   - `WAREHOUSE_API_URL` = `http://warehouse-api.example.com`
   - `WAREHOUSE_USERNAME` = `foom`
   - `WAREHOUSE_PASSWORD` = `foom`

**c. Setup via config.js:**

Edit `line_production/config.js`:
```javascript
warehouse: {
    baseURL: 'http://warehouse-api.example.com',  // Ganti dengan URL sebenarnya
    username: 'foom',
    password: 'foom',
    timeout: 30000
}
```

**d. Buat file .env (jika menggunakan dotenv):**

Buat file `.env` di folder `line_production/`:
```env
WAREHOUSE_API_URL=http://warehouse-api.example.com
WAREHOUSE_USERNAME=foom
WAREHOUSE_PASSWORD=foom
WAREHOUSE_TIMEOUT=30000
```

---

## 📝 Quick Setup Script

Buat file `setup_warehouse_env.ps1` (PowerShell) atau `setup_warehouse_env.sh` (Linux/Mac):

### Windows (PowerShell) - `setup_warehouse_env.ps1`

```powershell
# Setup Warehouse API Environment Variables
Write-Host "Setting up Warehouse API environment variables..." -ForegroundColor Cyan

# Ganti dengan URL warehouse API yang sebenarnya
$warehouseUrl = Read-Host "Enter Warehouse API URL (e.g., http://warehouse-api.example.com)"
$username = Read-Host "Enter Username (default: foom)" 
$password = Read-Host "Enter Password (default: foom)" -AsSecureString

if ([string]::IsNullOrWhiteSpace($username)) { $username = "foom" }
if ([string]::IsNullOrWhiteSpace($password)) { 
    $passwordPlain = "foom" 
} else {
    $BSTR = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($password)
    $passwordPlain = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($BSTR)
}

$env:WAREHOUSE_API_URL = $warehouseUrl
$env:WAREHOUSE_USERNAME = $username
$env:WAREHOUSE_PASSWORD = $passwordPlain

Write-Host "`nEnvironment variables set for current session:" -ForegroundColor Green
Write-Host "  WAREHOUSE_API_URL = $env:WAREHOUSE_API_URL"
Write-Host "  WAREHOUSE_USERNAME = $env:WAREHOUSE_USERNAME"
Write-Host "  WAREHOUSE_PASSWORD = [HIDDEN]"

Write-Host "`nTo make permanent, add to System Environment Variables" -ForegroundColor Yellow
Write-Host "`nTesting connection..." -ForegroundColor Cyan
npm run test-warehouse
```

### Linux/Mac - `setup_warehouse_env.sh`

```bash
#!/bin/bash

# Setup Warehouse API Environment Variables
echo "Setting up Warehouse API environment variables..."

# Ganti dengan URL warehouse API yang sebenarnya
read -p "Enter Warehouse API URL (e.g., http://warehouse-api.example.com): " warehouse_url
read -p "Enter Username (default: foom): " username
read -sp "Enter Password (default: foom): " password
echo

if [ -z "$username" ]; then
    username="foom"
fi

if [ -z "$password" ]; then
    password="foom"
fi

export WAREHOUSE_API_URL="$warehouse_url"
export WAREHOUSE_USERNAME="$username"
export WAREHOUSE_PASSWORD="$password"

echo ""
echo "Environment variables set for current session:"
echo "  WAREHOUSE_API_URL = $WAREHOUSE_API_URL"
echo "  WAREHOUSE_USERNAME = $WAREHOUSE_USERNAME"
echo "  WAREHOUSE_PASSWORD = [HIDDEN]"
echo ""
echo "To make permanent, add to ~/.bashrc or ~/.zshrc:"
echo "  export WAREHOUSE_API_URL=\"$warehouse_url\""
echo "  export WAREHOUSE_USERNAME=\"$username\""
echo "  export WAREHOUSE_PASSWORD=\"$password\""
echo ""
echo "Testing connection..."
npm run test-warehouse
```

---

## ✅ Verifikasi Setup

Setelah setup, verifikasi dengan:

```bash
# Test warehouse API
npm run test-warehouse

# Check port availability
npm run check-port

# Start server (jika port tersedia)
npm start
```

---

## 🔍 Troubleshooting

### Problem: Test selalu gagal dengan "Connection failed"

**Solusi:**
1. Pastikan URL warehouse API benar
2. Cek apakah warehouse API server sedang berjalan
3. Cek firewall/network settings
4. Test dengan curl/Postman terlebih dahulu

```bash
# Test dengan curl
curl http://warehouse-api.example.com/get-token \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{"username":"foom","password":"foom"}'
```

### Problem: Token expired atau invalid

**Solusi:**
- Service akan auto-refresh token
- Pastikan username/password benar
- Cek expiry time token di response

### Problem: Timeout error

**Solusi:**
- Increase timeout di config:
```javascript
warehouse: {
    timeout: 60000  // 60 detik
}
```

Atau via environment:
```bash
export WAREHOUSE_TIMEOUT=60000
```

---

## 📚 Referensi

- [Warehouse API Usage Guide](./WAREHOUSE_API_USAGE.md)
- [API Authenticity Analysis](./ANALISIS_API_AUTHENTICITY.md)



