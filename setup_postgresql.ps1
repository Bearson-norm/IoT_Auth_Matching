# IoT Authentication Matching System - PostgreSQL Setup Script
# PowerShell script untuk setup PostgreSQL di Windows

param(
    [string]$PostgreSQLPassword = "",
    [string]$DatabaseName = "iot_auth_matching",
    [string]$WebRoot = "C:\inetpub\wwwroot\iot_auth"
)

Write-Host "Setting up IoT Authentication Matching System with PostgreSQL..." -ForegroundColor Green
Write-Host "Date: $(Get-Date)" -ForegroundColor Gray

# Function untuk check command exists
function Test-Command($cmdname) {
    return [bool](Get-Command -Name $cmdname -ErrorAction SilentlyContinue)
}

# Function untuk run PostgreSQL command
function Invoke-PostgreSQL($sql, $database = $DatabaseName) {
    if ($PostgreSQLPassword) {
        $sql | psql -U postgres -d $database
    } else {
        $sql | psql -U postgres -d $database
    }
}

# Check prerequisites
Write-Host "Checking prerequisites..." -ForegroundColor Yellow

# Check PostgreSQL
if (Test-Command "psql") {
    Write-Host "PostgreSQL found" -ForegroundColor Green
    try {
        $psqlVersion = psql --version
        Write-Host "   Version: $psqlVersion" -ForegroundColor Gray
    } catch {
        Write-Host "   PostgreSQL found but may not be properly configured" -ForegroundColor Yellow
    }
} else {
    Write-Host "ERROR: PostgreSQL not found. Please install PostgreSQL first." -ForegroundColor Red
    Write-Host "   Download from: https://www.postgresql.org/download/windows/" -ForegroundColor Gray
    exit 1
}

