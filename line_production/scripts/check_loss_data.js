/**
 * Script untuk check data loss tracking
 */

const postgresql = require('../postgresql');

async function checkLossData() {
    try {
        console.log('Connecting to PostgreSQL...');
        await postgresql.connect();
        console.log('✅ Connected\n');

        // Check loss tracking results
        const lossResult = await postgresql.query(`
            SELECT manufacturing_order_id, vendor_scan_qty, final_scan_qty, production_date
            FROM loss_tracking_result 
            ORDER BY manufacturing_order_id 
            LIMIT 10
        `);
        
        console.log('📊 Sample Loss Tracking Results:');
        lossResult.rows.forEach(r => {
            console.log(`  MO: ${r.manufacturing_order_id}`);
            console.log(`     VendorQty: ${r.vendor_scan_qty}, FinalQty: ${r.final_scan_qty}`);
            console.log(`     Date: ${r.production_date}`);
        });

        // Check vendor scan for specific MO
        const moSample = lossResult.rows[0]?.manufacturing_order_id;
        if (moSample) {
            console.log(`\n🔍 Checking Vendor Scan for MO: ${moSample}`);
            const vsResult = await postgresql.query(`
                SELECT COUNT(*) as total 
                FROM vendor_scan 
                WHERE manufacturing_order_id = $1
            `, [moSample]);
            console.log(`   Vendor Scan Count: ${vsResult.rows[0]?.total || 0}`);
        }

        await postgresql.close();
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

checkLossData();

