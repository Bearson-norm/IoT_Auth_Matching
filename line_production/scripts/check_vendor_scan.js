/**
 * Script untuk memeriksa data vendor_scan
 */

const postgresql = require('../postgresql');

async function checkVendorScan() {
    try {
        console.log('Connecting to PostgreSQL...');
        await postgresql.connect();
        console.log('✅ Connected\n');

        // Check vendor_scan for specific MO
        const moNumber = 'PROD/LIQUID/0019';
        console.log(`=== Checking Vendor Scan for MO: ${moNumber} ===`);
        
        const vendorScanResult = await postgresql.query(`
            SELECT 
                manufacturing_order_id,
                COUNT(DISTINCT authenticity_label) as qty_scanned,
                MIN(authenticity_label) as min_label,
                MAX(authenticity_label) as max_label
            FROM vendor_scan
            WHERE manufacturing_order_id = $1
            GROUP BY manufacturing_order_id
        `, [moNumber]);
        
        console.log('Vendor Scan Result:', vendorScanResult.rows);
        
        // Check input_prod_auth for this MO
        const inputProdResult = await postgresql.query(`
            SELECT 
                manufacture_order_id,
                authenticity_first_scanned,
                authenticity_last_scanned,
                production_leader,
                leader_scan
            FROM input_prod_auth
            WHERE manufacture_order_id = $1
            ORDER BY first_scanned_at DESC
            LIMIT 5
        `, [moNumber]);
        
        console.log('\nInput Prod Auth Result:', inputProdResult.rows);
        
        // Check all vendor_scan records for this MO
        const allVendorScans = await postgresql.query(`
            SELECT 
                manufacturing_order_id,
                authenticity_label,
                status,
                scanned_at
            FROM vendor_scan
            WHERE manufacturing_order_id = $1
            ORDER BY authenticity_label
            LIMIT 20
        `, [moNumber]);
        
        console.log(`\nFirst 20 Vendor Scan Records for ${moNumber}:`);
        allVendorScans.rows.forEach(r => {
            console.log(`  Label: ${r.authenticity_label}, Status: ${r.status}, Date: ${r.scanned_at}`);
        });
        
        // Check total vendor_scan count
        const totalVendorScan = await postgresql.query(`
            SELECT COUNT(*) as total FROM vendor_scan
        `);
        console.log(`\nTotal Vendor Scan Records: ${totalVendorScan.rows[0]?.total || 0}`);

    } catch (error) {
        console.error('❌ Error:', error);
    } finally {
        await postgresql.close();
        process.exit(0);
    }
}

checkVendorScan();



