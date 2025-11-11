/**
 * Test Script untuk Odoo API
 * Script untuk testing semua endpoint Odoo API
 */

const OdooService = require('../services/odooService');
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

async function testConnection(service) {
    logSection('Test 0: Connection Test');
    
    try {
        const result = await service.testConnection();
        
        if (result.success) {
            logSuccess(result.message);
            logInfo(`Base URL: ${result.baseURL}`);
            logInfo(`Has Session: ${result.hasSession ? 'Yes' : 'No'}`);
            if (!result.hasSession) {
                logWarning('No session ID configured. Some requests may fail.');
            }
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

async function testSearchStockPicking(service) {
    logSection('Test 1: Search Stock Picking (All)');
    
    try {
        logInfo('Searching stock.picking without filter...');
        const result = await service.searchStockPicking([], null, 10, 0);
        
        logSuccess(`Request successful! Found ${result.length} record(s)`);
        
        if (result.length > 0) {
            logInfo('\nFirst record:');
            console.log(JSON.stringify(result[0], null, 2));
        }
        
        return true;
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

async function testGetStockPickingByType(service) {
    logSection('Test 2: Get Stock Picking by Type (picking_type_id = 347)');
    
    try {
        const pickingTypeId = 347;
        logInfo(`Searching stock.picking with picking_type_id = ${pickingTypeId}...`);
        
        const result = await service.getStockPickingByType(pickingTypeId, null, 10, 0);
        
        logSuccess(`Request successful! Found ${result.length} record(s)`);
        
        if (result.length > 0) {
            logInfo('\nFirst record:');
            console.log(JSON.stringify(result[0], null, 2));
            
            // Show move_ids_without_package if available
            if (result[0].move_ids_without_package && result[0].move_ids_without_package.length > 0) {
                logInfo(`\nMove IDs: ${result[0].move_ids_without_package.join(', ')}`);
            }
        }
        
        return true;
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

async function testSearchStockMove(service) {
    logSection('Test 3: Search Stock Move by IDs');
    
    try {
        // First get some picking to get move IDs
        logInfo('Getting stock.picking first to extract move IDs...');
        const pickings = await service.searchStockPicking([], null, 5, 0);
        
        if (pickings.length === 0) {
            logWarning('No pickings found. Cannot test stock.move search.');
            return false;
        }
        
        // Extract move IDs from first picking
        const firstPicking = pickings[0];
        if (!firstPicking.move_ids_without_package || firstPicking.move_ids_without_package.length === 0) {
            logWarning('No move_ids_without_package found in picking. Trying with sample IDs...');
            // Use sample IDs from the user's message
            const sampleMoveIds = [10123, 10124];
            logInfo(`Using sample move IDs: ${sampleMoveIds.join(', ')}`);
            
            const result = await service.searchStockMove(sampleMoveIds);
            
            logSuccess(`Request successful! Found ${result.length} record(s)`);
            
            if (result.length > 0) {
                logInfo('\nFirst record:');
                console.log(JSON.stringify(result[0], null, 2));
            }
            
            return true;
        }
        
        const moveIds = firstPicking.move_ids_without_package.slice(0, 5); // Limit to 5
        logInfo(`Searching stock.move with IDs: ${moveIds.join(', ')}`);
        
        const result = await service.searchStockMove(moveIds);
        
        logSuccess(`Request successful! Found ${result.length} record(s)`);
        
        if (result.length > 0) {
            logInfo('\nFirst record:');
            console.log(JSON.stringify(result[0], null, 2));
        }
        
        return true;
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

async function testGetStockPickingWithMoves(service) {
    logSection('Test 4: Get Stock Picking with Moves');
    
    try {
        logInfo('Getting stock.picking with picking_type_id = 347 and their moves...');
        
        const domain = [["picking_type_id", "=", 347]];
        const result = await service.getStockPickingWithMoves(domain, 5, 0);
        
        logSuccess(`Request successful!`);
        logInfo(`Found ${result.pickings.length} picking(s)`);
        logInfo(`Found ${result.moves.length} move(s)`);
        
        if (result.pickings.length > 0) {
            const firstPicking = result.pickings[0];
            logInfo('\nFirst picking with moves:');
            console.log(JSON.stringify({
                id: firstPicking.id,
                name: firstPicking.name,
                origin: firstPicking.origin,
                state: firstPicking.state,
                moves_count: firstPicking.moves ? firstPicking.moves.length : 0,
                moves: firstPicking.moves || []
            }, null, 2));
        }
        
        return true;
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

async function testGetStockMoveFromPicking(service) {
    logSection('Test 5: Get Stock Move from Picking Records');
    
    try {
        logInfo('Getting stock.picking records first...');
        const pickings = await service.searchStockPicking([], null, 3, 0);
        
        if (pickings.length === 0) {
            logWarning('No pickings found. Cannot test.');
            return false;
        }
        
        logInfo(`Found ${pickings.length} picking(s). Getting their moves...`);
        const result = await service.getStockMoveFromPicking(pickings);
        
        logSuccess(`Request successful!`);
        logInfo(`Processed ${result.pickings.length} picking(s)`);
        logInfo(`Found ${result.moves.length} unique move(s)`);
        
        if (result.pickings.length > 0 && result.pickings[0].moves) {
            logInfo('\nFirst picking with moves:');
            console.log(JSON.stringify({
                picking_id: result.pickings[0].id,
                picking_name: result.pickings[0].name,
                moves_count: result.pickings[0].moves.length,
                moves: result.pickings[0].moves
            }, null, 2));
        }
        
        return true;
    } catch (error) {
        logError(`Failed: ${error.error || error.message}`);
        if (error.status) {
            logInfo(`HTTP Status: ${error.status}`);
        }
        return false;
    }
}

async function runAllTests() {
    console.clear();
    log('='.repeat(60), 'bright');
    log('  Odoo API Testing Script', 'bright');
    log('='.repeat(60), 'bright');
    
    // Get configuration
    const baseURL = process.env.ODOO_API_URL || config.odoo?.baseURL || 'https://foomx.odoo.com';
    const sessionId = process.env.ODOO_SESSION_ID || config.odoo?.sessionId || null;
    
    logInfo(`Base URL: ${baseURL}`);
    if (sessionId) {
        logInfo(`Session ID: ${sessionId.substring(0, 20)}...`);
    } else {
        logWarning('No session ID configured!');
        logInfo('Please set ODOO_SESSION_ID environment variable or configure in config.js');
        logInfo('\nExample:');
        logInfo('  export ODOO_SESSION_ID=your_session_id_here');
        logInfo('  node test_odoo_api.js');
        logInfo('\n⚠️  Continuing without session ID (some requests may fail)...\n');
    }
    
    const service = new OdooService(baseURL, sessionId);
    
    const results = {
        connection: false,
        searchStockPicking: false,
        getStockPickingByType: false,
        searchStockMove: false,
        getStockPickingWithMoves: false,
        getStockMoveFromPicking: false
    };
    
    // Test connection first
    results.connection = await testConnection(service);
    
    if (!results.connection) {
        logError('\nConnection failed! Please check your configuration.');
        logInfo('Skipping other tests...');
        process.exit(1);
    }
    
    // Test stock.picking endpoints
    results.searchStockPicking = await testSearchStockPicking(service);
    await new Promise(resolve => setTimeout(resolve, 500)); // Small delay between requests
    
    results.getStockPickingByType = await testGetStockPickingByType(service);
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Test stock.move endpoints
    results.searchStockMove = await testSearchStockMove(service);
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Test combined endpoints
    results.getStockPickingWithMoves = await testGetStockPickingWithMoves(service);
    await new Promise(resolve => setTimeout(resolve, 500));
    
    results.getStockMoveFromPicking = await testGetStockMoveFromPicking(service);
    
    // Summary
    logSection('Test Summary');
    
    const totalTests = Object.keys(results).length;
    const passedTests = Object.values(results).filter(r => r === true).length;
    
    console.log('\nResults:');
    Object.entries(results).forEach(([test, passed]) => {
        const status = passed ? '✅ PASS' : '❌ FAIL';
        const color = passed ? 'green' : 'red';
        log(`  ${test.padEnd(35)} ${status}`, color);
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

module.exports = { runAllTests, OdooService };

