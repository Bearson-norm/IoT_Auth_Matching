/**
 * Script untuk check status data di database
 */

const postgresql = require('../postgresql');

async function checkDataStatus() {
    try {
        console.log('Connecting to PostgreSQL...');
        await postgresql.connect();
        console.log('✅ Connected\n');

        // Check counts
        const vendorScan = await postgresql.query('SELECT COUNT(*) as total FROM vendor_scan');
        const inputProd = await postgresql.query('SELECT COUNT(*) as total FROM input_prod_auth');
        const finalScan = await postgresql.query('SELECT COUNT(*) as total FROM final_scan');
        const masterVendor = await postgresql.query('SELECT COUNT(*) as total FROM master_vendor');

        console.log('📊 Data Status:');
        console.log(`   Master Vendor: ${masterVendor.rows[0]?.total || 0}`);
        console.log(`   Input Prod Auth: ${inputProd.rows[0]?.total || 0}`);
        console.log(`   Vendor Scan: ${vendorScan.rows[0]?.total || 0}`);
        console.log(`   Final Scan: ${finalScan.rows[0]?.total || 0}\n`);

        // Sample input_prod_auth
        if (parseInt(inputProd.rows[0]?.total || 0) > 0) {
            console.log('📋 Sample Input Prod Auth (first 5):');
            const sample = await postgresql.query(`
                SELECT manufacture_order_id, authenticity_first_scanned, authenticity_last_scanned, production_leader
                FROM input_prod_auth 
                ORDER BY manufacture_order_id 
                LIMIT 5
            `);
            sample.rows.forEach(r => {
                console.log(`   MO: ${r.manufacture_order_id}`);
                console.log(`      Range: ${r.authenticity_first_scanned}-${r.authenticity_last_scanned}`);
                console.log(`      Leader: ${r.production_leader || 'N/A'}`);
            });
        }

        // Check vendor scan for specific MO
        if (parseInt(inputProd.rows[0]?.total || 0) > 0) {
            const sampleMO = await postgresql.query(`
                SELECT manufacture_order_id 
                FROM input_prod_auth 
                ORDER BY manufacture_order_id 
                LIMIT 1
            `);
            if (sampleMO.rows.length > 0) {
                const moNumber = sampleMO.rows[0].manufacture_order_id;
                console.log(`\n🔍 Checking Vendor Scan for MO: ${moNumber}`);
                const vsCount = await postgresql.query(`
                    SELECT COUNT(*) as total 
                    FROM vendor_scan 
                    WHERE manufacturing_order_id = $1
                `, [moNumber]);
                console.log(`   Vendor Scan Count: ${vsCount.rows[0]?.total || 0}`);
            }
        }

        await postgresql.close();
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

checkDataStatus();



