/**
 * Script untuk test dan diagnose loss tracking
 */

const postgresql = require('../postgresql');

async function testLossTracking() {
    try {
        console.log('🔍 Testing Loss Tracking...\n');
        
        // Connect to database
        console.log('1. Connecting to PostgreSQL...');
        await postgresql.connect();
        console.log('✅ Connected\n');

        // Check data availability
        console.log('2. Checking data availability...');
        
        const masterVendorCount = await postgresql.query('SELECT COUNT(*) as count FROM master_vendor');
        console.log(`   - master_vendor: ${masterVendorCount.rows[0].count} records`);
        
        const productionStartCount = await postgresql.query('SELECT COUNT(*) as count FROM production_start');
        console.log(`   - production_start: ${productionStartCount.rows[0].count} records`);
        
        const productionEndCount = await postgresql.query('SELECT COUNT(*) as count FROM production_end');
        console.log(`   - production_end: ${productionEndCount.rows[0].count} records`);
        
        const inputProdAuthCount = await postgresql.query('SELECT COUNT(*) as count FROM input_prod_auth');
        console.log(`   - input_prod_auth: ${inputProdAuthCount.rows[0].count} records`);
        
        const vendorScanCount = await postgresql.query('SELECT COUNT(*) as count FROM vendor_scan');
        console.log(`   - vendor_scan: ${vendorScanCount.rows[0].count} records`);
        
        const finalScanCount = await postgresql.query('SELECT COUNT(*) as count FROM final_scan');
        console.log(`   - final_scan: ${finalScanCount.rows[0].count} records`);
        
        const lossTrackingCount = await postgresql.query('SELECT COUNT(*) as count FROM loss_tracking_result');
        console.log(`   - loss_tracking_result: ${lossTrackingCount.rows[0].count} records\n`);

        // Check sample production data
        console.log('3. Checking sample production data...');
        const sampleStart = await postgresql.query(`
            SELECT mo_number, sku_name, production_leader, authenticity_first, roll_number, created_at
            FROM production_start
            ORDER BY created_at DESC
            LIMIT 3
        `);
        
        if (sampleStart.rows.length > 0) {
            console.log('   Sample production_start records:');
            sampleStart.rows.forEach((row, idx) => {
                console.log(`   ${idx + 1}. MO: ${row.mo_number}, SKU: ${row.sku_name}, Roll: ${row.roll_number}, Date: ${row.created_at}`);
            });
        } else {
            console.log('   ⚠️ No production_start data found!');
        }
        console.log('');

        // Check if input_prod_auth needs to be generated
        if (inputProdAuthCount.rows[0].count === 0 && productionStartCount.rows[0].count > 0) {
            console.log('4. Generating input_prod_auth...');
            const dates = await postgresql.query(`
                SELECT DISTINCT DATE(created_at) as date
                FROM production_start
                ORDER BY date DESC
                LIMIT 7
            `);
            
            for (const dateRow of dates.rows) {
                const date = dateRow.date instanceof Date 
                    ? dateRow.date.toISOString().split('T')[0]
                    : (typeof dateRow.date === 'string' ? dateRow.date.split('T')[0] : dateRow.date);
                
                try {
                    console.log(`   Generating for date: ${date}...`);
                    const result = await postgresql.generateInputProdAuth(date);
                    console.log(`   ✅ Generated ${result.generated || 0} records`);
                } catch (error) {
                    console.log(`   ❌ Error: ${error.message}`);
                }
            }
            console.log('');
        }

        // Test calculate loss tracking for a sample MO
        console.log('5. Testing loss tracking calculation...');
        const sampleMO = await postgresql.query(`
            SELECT s.mo_number, DATE(s.created_at) as production_date
            FROM production_start s
            INNER JOIN production_end e ON s.mo_number = e.mo_number AND s.roll_number = e.roll_number
            ORDER BY s.created_at DESC
            LIMIT 1
        `);
        
        if (sampleMO.rows.length > 0) {
            const moNumber = sampleMO.rows[0].mo_number;
            let productionDate = sampleMO.rows[0].production_date;
            
            // Normalize date
            if (productionDate instanceof Date) {
                productionDate = productionDate.toISOString().split('T')[0];
            } else if (typeof productionDate === 'string') {
                productionDate = productionDate.split('T')[0];
            }
            
            console.log(`   Testing with MO: ${moNumber}, Date: ${productionDate}`);
            
            // Check what dates are in input_prod_auth
            const checkInputProd = await postgresql.query(`
                SELECT manufacture_order_id, DATE(first_scanned_at) as date
                FROM input_prod_auth
                WHERE manufacture_order_id = $1
                LIMIT 5
            `, [moNumber]);
            console.log(`   Existing input_prod_auth dates for this MO:`, checkInputProd.rows.map(r => r.date));
            
            try {
                // First ensure input_prod_auth exists
                console.log(`   Generating input_prod_auth for date: ${productionDate}...`);
                const genResult = await postgresql.generateInputProdAuth(productionDate);
                console.log(`   Generated: ${genResult.generated} records`);
                
                // Wait a bit for database to commit
                await new Promise(resolve => setTimeout(resolve, 100));
                
                // Then calculate
                const result = await postgresql.calculateLossTracking(moNumber, productionDate);
                console.log(`   ✅ Success! Loss tracking calculated:`);
                console.log(`      - Master Vendor Qty: ${result.master_vendor_qty}`);
                console.log(`      - Input Prod Qty: ${result.input_prod_qty}`);
                console.log(`      - Vendor Scan Qty: ${result.vendor_scan_qty}`);
                console.log(`      - Final Scan Qty: ${result.final_scan_qty}`);
                console.log(`      - Total Loss: ${result.total_loss}`);
                console.log(`      - Loss Percentage: ${result.loss_percentage}%`);
            } catch (error) {
                console.log(`   ❌ Error calculating loss tracking: ${error.message}`);
                console.log(`   Stack: ${error.stack}`);
            }
        } else {
            console.log('   ⚠️ No completed production found to test');
        }
        console.log('');

        // Check roll number matching
        console.log('6. Checking roll number matching...');
        const rollCheck = await postgresql.query(`
            SELECT DISTINCT 
                ipa.manufacture_order_id,
                ipa.roll_number,
                COUNT(DISTINCT mv.roll) as matching_rolls
            FROM input_prod_auth ipa
            LEFT JOIN master_vendor mv ON mv.roll = ipa.roll_number::text
            GROUP BY ipa.manufacture_order_id, ipa.roll_number
            LIMIT 5
        `);
        
        if (rollCheck.rows.length > 0) {
            console.log('   Roll number matching:');
            rollCheck.rows.forEach(row => {
                console.log(`   - MO: ${row.manufacture_order_id}, Roll: ${row.roll_number}, Matching: ${row.matching_rolls}`);
            });
        }
        console.log('');

        // Summary
        console.log('📊 Summary:');
        console.log(`   - Master Vendor: ${masterVendorCount.rows[0].count} records`);
        console.log(`   - Production Data: ${productionStartCount.rows[0].count} start, ${productionEndCount.rows[0].count} end`);
        console.log(`   - Input Prod Auth: ${(await postgresql.query('SELECT COUNT(*) as count FROM input_prod_auth')).rows[0].count} records`);
        console.log(`   - Loss Tracking Results: ${(await postgresql.query('SELECT COUNT(*) as count FROM loss_tracking_result')).rows[0].count} records`);

    } catch (error) {
        console.error('❌ Error:', error.message);
        console.error('Stack:', error.stack);
    } finally {
        await postgresql.close();
        process.exit(0);
    }
}

testLossTracking().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
});

