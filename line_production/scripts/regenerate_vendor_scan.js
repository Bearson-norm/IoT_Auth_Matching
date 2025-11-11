/**
 * Script untuk regenerate vendor_scan berdasarkan input_prod_auth
 */

const postgresql = require('../postgresql');

async function regenerateVendorScan() {
    try {
        console.log('Connecting to PostgreSQL...');
        await postgresql.connect();
        console.log('✅ Connected\n');

        // 1. Clear existing vendor_scan data
        console.log('🗑️  Clearing existing vendor_scan data...');
        await postgresql.query('DELETE FROM vendor_scan');
        console.log('✅ Vendor scan data cleared\n');

        // 2. Get all input_prod_auth data
        console.log('📋 Getting input_prod_auth data...');
        const inputProdResult = await postgresql.query(`
            SELECT manufacture_order_id, sku_name, authenticity_first_scanned, authenticity_last_scanned, first_scanned_at
            FROM input_prod_auth
            ORDER BY manufacture_order_id
        `);
        const inputProdData = inputProdResult.rows;
        console.log(`✅ Found ${inputProdData.length} production records\n`);

        const globalUsedLabels = new Set(); // Track all used authenticity_label globally to prevent duplicates
        let totalVendorScans = 0;
        let skippedDuplicates = 0;
        
        // 3. Generate vendor scan for each MO based on its authenticity range
        for (const prod of inputProdData) {
            const moNumber = prod.manufacture_order_id;
            const firstAuth = parseInt(prod.authenticity_first_scanned);
            const lastAuth = parseInt(prod.authenticity_last_scanned);
            const scanDate = new Date(prod.first_scanned_at);
            
            // Calculate total codes in range for this MO
            const totalCodesInRange = lastAuth - firstAuth + 1;
            
            // Generate vendor scan: scan 90-95% of the range (simulating real scenario)
            const scanPercentage = 0.90 + (Math.random() * 0.05); // 90-95%
            const targetScanCount = Math.floor(totalCodesInRange * scanPercentage);
            
            // Create array of all codes in range for this MO
            const codesInRange = [];
            for (let code = firstAuth; code <= lastAuth; code++) {
                codesInRange.push(code);
            }
            
            // Shuffle to randomize which codes are scanned
            for (let i = codesInRange.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [codesInRange[i], codesInRange[j]] = [codesInRange[j], codesInRange[i]];
            }
            
            // Take first targetScanCount codes to scan
            const codesToScan = codesInRange.slice(0, targetScanCount);
            
            console.log(`   MO ${moNumber}: Range ${firstAuth}-${lastAuth} (${totalCodesInRange} codes), Scanning ${codesToScan.length} codes (${(codesToScan.length/totalCodesInRange*100).toFixed(1)}%)`);
            
            // Insert vendor scan records for this MO
            // Use individual inserts to avoid parameter type issues
            for (const code of codesToScan) {
                const authenticityLabel = code.toString().padStart(5, '0');
                
                // Skip if this label was already used globally (to prevent duplicates across MOs)
                if (globalUsedLabels.has(authenticityLabel)) {
                    skippedDuplicates++;
                    continue;
                }
                
                // Scan time: 11:07:00 (after start time)
                const scanTime = new Date(scanDate);
                scanTime.setHours(11, 7, 0, 0);
                // Add some variation (0-30 minutes)
                scanTime.setMinutes(scanTime.getMinutes() + Math.floor(Math.random() * 30));
                
                const status = 'CORRECT'; // All CORRECT as per format
                
                try {
                    // Use ON CONFLICT DO NOTHING to handle any edge cases
                    const result = await postgresql.query(`
                        INSERT INTO vendor_scan 
                        (manufacturing_order_id, authenticity_label, status, scanned_at)
                        VALUES ($1, $2, $3, $4)
                        ON CONFLICT (authenticity_label) DO NOTHING
                        RETURNING id
                    `, [moNumber, authenticityLabel, status, scanTime]);
                    
                    // Only count if insert was successful (not a conflict)
                    if (result.rows.length > 0) {
                        globalUsedLabels.add(authenticityLabel);
                        totalVendorScans++;
                    }
                } catch (e) {
                    console.warn(`   Warning: Failed to insert ${authenticityLabel} for MO ${moNumber}:`, e.message);
                }
            }
        }
        console.log(`\n✅ Inserted ${totalVendorScans} vendor scan records${skippedDuplicates > 0 ? ` (${skippedDuplicates} duplicates skipped)` : ''}\n`);

        // 4. Verify data
        console.log('📊 Verifying vendor scan data...');
        const verifyResult = await postgresql.query(`
            SELECT 
                manufacturing_order_id,
                COUNT(DISTINCT authenticity_label) as qty
            FROM vendor_scan
            GROUP BY manufacturing_order_id
            ORDER BY manufacturing_order_id
            LIMIT 10
        `);
        console.log('Sample Vendor Scan Counts:');
        verifyResult.rows.forEach(r => {
            console.log(`  MO ${r.manufacturing_order_id}: ${r.qty} scans`);
        });

    } catch (error) {
        console.error('❌ Error:', error);
        throw error;
    } finally {
        await postgresql.close();
        process.exit(0);
    }
}

regenerateVendorScan();

