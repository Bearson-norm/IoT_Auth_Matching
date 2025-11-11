/**
 * Test Warehouse API Connection
 * Script untuk test koneksi dan mendapatkan data valid dari warehouse API
 */

const WarehouseService = require('../services/warehouseService');
const config = require('../config');

// Colors
const colors = {
    reset: '\x1b[0m',
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    cyan: '\x1b[36m',
    blue: '\x1b[34m'
};

function log(message, color = 'reset') {
    console.log(`${colors[color]}${message}${colors.reset}`);
}

async function testConnection() {
    console.log('\n' + '='.repeat(60));
    log('  Warehouse API Connection Test', 'cyan');
    console.log('='.repeat(60) + '\n');

    const warehouseService = new WarehouseService();
    
    // Check configuration
    log('Configuration:', 'cyan');
    log(`  Base URL: ${warehouseService.baseURL || '(not set)'}`, 
        warehouseService.baseURL ? 'green' : 'red');
    log(`  Username: ${warehouseService.username}`, 'cyan');
    log(`  Password: ${warehouseService.password.replace(/./g, '*')}`, 'cyan');
    console.log('');

    if (!warehouseService.baseURL) {
        log('❌ Warehouse API URL not configured!', 'red');
        log('Please set WAREHOUSE_API_URL environment variable or configure in config.js', 'yellow');
        return;
    }

    // Test 1: Connection Test
    log('Test 1: Connection Test', 'cyan');
    try {
        const connResult = await warehouseService.testConnection();
        if (connResult.success) {
            log('✅ Connection successful!', 'green');
        } else {
            log(`❌ Connection failed: ${connResult.message}`, 'red');
            return;
        }
    } catch (error) {
        log(`❌ Connection error: ${error.message}`, 'red');
        return;
    }
    console.log('');

    // Test 2: Get Token
    log('Test 2: Get Authentication Token', 'cyan');
    try {
        const token = await warehouseService.getToken();
        if (token) {
            log('✅ Token received successfully', 'green');
            log(`   Token: ${token.substring(0, 50)}...`, 'cyan');
        } else {
            log('❌ Token is empty', 'red');
        }
    } catch (error) {
        log(`❌ Error getting token: ${error.error || error.message}`, 'red');
    }
    console.log('');

    // Test 3: Try to find valid data
    log('Test 3: Finding Valid Data', 'cyan');
    log('Trying different dates to find available data...', 'yellow');
    
    const datesToTry = [];
    const today = new Date();
    for (let i = 0; i < 30; i++) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        datesToTry.push(date.toISOString().split('T')[0]);
    }

    let foundData = false;
    for (const date of datesToTry) {
        try {
            log(`   Trying date: ${date}...`, 'cyan');
            const result = await warehouseService.getVendorByDeliveryDate(date, 5, 1);
            
            if (result.success && result.data && result.data.length > 0) {
                log(`   ✅ Found ${result.data.length} vendor(s) for date ${date}`, 'green');
                console.log('\n   Sample data:');
                result.data.slice(0, 3).forEach((vendor, idx) => {
                    console.log(`   ${idx + 1}. Marketing ID: ${vendor.marketing_code || 'N/A'}`);
                    console.log(`      Serial: ${vendor.serial || 'N/A'}`);
                    console.log(`      Vendor: ${vendor.nama_vendor || vendor.vendor_name || 'N/A'}`);
                    console.log(`      Roll: ${vendor.roll || 'N/A'}`);
                    console.log('');
                });
                foundData = true;
                break;
            }
        } catch (error) {
            // Continue to next date
        }
    }

    if (!foundData) {
        log('   ⚠️  No data found for the last 30 days', 'yellow');
        log('   This might mean:', 'yellow');
        log('      - No vendor data in warehouse system', 'yellow');
        log('      - Data format is different than expected', 'yellow');
        log('      - Warehouse API requires different parameters', 'yellow');
    }
    console.log('');

    // Test 4: Test with sample marketing ID
    log('Test 4: Test with Sample Marketing ID', 'cyan');
    const testMarketingId = 'FBAS77558981';
    log(`   Testing with: ${testMarketingId}`, 'cyan');
    try {
        const result = await warehouseService.getVendorByMarketingId(testMarketingId, 1, 1, 'WMS');
        if (result.success && result.data && result.data.length > 0) {
            log('   ✅ Data found!', 'green');
            console.log('   Data:', JSON.stringify(result.data[0], null, 2));
        } else {
            log(`   ❌ Not found: ${result.error || 'No data'}`, 'red');
            log('   This is normal if the marketing ID does not exist in warehouse', 'yellow');
        }
    } catch (error) {
        log(`   ❌ Error: ${error.error || error.message}`, 'red');
    }
    console.log('');

    // Summary
    console.log('='.repeat(60));
    log('  Test Summary', 'cyan');
    console.log('='.repeat(60));
    log('✅ Connection test completed', 'green');
    log('💡 If no data found, check:', 'yellow');
    log('   1. Warehouse API URL is correct', 'yellow');
    log('   2. Data exists in warehouse system', 'yellow');
    log('   3. Credentials are correct', 'yellow');
    log('   4. Network/firewall allows connection', 'yellow');
    console.log('');
}

// Run test
if (require.main === module) {
    testConnection().catch(error => {
        log(`\nUnexpected error: ${error.message}`, 'red');
        console.error(error);
        process.exit(1);
    });
}

module.exports = { testConnection };

