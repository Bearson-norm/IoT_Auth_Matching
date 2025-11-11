/**
 * Script untuk mendapatkan Nomor MO (Manufacturing Order) Produksi
 * Dari Warehouse API dan/atau Odoo API
 */

const WarehouseMOService = require('../services/warehouseMOService');
const config = require('../config');

// Colors
const colors = {
    reset: '\x1b[0m',
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    cyan: '\x1b[36m',
    blue: '\x1b[34m',
    bright: '\x1b[1m'
};

function log(message, color = 'reset') {
    console.log(`${colors[color]}${message}${colors.reset}`);
}

/**
 * Get MO List from Warehouse API
 * Extract MO number dari vendor data
 */
async function getMOFromWarehouse(options = {}) {
    const {
        date = null,
        days = 30,
        limit = 100
    } = options;

    console.log('\n' + '='.repeat(70));
    log('  Get MO List from Warehouse API', 'bright');
    console.log('='.repeat(70) + '\n');

    const moService = new WarehouseMOService();

    // Determine dates to search
    const datesToSearch = [];
    if (date) {
        datesToSearch.push(date);
    } else {
        const today = new Date();
        for (let i = 0; i < days; i++) {
            const searchDate = new Date(today);
            searchDate.setDate(searchDate.getDate() - i);
            datesToSearch.push(searchDate.toISOString().split('T')[0]);
        }
    }

    log(`Searching ${datesToSearch.length} date(s) for MO numbers...`, 'cyan');
    console.log('');

    const allMOs = new Map();
    let foundCount = 0;

    for (const searchDate of datesToSearch) {
        try {
            log(`📅 Searching date: ${searchDate}...`, 'cyan');
            
            const result = await moService.getMOListByDate(searchDate);

            if (result.success && result.data && result.data.length > 0) {
                result.data.forEach(mo => {
                    const key = mo.mo_number;
                    if (!allMOs.has(key)) {
                        allMOs.set(key, {
                            mo_number: mo.mo_number,
                            marketing_code: mo.marketing_code,
                            sku_name: mo.sku_name,
                            vendor_name: mo.vendor_name,
                            delivery_date: mo.delivery_date,
                            authenticity_start: mo.authenticity_start,
                            authenticity_end: mo.authenticity_end,
                            roll: mo.roll,
                            source: 'warehouse'
                        });
                        foundCount++;
                    }
                });
                log(`   ✅ Found ${result.data.length} MO(s)`, 'green');
            } else {
                log(`   ⚠️  No MO found`, 'yellow');
            }
        } catch (error) {
            log(`   ❌ Error: ${error.message}`, 'red');
        }
        
        await new Promise(resolve => setTimeout(resolve, 200));
    }

    return Array.from(allMOs.values());
}

/**
 * Get MO List from Odoo API (if available)
 */
async function getMOFromOdoo(options = {}) {
    try {
        // Check if Odoo service is available
        let OdooService;
        try {
            OdooService = require('../services/odooService');
        } catch (e) {
            log('⚠️  Odoo service not available', 'yellow');
            return [];
        }

        console.log('\n' + '='.repeat(70));
        log('  Get MO List from Odoo API', 'bright');
        console.log('='.repeat(70) + '\n');

        const odooService = new OdooService();
        
        // Test connection
        const connResult = await odooService.testConnection();
        if (!connResult.success) {
            log('❌ Odoo API connection failed', 'red');
            return [];
        }

        log('✅ Odoo API connected', 'green');
        console.log('');

        // Search for production pickings (picking_type_id = 347 is production)
        log('Searching for production MO...', 'cyan');
        
        const domain = [["picking_type_id", "=", 347]]; // Production picking type
        const pickings = await odooService.searchStockPicking(domain, null, 100, 0);

        if (pickings.length === 0) {
            log('⚠️  No production pickings found', 'yellow');
            return [];
        }

        log(`✅ Found ${pickings.length} production picking(s)`, 'green');
        console.log('');

        // Extract MO numbers from pickings
        const moList = [];
        const seenMOs = new Set();

        pickings.forEach(picking => {
            // MO number biasanya di field 'origin'
            const moNumber = picking.origin;
            
            if (moNumber && !seenMOs.has(moNumber)) {
                seenMOs.add(moNumber);
                moList.push({
                    mo_number: moNumber,
                    picking_name: picking.name,
                    state: picking.state,
                    scheduled_date: picking.scheduled_date,
                    date_done: picking.date_done,
                    location_from: picking.location_id ? picking.location_id[1] : null,
                    location_to: picking.location_dest_id ? picking.location_dest_id[1] : null,
                    source: 'odoo'
                });
            }
        });

        return moList;
    } catch (error) {
        log(`❌ Error getting MO from Odoo: ${error.message}`, 'red');
        return [];
    }
}

/**
 * Combine MO from multiple sources
 */