# Check PHP
if (Test-Command "php") {
    Write-Host "PHP found" -ForegroundColor Green
    try {
        $phpVersion = php --version
        Write-Host "   Version: $($phpVersion.Split("`n")[0])" -ForegroundColor Gray
    } catch {
        Write-Host "   PHP found but may not be properly configured" -ForegroundColor Yellow
    }
} else {
    Write-Host "ERROR: PHP not found. Please install PHP first." -ForegroundColor Red
    Write-Host "   Download from: https://windows.php.net/" -ForegroundColor Gray
    Write-Host "   Or use XAMPP: https://www.apachefriends.org/" -ForegroundColor Gray
    exit 1
}

# Check if we're in the right directory
if (-not (Test-Path "database_schema_postgresql.sql")) {
    Write-Host "ERROR: database_schema_postgresql.sql not found in current directory" -ForegroundColor Red
    Write-Host "   Please run this script from the project directory" -ForegroundColor Gray
    exit 1
}

Write-Host "All prerequisites found" -ForegroundColor Green

# Create database
Write-Host "Creating database..." -ForegroundColor Yellow

$createDbSQL = @"
CREATE DATABASE $DatabaseName;
"@

try {
    if ($PostgreSQLPassword) {
        $createDbSQL | psql -U postgres
    } else {
        $createDbSQL | psql -U postgres
    }
    Write-Host "Database created successfully" -ForegroundColor Green
} catch {
    Write-Host "ERROR: Failed to create database" -ForegroundColor Red
    Write-Host "   Error: $_" -ForegroundColor Gray
    exit 1
}

# Run schema files
Write-Host "Running database schema..." -ForegroundColor Yellow

$schemaFiles = @(
    "database_schema_postgresql.sql",
    "production_procedures_postgresql.sql"
)

foreach ($file in $schemaFiles) {
    if (Test-Path $file) {
        Write-Host "Running $file..." -ForegroundColor Gray
        try {
            if ($PostgreSQLPassword) {
                Get-Content $file | psql -U postgres -d $DatabaseName
            } else {
                Get-Content $file | psql -U postgres -d $DatabaseName
            }
            Write-Host "$file completed" -ForegroundColor Green
        } catch {
            Write-Host "WARNING: Failed to run $file" -ForegroundColor Yellow
            Write-Host "Error: $_" -ForegroundColor Gray
        }
    } else {
        Write-Host "WARNING: $file not found, skipping..." -ForegroundColor Yellow
    }
}

# Create web directory structure
Write-Host "Creating web directory structure..." -ForegroundColor Yellow

try {
    New-Item -ItemType Directory -Path $WebRoot -Force | Out-Null
    New-Item -ItemType Directory -Path "$WebRoot\api" -Force | Out-Null
    Write-Host "Web directories created" -ForegroundColor Green
} catch {
    Write-Host "WARNING: Failed to create web directories" -ForegroundColor Yellow
    Write-Host "Error: $_" -ForegroundColor Gray
}

# Copy files
Write-Host "Copying files..." -ForegroundColor Yellow

$filesToCopy = @{
    "production_dashboard.html" = "$WebRoot\"
    "production_api_postgresql.php" = "$WebRoot\api\production_api.php"
}

foreach ($file in $filesToCopy.Keys) {
    if (Test-Path $file) {
        try {
            Copy-Item $file $filesToCopy[$file] -Force
            Write-Host "$file copied to $($filesToCopy[$file])" -ForegroundColor Green
        } catch {
            Write-Host "WARNING: Failed to copy $file" -ForegroundColor Yellow
            Write-Host "Error: $_" -ForegroundColor Gray
        }
    } else {
        Write-Host "WARNING: $file not found, skipping..." -ForegroundColor Yellow
    }
}

# Create configuration file
Write-Host "Creating configuration file..." -ForegroundColor Yellow

$configContent = @"
<?php
// IoT Authentication Matching System - PostgreSQL Configuration
// Generated on $(Get-Date)

// Database configuration
`$host = 'localhost';
`$port = '5432';
`$dbname = '$DatabaseName';
`$username = 'iot_app_user';
`$password = 'secure_password_here';

// API configuration
`$api_base_url = 'http://localhost/iot_auth/api/';

// Security configuration
`$cors_enabled = true;
`$debug_mode = false;

// Production configuration
`$production_mode = false;
`$log_level = 'INFO';

// Timezone
date_default_timezone_set('Asia/Jakarta');

// Error reporting
if (`$debug_mode) {
    error_reporting(E_ALL);
    ini_set('display_errors', 1);
} else {
    error_reporting(0);
    ini_set('display_errors', 0);
}
?>
"@

try {
    $configContent | Out-File -FilePath "$WebRoot\config.php" -Encoding UTF8
    Write-Host "Configuration file created" -ForegroundColor Green
} catch {
    Write-Host "WARNING: Failed to create configuration file" -ForegroundColor Yellow
    Write-Host "Error: $_" -ForegroundColor Gray
}

# Test database connection
Write-Host "Testing database connection..." -ForegroundColor Yellow

$testSQL = @"
SELECT 'Database connection successful' as status, COUNT(*) as table_count FROM information_schema.tables WHERE table_schema = 'public';
"@

try {
    if ($PostgreSQLPassword) {
        $result = $testSQL | psql -U postgres -d $DatabaseName
    } else {
        $result = $testSQL | psql -U postgres -d $DatabaseName
    }
    Write-Host "Database connection successful" -ForegroundColor Green
} catch {
    Write-Host "WARNING: Database connection test failed" -ForegroundColor Yellow
    Write-Host "Error: $_" -ForegroundColor Gray
}

# Final summary
Write-Host "Setup completed!" -ForegroundColor Green
Write-Host ""
Write-Host "Summary:" -ForegroundColor Cyan
Write-Host "Database: $DatabaseName" -ForegroundColor Gray
Write-Host "Web Root: $WebRoot" -ForegroundColor Gray
Write-Host "Dashboard: http://localhost/iot_auth/production_dashboard.html" -ForegroundColor Gray
Write-Host "API: http://localhost/iot_auth/api/production_api.php" -ForegroundColor Gray

Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "1. Start your web server (Apache/IIS)" -ForegroundColor Gray
Write-Host "2. Open the dashboard URL in your browser" -ForegroundColor Gray
Write-Host "3. Test the production workflow" -ForegroundColor Gray
Write-Host "4. Check the database for data" -ForegroundColor Gray

Write-Host ""
Write-Host "Support:" -ForegroundColor Yellow
Write-Host "- Check POSTGRESQL_SETUP_README.md for detailed instructions" -ForegroundColor Gray
Write-Host "- Review PRODUCTION_DASHBOARD_GUIDE.md for usage guide" -ForegroundColor Gray
Write-Host "- Check database logs for any errors" -ForegroundColor Gray

Write-Host ""
Write-Host "Setup completed at $(Get-Date)" -ForegroundColor Green
