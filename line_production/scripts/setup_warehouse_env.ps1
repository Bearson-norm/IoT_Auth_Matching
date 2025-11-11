# Setup Warehouse API Environment Variables
# PowerShell Script untuk Windows

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Warehouse API Setup" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if already set
if ($env:WAREHOUSE_API_URL) {
    Write-Host "Current configuration:" -ForegroundColor Yellow
    Write-Host "  WAREHOUSE_API_URL = $env:WAREHOUSE_API_URL"
    Write-Host "  WAREHOUSE_USERNAME = $env:WAREHOUSE_USERNAME"
    Write-Host ""
    $continue = Read-Host "Do you want to update? (y/n)"
    if ($continue -ne "y" -and $continue -ne "Y") {
        Write-Host "Setup cancelled." -ForegroundColor Yellow
        exit
    }
}

# Get Warehouse API URL
Write-Host "Enter Warehouse API Configuration:" -ForegroundColor Green
$warehouseUrl = Read-Host "Warehouse API URL (e.g., http://warehouse-api.example.com)"
if ([string]::IsNullOrWhiteSpace($warehouseUrl)) {
    Write-Host "Error: Warehouse API URL is required!" -ForegroundColor Red
    exit 1
}

# Get Username
$username = Read-Host "Username (default: foom)"
if ([string]::IsNullOrWhiteSpace($username)) {
    $username = "foom"
}

# Get Password
$securePassword = Read-Host "Password (default: foom)" -AsSecureString
if ($securePassword.Length -eq 0) {
    $password = "foom"
} else {
    $BSTR = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
    $password = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($BSTR)
}

# Set environment variables for current session
$env:WAREHOUSE_API_URL = $warehouseUrl
$env:WAREHOUSE_USERNAME = $username
$env:WAREHOUSE_PASSWORD = $password

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "  Configuration Set!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Environment variables set for current session:" -ForegroundColor Cyan
Write-Host "  WAREHOUSE_API_URL = $env:WAREHOUSE_API_URL"
Write-Host "  WAREHOUSE_USERNAME = $env:WAREHOUSE_USERNAME"
Write-Host "  WAREHOUSE_PASSWORD = [HIDDEN]"
Write-Host ""

# Ask if want to test
$test = Read-Host "Do you want to test the connection now? (y/n)"
if ($test -eq "y" -or $test -eq "Y") {
    Write-Host ""
    Write-Host "Testing connection..." -ForegroundColor Cyan
    Write-Host ""
    npm run test-warehouse
} else {
    Write-Host ""
    Write-Host "To test later, run: npm run test-warehouse" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Note: These variables are set for current PowerShell session only." -ForegroundColor Yellow
Write-Host "To make permanent, add to System Environment Variables or use .env file." -ForegroundColor Yellow
Write-Host ""