async function getAllMOList(options = {}) {
    const {
        date = null,
        days = 30,
        source = 'all', // 'warehouse', 'odoo', 'all'
        outputFormat = 'table',
        saveToFile = false,
        filename = null
    } = options;

    console.log('\n' + '='.repeat(70));
    log('  Get Manufacturing Order (MO) List', 'bright');
    console.log('='.repeat(70) + '\n');

    let warehouseMOs = [];
    let odooMOs = [];

    // Get from Warehouse
    if (source === 'all' || source === 'warehouse') {
        warehouseMOs = await getMOFromWarehouse({ date, days });
    }

    // Get from Odoo
    if (source === 'all' || source === 'odoo') {
        odooMOs = await getMOFromOdoo();
    }

    // Combine and deduplicate
    const allMOs = new Map();
    
    warehouseMOs.forEach(mo => {
        allMOs.set(mo.mo_number, mo);
    });

    odooMOs.forEach(mo => {
        if (!allMOs.has(mo.mo_number)) {
            allMOs.set(mo.mo_number, mo);
        } else {
            // Merge data from both sources
            const existing = allMOs.get(mo.mo_number);
            allMOs.set(mo.mo_number, {
                ...existing,
                ...mo,
                source: 'both'
            });
        }
    });

    const moList = Array.from(allMOs.values());

    // Output
    console.log('='.repeat(70));
    log('  Results Summary', 'bright');
    console.log('='.repeat(70));
    log(`Total unique MO found: ${moList.length}`, 'green');
    log(`  - From Warehouse: ${warehouseMOs.length}`, 'cyan');
    log(`  - From Odoo: ${odooMOs.length}`, 'cyan');
    console.log('');

    if (moList.length === 0) {
        log('❌ No MO found!', 'red');
        log('', 'reset');
        log('Possible reasons:', 'yellow');
        log('  1. No production data in warehouse/Odoo system', 'yellow');
        log('  2. Date range does not contain any MO', 'yellow');
        log('  3. API connection issues', 'yellow');
        console.log('');
        return [];
    }

    // Output based on format
    if (outputFormat === 'json') {
        console.log(JSON.stringify(moList, null, 2));
    } else if (outputFormat === 'csv') {
        console.log('MO Number,Marketing Code,SKU Name,Vendor Name,Delivery Date,Source,State');
        moList.forEach(mo => {
            console.log(`"${mo.mo_number}","${mo.marketing_code || ''}","${mo.sku_name || ''}","${mo.vendor_name || ''}","${mo.delivery_date || ''}","${mo.source || ''}","${mo.state || ''}"`);
        });
    } else {
        // Table format
        console.log('='.repeat(70));
        log('  MO List', 'bright');
        console.log('='.repeat(70));
        console.log('');

        moList.forEach((mo, index) => {
            log(`${index + 1}. MO Number: ${mo.mo_number}`, 'cyan');
            if (mo.marketing_code) {
                log(`   Marketing Code: ${mo.marketing_code}`, 'cyan');
            }
            if (mo.sku_name) {
                log(`   SKU Name: ${mo.sku_name}`, 'green');
            }
            if (mo.vendor_name) {
                log(`   Vendor: ${mo.vendor_name}`, 'cyan');
            }
            if (mo.delivery_date) {
                log(`   Delivery Date: ${mo.delivery_date}`, 'cyan');
            }
            if (mo.state) {
                log(`   State: ${mo.state}`, mo.state === 'done' ? 'green' : 'yellow');
            }
            log(`   Source: ${mo.source}`, 'cyan');
            console.log('');
        });
    }

    // Save to file
    if (saveToFile) {
        const fs = require('fs');
        const file = filename || `mo_list_${new Date().toISOString().split('T')[0]}.json`;
        fs.writeFileSync(file, JSON.stringify(moList, null, 2));
        log(`✅ Data saved to: ${file}`, 'green');
        console.log('');
    }

    return moList;
}

// CLI usage
if (require.main === module) {
    const args = process.argv.slice(2);
    
    const options = {
        date: null,
        days: 30,
        source: 'all', // 'warehouse', 'odoo', 'all'
        outputFormat: 'table',
        saveToFile: false,
        filename: null
    };

    // Parse arguments
    for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        if (arg === '--date' && args[i + 1]) {
            options.date = args[i + 1];
            i++;
        } else if (arg === '--days' && args[i + 1]) {
            options.days = parseInt(args[i + 1]);
            i++;
        } else if (arg === '--source' && args[i + 1]) {
            options.source = args[i + 1]; // 'warehouse', 'odoo', 'all'
            i++;
        } else if (arg === '--format' && args[i + 1]) {
            options.outputFormat = args[i + 1];
            i++;
        } else if (arg === '--save') {
            options.saveToFile = true;
            if (args[i + 1] && !args[i + 1].startsWith('--')) {
                options.filename = args[i + 1];
                i++;
            }
        } else if (arg === '--help' || arg === '-h') {
            console.log('\nUsage: node get_mo_list.js [options]\n');
            console.log('Options:');
            console.log('  --date YYYY-MM-DD    Search specific date (default: last 30 days)');
            console.log('  --days N             Search last N days (default: 30)');
            console.log('  --source SOURCE      Source: warehouse, odoo, all (default: all)');
            console.log('  --format FORMAT      Output format: table, json, csv (default: table)');
            console.log('  --save [filename]    Save to JSON file');
            console.log('  --help, -h           Show this help\n');
            console.log('Examples:');
            console.log('  node get_mo_list.js');
            console.log('  node get_mo_list.js --source warehouse --days 7');
            console.log('  node get_mo_list.js --source odoo');
            console.log('  node get_mo_list.js --date 2024-11-10 --format json --save mo_list.json\n');
            process.exit(0);
        }
    }

    getAllMOList(options).catch(error => {
        log(`\n❌ Error: ${error.message}`, 'red');
        console.error(error);
        process.exit(1);
    });
}

module.exports = { getAllMOList, getMOFromWarehouse, getMOFromOdoo };

