/**
 * Debug script untuk memeriksa data loss tracking
 */

const postgresql = require('../postgresql');

async function debugLossTracking() {
    try {
        console.log('Connecting to PostgreSQL...');
        await postgresql.connect();
        console.log('✅ Connected\n');

        // 1. Check vendor_scan data
        console.log('=== Checking Vendor Scan Data ===');
        const vendorScanCheck = await postgresql.query(`
            SELECT 
                manufacturing_order_id,
                DATE(scanned_at) as scan_date,
                COUNT(DISTINCT authenticity_label) as qty
            FROM vendor_scan
            GROUP BY manufacturing_order_id, DATE(scanned_at)
            ORDER BY manufacturing_order_id, scan_date
            LIMIT 10
        `);
        console.log(`Found ${vendorScanCheck.rows.length} vendor scan records:`);
        vendorScanCheck.rows.forEach(r => {
            console.log(`  MO: ${r.manufacturing_order_id}, Date: ${r.scan_date}, Qty: ${r.qty}`);
        });

        // 2. Check final_scan data
        console.log('\n=== Checking Final Scan Data ===');
        const finalScanCheck = await postgresql.query(`
            SELECT 
                manufacturing_order_id,
                DATE(scanned_at) as scan_date,
                SUM(count_product) as qty
            FROM final_scan
            GROUP BY manufacturing_order_id, DATE(scanned_at)
            ORDER BY manufacturing_order_id, scan_date
            LIMIT 10
        `);
        console.log(`Found ${finalScanCheck.rows.length} final scan records:`);
        finalScanCheck.rows.forEach(r => {
            console.log(`  MO: ${r.manufacturing_order_id}, Date: ${r.scan_date}, Qty: ${r.qty}`);
        });

        // 3. Check input_prod_auth data
        console.log('\n=== Checking Input Prod Auth Data ===');
        const inputProdCheck = await postgresql.query(`
            SELECT 
                manufacture_order_id,
                DATE(first_scanned_at) as prod_date
            FROM input_prod_auth
            ORDER BY manufacture_order_id, prod_date
            LIMIT 10
        `);
        console.log(`Found ${inputProdCheck.rows.length} input prod auth records:`);
        inputProdCheck.rows.forEach(r => {
            console.log(`  MO: ${r.manufacture_order_id}, Date: ${r.prod_date}`);
        });

        // 4. Test query for a specific MO
        if (inputProdCheck.rows.length > 0) {
            const testMO = inputProdCheck.rows[0].manufacture_order_id;
            const testDate = inputProdCheck.rows[0].prod_date;
            
            console.log(`\n=== Testing Query for MO: ${testMO}, Date: ${testDate} ===`);
            
            // Test vendor scan query
            const vendorTest = await postgresql.query(`
                SELECT COUNT(DISTINCT authenticity_label) as qty_scanned
                FROM vendor_scan
                WHERE manufacturing_order_id = $1
                AND DATE(scanned_at) = $2::date
            `, [testMO, testDate]);
            console.log(`Vendor Scan (with date): ${vendorTest.rows[0]?.qty_scanned || 0}`);
            
            const vendorTestNoDate = await postgresql.query(`
                SELECT COUNT(DISTINCT authenticity_label) as qty_scanned
                FROM vendor_scan
                WHERE manufacturing_order_id = $1
            `, [testMO]);
            console.log(`Vendor Scan (no date): ${vendorTestNoDate.rows[0]?.qty_scanned || 0}`);
            
            // Test final scan query
            const finalTest = await postgresql.query(`
                SELECT SUM(count_product) as qty_final
                FROM final_scan
                WHERE manufacturing_order_id = $1
                AND DATE(scanned_at) = $2::date
            `, [testMO, testDate]);
            console.log(`Final Scan (with date): ${finalTest.rows[0]?.qty_final || 0}`);
            
            const finalTestNoDate = await postgresql.query(`
                SELECT SUM(count_product) as qty_final
                FROM final_scan
                WHERE manufacturing_order_id = $1
            `, [testMO]);
            console.log(`Final Scan (no date): ${finalTestNoDate.rows[0]?.qty_final || 0}`);
            
            // Check if MO numbers match exactly
            console.log(`\n=== Checking MO Number Matching ===`);
            const allMOs = await postgresql.query(`
                SELECT DISTINCT manufacturing_order_id FROM vendor_scan
                UNION
                SELECT DISTINCT manufacturing_order_id FROM final_scan
                UNION
                SELECT DISTINCT manufacture_order_id FROM input_prod_auth
                ORDER BY manufacturing_order_id
            `);
            console.log(`All MO numbers in database:`);
            allMOs.rows.forEach(r => {
                console.log(`  "${r.manufacturing_order_id}"`);
            });
        }

        // 5. Check loss_tracking_result
        console.log(`\n=== Checking Loss Tracking Results ===`);
        const lossResults = await postgresql.query(`
            SELECT 
                manufacturing_order_id,
                production_date,
                vendor_scan_qty,
                final_scan_qty,
                total_loss,
                loss_percentage
            FROM loss_tracking_result
            ORDER BY production_date DESC, manufacturing_order_id
            LIMIT 10
        `);
        console.log(`Found ${lossResults.rows.length} loss tracking results:`);
        lossResults.rows.forEach(r => {
            console.log(`  MO: ${r.manufacturing_order_id}, Date: ${r.production_date}, Vendor: ${r.vendor_scan_qty}, Final: ${r.final_scan_qty}, Loss: ${r.total_loss} (${r.loss_percentage}%)`);
        });

    } catch (error) {
        console.error('❌ Error:', error);
    } finally {
        await postgresql.close();
        process.exit(0);
    }
}

debugLossTracking();



