/**
 * Scheduled Warehouse Data Sync
 * Script untuk menjalankan sync data warehouse secara otomatis setiap hari
 * 
 * Usage:
 *   node scheduled_sync.js                    # Run once and exit
 *   node scheduled_sync.js --schedule         # Run with scheduler (runs daily at 2 AM)
 *   node scheduled_sync.js --schedule --time "03:00"  # Run daily at 3 AM
 */

const cron = require('node-cron');
const WarehouseDataSync = require('./sync_warehouse_data');
const PostgreSQL = require('../postgresql');

class ScheduledSync {
    constructor() {
        this.sync = new WarehouseDataSync();
        this.isRunning = false;
    }

    /**
     * Run sync for today's data
     */
    async runSync() {
        if (this.isRunning) {
            console.log('⏳ Sync already running, skipping...');
            return;
        }

        this.isRunning = true;
        const startTime = new Date();

        try {
            console.log(`\n${'='.repeat(60)}`);
            console.log(`🔄 Scheduled Sync Started: ${startTime.toISOString()}`);
            console.log(`${'='.repeat(60)}\n`);

            // Connect to PostgreSQL
            if (!this.sync.postgresql.pool) {
                console.log('🔌 Connecting to PostgreSQL...');
                await this.sync.postgresql.connect();
                console.log('✅ Connected to PostgreSQL\n');
            }

            // Sync today's data
            const today = new Date().toISOString().split('T')[0];
            const result = await this.sync.syncByDate(today);

            // Also sync yesterday's data (in case of late updates)
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);
            const yesterdayStr = yesterday.toISOString().split('T')[0];
            const resultYesterday = await this.sync.syncByDate(yesterdayStr);

            const endTime = new Date();
            const duration = ((endTime - startTime) / 1000).toFixed(2);

            console.log(`\n${'='.repeat(60)}`);
            console.log(`✅ Scheduled Sync Completed: ${endTime.toISOString()}`);
            console.log(`⏱️  Duration: ${duration} seconds`);
            console.log(`📊 Today: ${result.inserted || 0} inserted, ${result.updated || 0} updated`);
            console.log(`📊 Yesterday: ${resultYesterday.inserted || 0} inserted, ${resultYesterday.updated || 0} updated`);
            console.log(`${'='.repeat(60)}\n`);

            return {
                success: result.success && resultYesterday.success,
                today: result,
                yesterday: resultYesterday,
                duration
            };
        } catch (error) {
            console.error(`\n❌ Error in scheduled sync:`, error);
            return {
                success: false,
                error: error.message || error.error || 'Unknown error'
            };
        } finally {
            this.isRunning = false;
        }
    }

    /**
     * Start scheduled sync (runs daily at specified time)
     */
    startSchedule(time = '02:00') {
        const [hour, minute] = time.split(':');
        const cronExpression = `${minute} ${hour} * * *`; // Daily at specified time

        console.log(`\n${'='.repeat(60)}`);
        console.log(`⏰ Scheduled Sync Service Started`);
        console.log(`📅 Schedule: Daily at ${time} (Cron: ${cronExpression})`);
        console.log(`${'='.repeat(60)}\n`);

        // Run immediately on start
        this.runSync();

        // Schedule daily runs
        cron.schedule(cronExpression, () => {
            this.runSync();
        });

        // Keep process alive
        console.log('✅ Scheduler is running. Press Ctrl+C to stop.\n');
    }
}

// Main execution
async function main() {
    const scheduledSync = new ScheduledSync();
    const args = process.argv.slice(2);

    if (args.includes('--schedule')) {
        // Run with scheduler
        const timeIndex = args.indexOf('--time');
        const time = timeIndex !== -1 && args[timeIndex + 1] 
            ? args[timeIndex + 1] 
            : '02:00'; // Default: 2 AM

        scheduledSync.startSchedule(time);

        // Handle graceful shutdown
        process.on('SIGINT', () => {
            console.log('\n\n🛑 Shutting down scheduled sync...');
            process.exit(0);
        });

        process.on('SIGTERM', () => {
            console.log('\n\n🛑 Shutting down scheduled sync...');
            process.exit(0);
        });
    } else {
        // Run once and exit
        try {
            await scheduledSync.runSync();
            process.exit(0);
        } catch (error) {
            console.error('❌ Error:', error);
            process.exit(1);
        }
    }
}

// Run if executed directly
if (require.main === module) {
    main();
}

module.exports = ScheduledSync;

