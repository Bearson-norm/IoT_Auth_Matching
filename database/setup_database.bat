@echo off
REM Batch script untuk setup IoT Authentication Matching Database
REM Pastikan PostgreSQL sudah terinstall dan psql tersedia di PATH

echo ==============================================
echo IoT Authentication Matching Database Setup
echo ==============================================
echo.

REM Cek apakah psql tersedia
psql --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: PostgreSQL psql tidak ditemukan!
    echo Pastikan PostgreSQL sudah terinstall dan psql ada di PATH
    pause
    exit /b 1
)

echo PostgreSQL ditemukan. Melanjutkan setup...
echo.

REM Konfigurasi database
set DB_NAME=iot_auth_matching
set DB_USER=postgres
set DB_HOST=localhost
set DB_PORT=5432

echo Konfigurasi Database:
echo - Database Name: %DB_NAME%
echo - User: %DB_USER%
echo - Host: %DB_HOST%
echo - Port: %DB_PORT%
echo.

REM Prompt untuk konfirmasi
set /p confirm="Apakah Anda ingin melanjutkan setup? (y/n): "
if /i not "%confirm%"=="y" (
    echo Setup dibatalkan.
    pause
    exit /b 0
)

echo.
echo Memulai setup database...
echo.

REM Step 1: Deploy database dan user
echo [1/4] Membuat database dan user...
psql -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -f deploy_database.sql
if %errorlevel% neq 0 (
    echo ERROR: Gagal membuat database dan user!
    pause
    exit /b 1
)

REM Step 2: Create schema dan tables
echo [2/4] Membuat schema dan tabel...
psql -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% -f database_schema.sql
if %errorlevel% neq 0 (
    echo ERROR: Gagal membuat schema dan tabel!
    pause
    exit /b 1
)

REM Step 3: Insert sample data
echo [3/4] Memasukkan sample data...
psql -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% -f sample_data_and_queries.sql
if %errorlevel% neq 0 (
    echo ERROR: Gagal memasukkan sample data!
    pause
    exit /b 1
)

REM Step 4: Verify setup
echo [4/4] Verifikasi setup...
psql -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% -c "\dt"
if %errorlevel% neq 0 (
    echo ERROR: Gagal verifikasi setup!
    pause
    exit /b 1
)

echo.
echo ==============================================
echo Setup berhasil diselesaikan!
echo ==============================================
echo.
echo Database Information:
echo - Database Name: %DB_NAME%
echo - Host: %DB_HOST%
echo - Port: %DB_PORT%
echo.
echo Tables yang dibuat:
echo - master_vendor
echo - warehouse_rm
echo - line_produksi
echo - scanner_kamera
echo - audit_log
echo.
echo Views yang dibuat:
echo - v_authenticity_tracking
echo - v_vendor_summary
echo.
echo Sample data sudah dimasukkan untuk testing.
echo.
echo Untuk testing, jalankan query berikut:
echo psql -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% -c "SELECT * FROM v_vendor_summary;"
echo.
echo ==============================================

pause
