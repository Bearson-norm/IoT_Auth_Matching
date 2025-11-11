@echo off
REM IoT Authentication Matching System - PostgreSQL Setup Batch Script
REM Batch script untuk setup PostgreSQL di Windows

echo.
echo ========================================
echo IoT Authentication Matching System
echo PostgreSQL Setup Script
echo ========================================
echo.

REM Check if PostgreSQL is available
psql --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: PostgreSQL not found in PATH
    echo Please install PostgreSQL or add it to your PATH
    echo Download from: https://www.postgresql.org/download/windows/
    pause
    exit /b 1
)

REM Check if PHP is available
php --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: PHP not found in PATH
    echo Please install PHP or add it to your PATH
    echo Download from: https://windows.php.net/
    echo Or use XAMPP: https://www.apachefriends.org/
    pause
    exit /b 1
)

echo PostgreSQL and PHP found. Starting setup...
echo.

REM Create database
echo Creating database...
psql -U postgres -c "CREATE DATABASE iot_auth_matching;"

if %errorlevel% neq 0 (
    echo ERROR: Failed to create database
    pause
    exit /b 1
)

echo Database created successfully.
echo.

REM Run schema files
echo Running database schema...
if exist database_schema_postgresql.sql (
    echo Running database_schema_postgresql.sql...
    psql -U postgres -d iot_auth_matching -f database_schema_postgresql.sql
    if %errorlevel% neq 0 (
        echo WARNING: Failed to run database_schema_postgresql.sql
    ) else (
        echo database_schema_postgresql.sql completed successfully.
    )
) else (
    echo WARNING: database_schema_postgresql.sql not found
)

if exist production_procedures_postgresql.sql (
    echo Running production_procedures_postgresql.sql...
    psql -U postgres -d iot_auth_matching -f production_procedures_postgresql.sql
    if %errorlevel% neq 0 (
        echo WARNING: Failed to run production_procedures_postgresql.sql
    ) else (
        echo production_procedures_postgresql.sql completed successfully.
    )
) else (
    echo WARNING: production_procedures_postgresql.sql not found
)

echo.
echo Database setup completed.
echo.

REM Create web directory structure
echo Creating web directory structure...
if not exist "C:\inetpub\wwwroot\iot_auth" mkdir "C:\inetpub\wwwroot\iot_auth"
if not exist "C:\inetpub\wwwroot\iot_auth\api" mkdir "C:\inetpub\wwwroot\iot_auth\api"

echo Web directories created.
echo.

REM Copy files
echo Copying files...
if exist production_dashboard.html (
    copy production_dashboard.html "C:\inetpub\wwwroot\iot_auth\"
    echo production_dashboard.html copied successfully.
) else (
    echo WARNING: production_dashboard.html not found
)

if exist production_api_postgresql.php (
    copy production_api_postgresql.php "C:\inetpub\wwwroot\iot_auth\api\production_api.php"
    echo production_api_postgresql.php copied successfully.
) else (
    echo WARNING: production_api_postgresql.php not found
)

echo.
echo Files copied successfully.
echo.

REM Test database connection
echo Testing database connection...
psql -U postgres -d iot_auth_matching -c "SELECT 'Database connection successful' as status, COUNT(*) as table_count FROM information_schema.tables WHERE table_schema = 'public';"

if %errorlevel% neq 0 (
    echo WARNING: Database connection test failed
) else (
    echo Database connection test successful.
)

echo.
echo ========================================
echo Setup completed successfully!
echo ========================================
echo.
echo Summary:
echo - Database: iot_auth_matching
echo - Web Root: C:\inetpub\wwwroot\iot_auth
echo - Dashboard: http://localhost/iot_auth/production_dashboard.html
echo - API: http://localhost/iot_auth/api/production_api.php
echo.
echo Next steps:
echo 1. Start your web server (Apache/IIS)
echo 2. Open the dashboard URL in your browser
echo 3. Test the production workflow
echo 4. Check the database for data
echo.
echo Support:
echo - Check POSTGRESQL_SETUP_README.md for detailed instructions
echo - Review PRODUCTION_DASHBOARD_GUIDE.md for usage guide
echo - Check database logs for any errors
echo.
pause
