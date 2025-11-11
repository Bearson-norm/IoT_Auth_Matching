/**
 * Script untuk mendapatkan list Marketing ID dan Nama Vendor dari Warehouse API
 * Menampilkan semua marketing_id dan vendor yang tersedia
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
    blue: '\x1b[34m',
    bright: '\x1b[1m'
};

function log(message, color = 'reset') {
    console.log(`${colors[color]}${message}${colors.reset}`);
}

async function getVendorList(options = {}) {
    const {
        date = null,
        days = 30,
        limit = 100,
        outputFormat = 'table' // 'table', 'json', 'csv'
    } = options;

    console.log('\n' + '='.repeat(70));
    log('  Get Marketing ID & Vendor List from Warehouse API', 'bright');
    console.log('='.repeat(70) + '\n');

    const warehouseService = new WarehouseService();

    // Check configuration
    if (!warehouseService.baseURL) {
        log('❌ Warehouse API URL not configured!', 'red');
        log('Please set WAREHOUSE_API_URL environment variable or configure in config.js', 'yellow');
        return;
    }

    log(`Base URL: ${warehouseService.baseURL}`, 'cyan');
    console.log('');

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

    log(`Searching ${datesToSearch.length} date(s)...`, 'cyan');
    console.log('');

    // Collect all vendors
    const allVendors = new Map(); // Use Map to avoid duplicates
    let totalRequests = 0;
    let successRequests = 0;
    let foundVendors = 0;

    for (const searchDate of datesToSearch) {
        try {
            totalRequests++;
            log(`📅 Searching date: ${searchDate}...`, 'cyan');
            
            // Get vendor data by delivery date
            const result = await warehouseService.getVendorByDeliveryDate(searchDate, limit, 1);

            if (result.success && result.data && result.data.length > 0) {
                successRequests++;
                foundVendors += result.data.length;
                
                result.data.forEach(vendor => {
                    const key = vendor.marketing_code || vendor.serial || 'unknown';
                    
                    if (!allVendors.has(key)) {
                        allVendors.set(key, {
                            marketing_id: vendor.marketing_code || 'N/A',
                            serial: vendor.serial || 'N/A',
                            vendor_name: vendor.nama_vendor || vendor.vendor_name || 'N/A',
                            delivery_date: vendor.tanggal_kirim || vendor.delivery_date || searchDate,
                            roll: vendor.roll || 'N/A',
                            authenticity_start: vendor.roll_start_code || vendor.authenticity_code || 'N/A',
                            authenticity_end: vendor.roll_end_code || 'N/A'
                        });
                    }
                });
                
                log(`   ✅ Found ${result.data.length} vendor(s)`, 'green');
            } else {
                log(`   ⚠️  No data found`, 'yellow');
            }
        } catch (error) {
            log(`   ❌ Error: ${error.error || error.message}`, 'red');
        }
        
        // Small delay to avoid overwhelming the API
        await new Promise(resolve => setTimeout(resolve, 200));
    }

    console.log('');
    console.log('='.repeat(70));
    log('  Results Summary', 'bright');
    console.log('='.repeat(70));
    log(`Total dates searched: ${totalRequests}`, 'cyan');
    log(`Successful requests: ${successRequests}`, 'green');
    log(`Total unique vendors found: ${allVendors.size}`, 'green');
    console.log('');

    if (allVendors.size === 0) {
        log('❌ No vendors found!', 'red');
        log('', 'reset');
        log('Possible reasons:', 'yellow');
        log('  1. No data in warehouse system for the searched dates', 'yellow');
        log('  2. Warehouse API requires different parameters', 'yellow');
        log('  3. Data format is different than expected', 'yellow');
        log('  4. Network/authentication issues', 'yellow');
        console.log('');
        return;
    }

    // Convert Map to Array
    const vendorList = Array.from(allVendors.values());

    // Output based on format
    if (outputFormat === 'json') {
        console.log(JSON.stringify(vendorList, null, 2));
    } else if (outputFormat === 'csv') {
        // CSV Header
        console.log('Marketing ID,Serial,Vendor Name,Delivery Date,Roll,Authenticity Start,Authenticity End');
        vendorList.forEach(v => {
            console.log(`"${v.marketing_id}","${v.serial}","${v.vendor_name}","${v.delivery_date}","${v.roll}","${v.authenticity_start}","${v.authenticity_end}"`);
        });
    } else {
        // Table format (default)
        console.log('='.repeat(70));
        log('  Vendor List', 'bright');
        console.log('='.repeat(70));
        console.log('');

        vendorList.forEach((vendor, index) => {
            log(`${index + 1}. Marketing ID: ${vendor.marketing_id}`, 'cyan');
            log(`   Serial: ${vendor.serial}`, 'cyan');
            log(`   Vendor Name: ${vendor.vendor_name}`, 'green');
            log(`   Delivery Date: ${vendor.delivery_date}`, 'cyan');
            log(`   Roll: ${vendor.roll}`, 'cyan');
            if (vendor.authenticity_start !== 'N/A') {
                log(`   Authenticity Range: ${vendor.authenticity_start} - ${vendor.authenticity_end}`, 'cyan');
            }
            console.log('');
        });

        // Summary by vendor name
        const vendorCount = new Map();
        vendorList.forEach(v => {
            const name = v.vendor_name;
            vendorCount.set(name, (vendorCount.get(name) || 0) + 1);
        });

        console.log('='.repeat(70));
        log('  Summary by Vendor Name', 'bright');
        console.log('='.repeat(70));
        console.log('');

        const sortedVendors = Array.from(vendorCount.entries())
            .sort((a, b) => b[1] - a[1]);

        sortedVendors.forEach(([name, count]) => {
            log(`  ${name}: ${count} marketing ID(s)`, 'cyan');
        });
        console.log('');
    }

    // Save to file option
    if (options.saveToFile) {
        const fs = require('fs');
        const filename = options.filename || `vendor_list_${new Date().toISOString().split('T')[0]}.json`;
        fs.writeFileSync(filename, JSON.stringify(vendorList, null, 2));
        log(`✅ Data saved to: ${filename}`, 'green');
        console.log('');
    }

    return vendorList;
}

// CLI usage
if (require.main === module) {
    const args = process.argv.slice(2);
    
    const options = {
        date: null,
        days: 30,
        limit: 100,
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
        } else if (arg === '--limit' && args[i + 1]) {
            options.limit = parseInt(args[i + 1]);
            i++;
        } else if (arg === '--format' && args[i + 1]) {
            options.outputFormat = args[i + 1]; // 'table', 'json', 'csv'
            i++;
        } else if (arg === '--save') {
            options.saveToFile = true;
            if (args[i + 1] && !args[i + 1].startsWith('--')) {
                options.filename = args[i + 1];
                i++;
            }
        } else if (arg === '--help' || arg === '-h') {
            console.log('\nUsage: node get_vendor_list.js [options]\n');
            console.log('Options:');
            console.log('  --date YYYY-MM-DD    Search specific date (default: last 30 days)');
            console.log('  --days N             Search last N days (default: 30)');
            console.log('  --limit N            Limit per request (default: 100)');
            console.log('  --format FORMAT      Output format: table, json, csv (default: table)');
            console.log('  --save [filename]    Save to JSON file');
            console.log('  --help, -h           Show this help\n');
            console.log('Examples:');
            console.log('  node get_vendor_list.js');
            console.log('  node get_vendor_list.js --date 2024-11-10');
            console.log('  node get_vendor_list.js --days 7 --format json');
            console.log('  node get_vendor_list.js --save vendor_list.json\n');
            process.exit(0);
        }
    }

    getVendorList(options).catch(error => {
        log(`\n❌ Error: ${error.message}`, 'red');
        console.error(error);
        process.exit(1);
    });
}

module.exports = { getVendorList };

