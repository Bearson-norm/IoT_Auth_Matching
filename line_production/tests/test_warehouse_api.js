/**
 * Test Script untuk Warehouse API
 * Script untuk testing semua endpoint warehouse API
 */

const WarehouseService = require('../services/warehouseService');
const config = require('../config');

// Warna untuk console output
const colors = {
    reset: '\x1b[0m',
    bright: '\x1b[1m',
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
    console.log(`${colors[color]}${message}${colors.reset}`);
}

function logSection(title) {
    console.log('\n' + '='.repeat(60));
    log(title, 'bright');
    console.log('='.repeat(60));
}

function logSuccess(message) {
    log(`✅ ${message}`, 'green');
}

function logError(message) {
    log(`❌ ${message}`, 'red');
}

function logInfo(message) {
    log(`ℹ️  ${message}`, 'cyan');
}

function logWarning(message) {
    log(`⚠️  ${message}`, 'yellow');
}

async function testGetToken(service) {
    logSection('Test 1: Get Token');
    
    try {
        logInfo('Requesting token...');
        const token = await service.getToken();
        
        if (token) {
            logSuccess(`Token received: ${token.substring(0, 50)}...`);
            logInfo(`Token length: ${token.length} characters`);
            return true;
        } else {
            logError('Token is empty');
            return false;
        }
    } catch (error) {
        logError(`Failed to get token: ${error.error || error.message}`);
        if (error.status) {
            logInfo(`HTTP Status: ${error.status}`);
        }
        return false;
    }
}

async function testVendorByMarketingId(service) {
    logSection('Test 2: Get Vendor by Marketing ID');
    
    try {
        const marketingId = 'FBAS77558981';
        logInfo(`Testing with marketing_id: ${marketingId}`);
        
        const result = await service.getVendorByMarketingId(marketingId, 1, 1, 'WMS');
        
        logSuccess('Request successful!');
        console.log('\nResponse:');
        console.log(JSON.stringify(result, null, 2));
        
        if (result.success && result.data && result.data.length > 0) {
            logSuccess(`Found ${result.data.length} record(s)`);
            return true;
        } else {
            logWarning('No data found or unexpected response format');
            return false;
        }
    } catch (error) {
        logError(`Failed: ${error.error || error.message}`);
        if (error.status) {
            logInfo(`HTTP Status: ${error.status}`);
        }
        if (error.data) {
            console.log('\nError Response:');
            console.log(JSON.stringify(error.data, null, 2));
        }
        return false;
    }
}

async function testVendorBySerial(service) {
    logSection('Test 3: Get Vendor by Serial');
    
    try {
        const serial = '1300300624';
        logInfo(`Testing with serial: ${serial}`);
        
        const result = await service.getVendorBySerial(serial, 1, 1);
        
        logSuccess('Request successful!');
        console.log('\nResponse:');
        console.log(JSON.stringify(result, null, 2));
        
        if (result.success && result.data && result.data.length > 0) {
            logSuccess(`Found ${result.data.length} record(s)`);
            return true;
        } else {
            logWarning('No data found or unexpected response format');
            return false;
        }
    } catch (error) {
        logError(`Failed: ${error.error || error.message}`);
        if (error.status) {
            logInfo(`HTTP Status: ${error.status}`);
        }
        if (error.data) {
            console.log('\nError Response:');
            console.log(JSON.stringify(error.data, null, 2));
        }
        return false;
    }
}

async function testVendorByDeliveryDate(service) {
    logSection('Test 4: Get Vendor by Delivery Date');
    
    try {
        const deliveryDate = '2023-05-20';
        logInfo(`Testing with delivery_date: ${deliveryDate}`);
        
        const result = await service.getVendorByDeliveryDate(deliveryDate, 1, 1);
        
        logSuccess('Request successful!');
        console.log('\nResponse:');
        console.log(JSON.stringify(result, null, 2));
        
        if (result.success && result.data && result.data.length > 0) {
            logSuccess(`Found ${result.data.length} record(s)`);
            return true;
        } else {
            logWarning('No data found or unexpected response format');
            return false;
        }
    } catch (error) {
        logError(`Failed: ${error.error || error.message}`);
        if (error.status) {
            logInfo(`HTTP Status: ${error.status}`);
        }
        if (error.data) {
            console.log('\nError Response:');
            console.log(JSON.stringify(error.data, null, 2));
        }
        return false;
    }
}

