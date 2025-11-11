/**
 * Script untuk check apakah data authenticity codes berurutan per MO
 */

const postgresql = require('../postgresql');

async function checkMOSequence() {
    try {
        console.log('Connecting to PostgreSQL...');
        await postgresql.connect();
        console.log('✅ Connected\n');

        // Check input_prod_auth untuk beberapa MO
        console.log('📋 Input Production Auth (should be sequential):');
        const inputProd = await postgresql.query(`
            SELECT manufacture_order_id, authenticity_first_scanned, authenticity_last_scanned
            FROM input_prod_auth
            ORDER BY manufacture_order_id
            LIMIT 5
        `);
        inputProd.rows.forEach(r => {
            const range = parseInt(r.authenticity_last_scanned) - parseInt(r.authenticity_first_scanned) + 1;
            console.log(`  ${r.manufacture_order_id}: ${r.authenticity_first_scanned} - ${r.authenticity_last_scanned} (${range} codes)`);
        });

        // Check vendor_scan untuk MO pertama (apakah berurutan atau random?)
        console.log('\n🔍 Vendor Scan untuk PROD/LIQUID/0001:');
        const vendorScan = await postgresql.query(`
            SELECT authenticity_label
            FROM vendor_scan
            WHERE manufacturing_order_id = 'PROD/LIQUID/0001'
            ORDER BY authenticity_label::integer
            LIMIT 30
        `);
        console.log(`  Total scanned: ${vendorScan.rows.length} codes`);
        console.log(`  First 30 codes (sorted by number):`);
        vendorScan.rows.forEach((r, i) => {
            if (i < 30) {
                console.log(`    ${i+1}. ${r.authenticity_label}`);
            }
        });

        // Check apakah ada gap atau berurutan
        console.log('\n📊 Checking sequence pattern:');
        const firstCode = parseInt(vendorScan.rows[0]?.authenticity_label || 0);
        const lastCode = parseInt(vendorScan.rows[vendorScan.rows.length - 1]?.authenticity_label || 0);
        console.log(`  First code: ${firstCode}`);
        console.log(`  Last code: ${lastCode}`);
        console.log(`  Range: ${lastCode - firstCode + 1}`);
        console.log(`  Scanned: ${vendorScan.rows.length}`);
        
        // Check apakah sequential atau random
        let sequential = true;
        for (let i = 1; i < Math.min(20, vendorScan.rows.length); i++) {
            const prev = parseInt(vendorScan.rows[i-1].authenticity_label);
            const curr = parseInt(vendorScan.rows[i].authenticity_label);
            if (curr !== prev + 1) {
                sequential = false;
                console.log(`  ⚠️  Gap detected: ${prev} -> ${curr} (not sequential)`);
                break;
            }
        }
        if (sequential && vendorScan.rows.length > 0) {
            console.log(`  ✅ First 20 codes are sequential`);
        }

        await postgresql.close();
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

checkMOSequence();



