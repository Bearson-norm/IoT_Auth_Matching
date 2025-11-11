/**
 * Sync Warehouse Data to PostgreSQL
 * Script untuk sync data dari Warehouse API ke PostgreSQL database setiap hari
 * 
 * Usage:
 *   node sync_warehouse_data.js                    # Sync data hari ini
 *   node sync_warehouse_data.js --date 2024-12-20  # Sync data tanggal tertentu
 *   node sync_warehouse_data.js --days 7           # Sync data 7 hari terakhir
 *   node sync_warehouse_data.js --all              # Sync semua data (tidak disarankan)
 */

const WarehouseService = require('../services/warehouseService');
const PostgreSQL = require('../postgresql');
const config = require('../config');

class WarehouseDataSync {
    constructor() {
        this.warehouseService = new WarehouseService();
        this.postgresql = new PostgreSQL();
    }

    /**
     * Sync vendor data by delivery date
     */
    async syncByDate(deliveryDate) {
        try {
            console.log(`\n🔄 Starting sync for date: ${deliveryDate}`);
            
            // Get vendor data from warehouse API
            console.log(`📡 Fetching data from Warehouse API...`);
            const result = await this.warehouseService.getVendorByDeliveryDate(deliveryDate, 1000, 1);
            
            if (!result.success || !result.data || result.data.length === 0) {
                console.log(`⚠️  No data found for date: ${deliveryDate}`);
                return {
                    success: true,
                    date: deliveryDate,
                    inserted: 0,
                    updated: 0,
                    total: 0,
                    message: 'No data found'
                };
            }

            console.log(`✅ Fetched ${result.data.length} records from Warehouse API`);

            // Process and save to PostgreSQL
            console.log(`💾 Saving to PostgreSQL...`);
            const syncResult = await this.batchUpsertMasterVendor(result.data);

            console.log(`\n✅ Sync completed for ${deliveryDate}:`);
            console.log(`   - Inserted: ${syncResult.inserted}`);
            console.log(`   - Updated: ${syncResult.updated}`);
            console.log(`   - Total: ${syncResult.total}`);
            if (syncResult.errors.length > 0) {
                console.log(`   - Errors: ${syncResult.errors.length}`);
            }

            return {
                success: true,
                date: deliveryDate,
                ...syncResult
            };
        } catch (error) {
            console.error(`❌ Error syncing data for ${deliveryDate}:`, error);
            return {
                success: false,
                date: deliveryDate,
                error: error.message || error.error || 'Unknown error'
            };
        }
    }

    /**
     * Sync data for multiple dates
     */
    async syncByDateRange(startDate, endDate) {
        const results = [];
        const start = new Date(startDate);
        const end = new Date(endDate);
        
        // Generate array of dates
        const dates = [];
        for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
            dates.push(d.toISOString().split('T')[0]);
        }

        console.log(`\n📅 Syncing data for ${dates.length} days (${startDate} to ${endDate})`);

        for (const date of dates) {
            const result = await this.syncByDate(date);
            results.push(result);
            
            // Small delay to avoid overwhelming the API
            await new Promise(resolve => setTimeout(resolve, 1000));
        }

        // Summary
        const totalInserted = results.reduce((sum, r) => sum + (r.inserted || 0), 0);
        const totalUpdated = results.reduce((sum, r) => sum + (r.updated || 0), 0);
        const totalErrors = results.filter(r => !r.success).length;

        console.log(`\n📊 Summary:`);
        console.log(`   - Dates processed: ${dates.length}`);
        console.log(`   - Total inserted: ${totalInserted}`);
        console.log(`   - Total updated: ${totalUpdated}`);
        console.log(`   - Errors: ${totalErrors}`);

        return {
            success: totalErrors === 0,
            results,
            summary: {
                datesProcessed: dates.length,
                totalInserted,
                totalUpdated,
                totalErrors
            }
        };
    }

    /**
     * Sync data for last N days
     */
    async syncLastNDays(days) {
        const endDate = new Date();
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - days);

        return await this.syncByDateRange(
            startDate.toISOString().split('T')[0],
            endDate.toISOString().split('T')[0]
        );
    }

    /**
     * Batch insert/update master_vendor data
     * @param {Array} vendorDataList - Array of vendor data from warehouse API
     * @returns {Promise<Object>} Summary of inserted/updated records
     */
    async batchUpsertMasterVendor(vendorDataList) {
        if (!vendorDataList || vendorDataList.length === 0) {
            return { inserted: 0, updated: 0, errors: [] };
        }

        let inserted = 0;
        let updated = 0;
        const errors = [];

        // Process in batches of 100 to avoid overwhelming the database
        const batchSize = 100;
        for (let i = 0; i < vendorDataList.length; i += batchSize) {
            const batch = vendorDataList.slice(i, i + batchSize);
            
            for (const vendorData of batch) {
                try {
                    // Check if record exists before upsert
                    const roll = vendorData.roll || vendorData.roll_number || '000';
                    const authCode = vendorData.authenticity_code || vendorData.authenticity || vendorData.serial;
                    
                    if (!authCode) {
                        console.warn(`[Sync] Skipping vendor data without authenticity_code:`, vendorData);
                        continue;
                    }
                    
                    const existing = await this.postgresql.query(
                        'SELECT id FROM master_vendor WHERE roll = $1 AND authenticity_code = $2',
                        [roll, authCode]
                    );
                    
                    const result = await this.postgresql.upsertMasterVendor(vendorData);
                    
                    if (existing.rows.length > 0) {
                        updated++;
                    } else {
                        inserted++;
                    }
                } catch (error) {
                    console.error(`[Sync] Error upserting vendor data:`, error);
                    errors.push({
                        vendorData,
                        error: error.message
                    });
                }
            }
        }

        return { inserted, updated, errors, total: vendorDataList.length };
    }
}

// Main execution
async function main() {
    const sync = new WarehouseDataSync();

    try {
        // Connect to PostgreSQL
        console.log('🔌 Connecting to PostgreSQL...');
        await sync.postgresql.connect();
        console.log('✅ Connected to PostgreSQL\n');

        // Parse command line arguments
        const args = process.argv.slice(2);
        let result;

        if (args.includes('--all')) {
            console.log('⚠️  Syncing all data is not recommended. Use --days or --date instead.');
            process.exit(1);
        } else if (args.includes('--date')) {
            const dateIndex = args.indexOf('--date');
            const date = args[dateIndex + 1];
            if (!date) {
                console.error('❌ Error: --date requires a date (YYYY-MM-DD)');
                process.exit(1);
            }
            result = await sync.syncByDate(date);
        } else if (args.includes('--days')) {
            const daysIndex = args.indexOf('--days');
            const days = parseInt(args[daysIndex + 1]);
            if (!days || isNaN(days)) {
                console.error('❌ Error: --days requires a number');
                process.exit(1);
            }
            result = await sync.syncLastNDays(days);
        } else {
            // Default: sync today's data
            const today = new Date().toISOString().split('T')[0];
            result = await sync.syncByDate(today);
        }

        if (result.success) {
            console.log('\n✅ Sync completed successfully!');
            process.exit(0);
        } else {
            console.log('\n❌ Sync completed with errors');
            process.exit(1);
        }
    } catch (error) {
        console.error('\n❌ Fatal error:', error);
        process.exit(1);
    }
}

// Run if executed directly
if (require.main === module) {
    main();
}

module.exports = WarehouseDataSync;