async function testRepackingByAuthenticityId(service) {
    logSection('Test 5: Get Repacking by Authenticity ID');
    
    try {
        const authenticityId = '01024585539';
        logInfo(`Testing with authenticity_id: ${authenticityId}`);
        logInfo('This endpoint requires authentication token');
        
        const result = await service.getRepackingByAuthenticityId(authenticityId, 'CRM');
        
        logSuccess('Request successful!');
        console.log('\nResponse:');
        console.log(JSON.stringify(result, null, 2));
        
        if (result.success) {
            logSuccess('Repacking data retrieved');
            return true;
        } else {
            logWarning('No repacking data found or unexpected response format');
            return false;
        }
    } catch (error) {
        logError(`Failed: ${error.error || error.message}`);
        if (error.status) {
            logInfo(`HTTP Status: ${error.status}`);
        }
        if (error.data) {
            console.log('\nError Response:');
            console.log(JSON.stringify(error.data, null, 2));
        }
        return false;
    }
}

async function testConnection(service) {
    logSection('Test 0: Connection Test');
    
    try {
        const result = await service.testConnection();
        
        if (result.success) {
            logSuccess(result.message);
            logInfo(`Base URL: ${result.baseURL}`);
            return true;
        } else {
            logError(result.message);
            logInfo(`Base URL: ${result.baseURL}`);
            if (result.error) {
                console.log('\nError details:');
                console.log(JSON.stringify(result.error, null, 2));
            }
            return false;
        }
    } catch (error) {
        logError(`Connection test failed: ${error.message}`);
        return false;
    }
}

async function runAllTests() {
    console.clear();
    log('='.repeat(60), 'bright');
    log('  Warehouse API Testing Script', 'bright');
    log('='.repeat(60), 'bright');
    
    // Get configuration
    const baseURL = process.env.WAREHOUSE_API_URL || config.warehouse?.baseURL || '';
    const username = process.env.WAREHOUSE_USERNAME || config.warehouse?.username || 'foom';
    
    if (!baseURL) {
        logError('Warehouse API URL not configured!');
        logInfo('Please set WAREHOUSE_API_URL environment variable or configure in config.js');
        logInfo('\nExample:');
        logInfo('  export WAREHOUSE_API_URL=http://warehouse-api.example.com');
        logInfo('  node test_warehouse_api.js');
        process.exit(1);
    }
    
    logInfo(`Base URL: ${baseURL}`);
    logInfo(`Username: ${username}`);
    logInfo('Starting tests...\n');
    
    const service = new WarehouseService();
    
    const results = {
        connection: false,
        getToken: false,
        vendorByMarketingId: false,
        vendorBySerial: false,
        vendorByDeliveryDate: false,
        repacking: false
    };
    
    // Test connection first
    results.connection = await testConnection(service);
    
    if (!results.connection) {
        logError('\nConnection failed! Please check your configuration.');
        logInfo('Skipping other tests...');
        process.exit(1);
    }
    
    // Test get token
    results.getToken = await testGetToken(service);
    
    if (!results.getToken) {
        logWarning('\nToken retrieval failed! Some tests may fail.');
    }
    
    // Test vendor endpoints
    results.vendorByMarketingId = await testVendorByMarketingId(service);
    await new Promise(resolve => setTimeout(resolve, 500)); // Small delay between requests
    
    results.vendorBySerial = await testVendorBySerial(service);
    await new Promise(resolve => setTimeout(resolve, 500));
    
    results.vendorByDeliveryDate = await testVendorByDeliveryDate(service);
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Test repacking (requires token)
    if (results.getToken) {
        results.repacking = await testRepackingByAuthenticityId(service);
    } else {
        logWarning('\nSkipping repacking test (no token)');
    }
    
    // Summary
    logSection('Test Summary');
    
    const totalTests = Object.keys(results).length;
    const passedTests = Object.values(results).filter(r => r === true).length;
    
    console.log('\nResults:');
    Object.entries(results).forEach(([test, passed]) => {
        const status = passed ? '✅ PASS' : '❌ FAIL';
        const color = passed ? 'green' : 'red';
        log(`  ${test.padEnd(30)} ${status}`, color);
    });
    
    console.log('\n' + '-'.repeat(60));
    log(`Total: ${passedTests}/${totalTests} tests passed`, passedTests === totalTests ? 'green' : 'yellow');
    console.log('-'.repeat(60) + '\n');
    
    if (passedTests === totalTests) {
        logSuccess('All tests passed! 🎉');
        process.exit(0);
    } else {
        logWarning('Some tests failed. Please check the errors above.');
        process.exit(1);
    }
}

// Run tests
if (require.main === module) {
    runAllTests().catch(error => {
        logError(`\nUnexpected error: ${error.message}`);
        console.error(error);
        process.exit(1);
    });
}

module.exports = { runAllTests, WarehouseService };



