/**
 * Script untuk verify bahwa vendor_scan masih dalam range input_prod_auth
 */

const postgresql = require('../postgresql');

async function verifyVendorScanRange() {
    try {
        console.log('Connecting to PostgreSQL...');
        await postgresql.connect();
        console.log('✅ Connected\n');

        // Check beberapa MO
        const moList = ['PROD/LIQUID/0001', 'PROD/LIQUID/0010', 'PROD/LIQUID/0019'];
        
        for (const moNumber of moList) {
            console.log(`\n📋 Checking MO: ${moNumber}`);
            
            // Get input_prod_auth range
            const inputProd = await postgresql.query(`
                SELECT authenticity_first_scanned, authenticity_last_scanned
                FROM input_prod_auth
                WHERE manufacture_order_id = $1
                ORDER BY first_scanned_at DESC
                LIMIT 1
            `, [moNumber]);
            
            if (inputProd.rows.length === 0) {
                console.log(`  ⚠️  No input_prod_auth found`);
                continue;
            }
            
            const firstAuth = parseInt(inputProd.rows[0].authenticity_first_scanned);
            const lastAuth = parseInt(inputProd.rows[0].authenticity_last_scanned);
            console.log(`  Input Prod Auth Range: ${firstAuth} - ${lastAuth}`);
            
            // Get vendor_scan min and max
            const vendorScan = await postgresql.query(`
                SELECT 
                    MIN(authenticity_label::integer) as min_label,
                    MAX(authenticity_label::integer) as max_label,
                    COUNT(*) as total_scanned
                FROM vendor_scan
                WHERE manufacturing_order_id = $1
            `, [moNumber]);
            
            if (vendorScan.rows.length === 0 || !vendorScan.rows[0].min_label) {
                console.log(`  ⚠️  No vendor_scan found`);
                continue;
            }
            
            const minLabel = parseInt(vendorScan.rows[0].min_label);
            const maxLabel = parseInt(vendorScan.rows[0].max_label);
            const totalScanned = parseInt(vendorScan.rows[0].total_scanned);
            
            console.log(`  Vendor Scan Range: ${minLabel} - ${maxLabel} (${totalScanned} codes)`);
            
            // Verify range
            const inRange = minLabel >= firstAuth && maxLabel <= lastAuth;
            const percentage = ((totalScanned / (lastAuth - firstAuth + 1)) * 100).toFixed(1);
            
            if (inRange) {
                console.log(`  ✅ All vendor_scan codes are within input_prod_auth range`);
                console.log(`  ✅ Scanned ${percentage}% of available codes`);
            } else {
                console.log(`  ❌ ERROR: Some vendor_scan codes are OUT OF RANGE!`);
                if (minLabel < firstAuth) {
                    console.log(`     ⚠️  Min label ${minLabel} is below range start ${firstAuth}`);
                }
                if (maxLabel > lastAuth) {
                    console.log(`     ⚠️  Max label ${maxLabel} is above range end ${lastAuth}`);
                }
            }
            
            // Check for any out-of-range codes
            const outOfRange = await postgresql.query(`
                SELECT COUNT(*) as count
                FROM vendor_scan
                WHERE manufacturing_order_id = $1
                AND (authenticity_label::integer < $2 OR authenticity_label::integer > $3)
            `, [moNumber, firstAuth, lastAuth]);
            
            const outOfRangeCount = parseInt(outOfRange.rows[0].count);
            if (outOfRangeCount > 0) {
                console.log(`  ❌ Found ${outOfRangeCount} codes OUT OF RANGE!`);
            } else {
                console.log(`  ✅ All ${totalScanned} codes are within range`);
            }
        }
        
        await postgresql.close();
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

verifyVendorScanRange();



