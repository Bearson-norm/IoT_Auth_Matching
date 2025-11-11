/**
 * Insert Dummy Data dengan Format Spesifik
 * Script untuk mengisi data dummy ke database PostgreSQL dengan format yang ditentukan
 */

const postgresql = require('../postgresql');

async function insertDummyData() {
    try {
        console.log('Connecting to PostgreSQL...');
        await postgresql.connect();
        console.log('✅ Connected to PostgreSQL\n');

        // 0. Ensure master_vendor table exists
        console.log('🔧 Ensuring master_vendor table exists...');
        await postgresql.query(`
            CREATE TABLE IF NOT EXISTS master_vendor (
                id SERIAL PRIMARY KEY,
                roll VARCHAR(50) NOT NULL,
                authenticity_code INTEGER NOT NULL,
                marketing_code VARCHAR(50),
                tanggal_kirim DATE,
                nama_vendor VARCHAR(100),
                roll_start_code INTEGER,
                roll_end_code INTEGER,
                total_codes_in_roll INTEGER,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log('✅ Master vendor table ready\n');

        // 1. Clear existing data
        console.log('🗑️  Clearing existing data...');
        await postgresql.query('DELETE FROM final_scan');
        await postgresql.query('DELETE FROM vendor_scan');
        await postgresql.query('DELETE FROM input_prod_auth');
        await postgresql.query('DELETE FROM master_vendor');
        await postgresql.query('DELETE FROM production_changeover');
        await postgresql.query('DELETE FROM production_end');
        await postgresql.query('DELETE FROM production_start');
        await postgresql.query('DELETE FROM loss_tracking_result');
        console.log('✅ Existing data cleared\n');

        // 2. Generate MO numbers (21 MOs for 7 days, 3 MOs per day)
        const moNumbers = [];
        for (let i = 1; i <= 21; i++) {
            moNumbers.push(`PROD/LIQUID/${String(i).padStart(4, '0')}`);
        }
        console.log(`📋 Generated ${moNumbers.length} MO numbers\n`);

        // 3. Insert Master Vendor Data
        // Format: [roll, authenticity_code, marketing_code, tanggal_kirim, nama_vendor]
        // Example: [000, 10000, MKT000, 09/11/2025, SEAL]
        // Note: authenticity_code 10000 means the roll has 10000 codes total
        console.log('📦 Inserting master_vendor data...');
        // Use 7 days ago as base date (7 days backward from today)
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const baseDate = new Date(today);
        baseDate.setDate(baseDate.getDate() - 7); // 7 days ago
        const vendors = ['SEAL'];
        
        // Create master vendor data based on MO count (21 MOs = 21 rolls)
        // Each roll has 10000 authenticity codes (1 to 10000)
        const masterVendorData = [];
        
        for (let rollNum = 0; rollNum < moNumbers.length; rollNum++) {
            const roll = String(rollNum).padStart(3, '0'); // 000, 001, 002, etc.
            const marketingCode = `MKT${String(rollNum).padStart(3, '0')}`; // MKT000, MKT001, etc.
            const vendor = 'SEAL'; // All from SEAL
            const tanggalKirim = baseDate.toISOString().split('T')[0]; // Use base date (7 days ago)
            
            // Each roll has 10000 authenticity codes
            // Roll 000: codes 1-10000
            // Roll 001: codes 10001-20000
            // Roll 002: codes 20001-30000
            // etc. (to ensure uniqueness across rolls)
            const codesPerRoll = 10000;
            const rollStartCode = (rollNum * codesPerRoll) + 1;
            const rollEndCode = rollStartCode + codesPerRoll - 1;
            
            for (let code = rollStartCode; code <= rollEndCode; code++) {
                masterVendorData.push({
                    roll: roll,
                    authenticity_code: code,
                    marketing_code: marketingCode,
                    tanggal_kirim: tanggalKirim,
                    nama_vendor: vendor,
                    roll_start_code: rollStartCode,
                    roll_end_code: rollEndCode,
                    total_codes_in_roll: codesPerRoll
                });
            }
        }

        // Insert in batches
        console.log(`   Inserting ${masterVendorData.length} records in batches...`);
        for (let i = 0; i < masterVendorData.length; i += 1000) {
            const batch = masterVendorData.slice(i, i + 1000);
            const values = batch.map(item => {
                return `('${item.roll}', ${item.authenticity_code}, '${item.marketing_code}', '${item.tanggal_kirim}', '${item.nama_vendor}', ${item.roll_start_code}, ${item.roll_end_code}, ${item.total_codes_in_roll})`;
            }).join(',');
            
            await postgresql.query(`
                INSERT INTO master_vendor (roll, authenticity_code, marketing_code, tanggal_kirim, nama_vendor, roll_start_code, roll_end_code, total_codes_in_roll)
                VALUES ${values}
            `);
            
            if ((i + 1000) % 10000 === 0) {
                console.log(`   Inserted ${Math.min(i + 1000, masterVendorData.length)} records...`);
            }
        }
        console.log(`✅ Inserted ${masterVendorData.length} master_vendor records\n`);

        // 4. Note: master_vendor_auth removed - using master_vendor directly with aggregation
        console.log('✅ Master vendor data ready (using master_vendor directly)\n');

        // 5. Insert Production Start and End Data (for 7 days, 21 MOs)
        // Format: [PROD/LIQUID/0001, ICY MINT, 00001, 09001, 09/11/2025; 09.36.00, 09/11/2025; 17.36.00, JOHN DOE]
        console.log('📊 Inserting production data (7 days backward from today, 21 MOs)...');
        const sku = 'ICY MINT'; // All use ICY MINT
        
        // Generate dates for 7 days backward from today (7 days ago to yesterday)
        const productionDates = [];
        for (let i = 6; i >= 0; i--) { // Start from 6 days ago, go to yesterday (0 days ago)
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            productionDates.push(date.toISOString().split('T')[0]);
        }
        console.log(`   Production dates: ${productionDates.join(', ')}\n`);

        // List of different leaders
        const leaderList = [
            'JOHN DOE',
            'JANE SMITH',
            'BOB JOHNSON',
            'ALICE WILLIAMS',
            'CHARLIE BROWN',
            'DIANA PRINCE',
            'EDWARD NORTON',
            'FIONA APPLE'
        ];
        
        // Pattern: Each leader in a day does: Start -> Changeover -> End
        // For each day, assign 1-2 leaders, each leader handles a sequence of MOs
        // Example pattern for one leader in one day:
        //   08:00 - Start MO1
        //   10:00 - Changeover MO1 -> MO2
        //   12:00 - Changeover MO2 -> MO3 (if 3 MOs)
        //   17:00 - End MO3 (last MO)
        let moIndex = 0;
        for (let dayIndex = 0; dayIndex < productionDates.length && moIndex < moNumbers.length; dayIndex++) {
            const date = productionDates[dayIndex];
            // 1-2 leaders per day (alternate)
            const leadersPerDay = dayIndex % 2 === 0 ? 1 : 2;
            const totalMOsForDay = 3; // 3 MOs per day
            const moPerLeader = Math.ceil(totalMOsForDay / leadersPerDay);
            
            for (let leaderIdx = 0; leaderIdx < leadersPerDay && moIndex < moNumbers.length; leaderIdx++) {
                const leader = leaderList[(dayIndex * 2 + leaderIdx) % leaderList.length];
                // Calculate how many MOs this leader will handle
                const remainingMOs = moNumbers.length - moIndex;
                const remainingMOsForDay = totalMOsForDay - (leaderIdx * moPerLeader);
                const moCountForLeader = Math.min(moPerLeader, remainingMOs, remainingMOsForDay);
                
                if (moCountForLeader <= 0) break;
                
                let previousMO = null;
                let previousSKU = null;
                let previousLastAuth = null;
                let previousRoll = null;
                let firstMO = null;
                
                // First MO: Start production
                if (moIndex < moNumbers.length) {
                    const moNumber = moNumbers[moIndex];
                    firstMO = moNumber;
                    const rollNum = moIndex;
                    const codesPerMO = 900;
                    const codesPerRoll = 10000;
                    const rollStartCode = (rollNum * codesPerRoll) + 1;
                    const firstAuth = rollStartCode;
                    const actualLastAuth = rollStartCode + codesPerMO - 1;
                    
                    // Start time: 08:00:00 (morning)
                    const startTime = new Date(date + 'T08:00:00');
                    startTime.setHours(8, 0, 0, 0);
                    
                    // Insert production_start
                    await postgresql.query(`
                        INSERT INTO production_start 
                        (production_leader, mo_number, sku_name, authenticity_first, roll_number, created_at)
                        VALUES ($1, $2, $3, $4, $5, $6)
                    `, [leader, moNumber, sku, firstAuth.toString().padStart(5, '0'), rollNum, startTime]);
                    
                    previousMO = moNumber;
                    previousSKU = sku;
                    previousLastAuth = actualLastAuth;
                    previousRoll = rollNum;
                    moIndex++;
                    
                    console.log(`  [${date}] ${leader}: Started ${moNumber} at 08:00`);
                }
                
                // Middle MOs: Changeover (if more than 1 MO for this leader)
                // For each changeover, we need to:
                // 1. End the previous MO (before changeover)
                // 2. Create changeover record
                // 3. Start the new MO (after changeover)
                for (let changeoverIdx = 1; changeoverIdx < moCountForLeader && moIndex < moNumbers.length; changeoverIdx++) {
                    // First, end the previous MO before changeover
                    const previousEndTime = new Date(date + `T${10 + (changeoverIdx - 1) * 2}:00:00`);
                    previousEndTime.setHours(10 + (changeoverIdx - 1) * 2, 0, 0, 0);
                    previousEndTime.setMinutes(previousEndTime.getMinutes() - 5); // 5 minutes before changeover
                    
                    await postgresql.query(`
                        INSERT INTO production_end 
                        (production_leader, mo_number, sku_name, authenticity_last, roll_number, created_at)
                        VALUES ($1, $2, $3, $4, $5, $6)
                        ON CONFLICT (mo_number, roll_number) DO UPDATE
                        SET production_leader = EXCLUDED.production_leader,
                            sku_name = EXCLUDED.sku_name,
                            authenticity_last = EXCLUDED.authenticity_last,
                            created_at = EXCLUDED.created_at
                    `, [leader, previousMO, previousSKU, previousLastAuth.toString().padStart(5, '0'), previousRoll, previousEndTime]);
                    
                    // Now create the new MO
                    const newMONumber = moNumbers[moIndex];
                    const newRollNum = moIndex;
                    const codesPerMO = 900;
                    const codesPerRoll = 10000;
                    const rollStartCode = (newRollNum * codesPerRoll) + 1;
                    const firstAuth = rollStartCode;
                    const actualLastAuth = rollStartCode + codesPerMO - 1;
                    
                    // Changeover time: 10:00, 12:00, etc. (2 hours apart)
                    const changeoverHour = 10 + (changeoverIdx - 1) * 2;
                    const changeoverTime = new Date(date + `T${changeoverHour}:00:00`);
                    changeoverTime.setHours(changeoverHour, 0, 0, 0);
                    
                    // Insert changeover
                    await postgresql.query(`
                        INSERT INTO production_changeover 
                        (production_leader, previous_mo_number, new_mo_number, previous_sku_name, new_sku_name, authenticity_initial, roll_number, created_at)
                        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                    `, [leader, previousMO, newMONumber, previousSKU, sku, previousLastAuth.toString().padStart(5, '0'), newRollNum, changeoverTime]);
                    
                    // Insert production_start for new MO (changeover creates a new start)
                    const newStartTime = new Date(changeoverTime);
                    newStartTime.setMinutes(newStartTime.getMinutes() + 5); // 5 minutes after changeover
                    await postgresql.query(`
                        INSERT INTO production_start 
                        (production_leader, mo_number, sku_name, authenticity_first, roll_number, created_at)
                        VALUES ($1, $2, $3, $4, $5, $6)
                    `, [leader, newMONumber, sku, firstAuth.toString().padStart(5, '0'), newRollNum, newStartTime]);
                    
                    console.log(`  [${date}] ${leader}: Ended ${previousMO} at ${previousEndTime.getHours()}:${String(previousEndTime.getMinutes()).padStart(2, '0')}, Changeover to ${newMONumber} at ${changeoverHour}:00`);
                    
                    previousMO = newMONumber;
                    previousSKU = sku;
                    previousLastAuth = actualLastAuth;
                    previousRoll = newRollNum;
                    moIndex++;
                }
                
                // Last MO: End production (end the last MO in the sequence)
                if (previousMO) {
                    // End time: 17:00:00 (end of day)
                    const endTime = new Date(date + 'T17:00:00');
                    endTime.setHours(17, 0, 0, 0);
                    
                    // Insert production_end
                    await postgresql.query(`
                        INSERT INTO production_end 
                        (production_leader, mo_number, sku_name, authenticity_last, roll_number, created_at)
                        VALUES ($1, $2, $3, $4, $5, $6)
                    `, [leader, previousMO, previousSKU, previousLastAuth.toString().padStart(5, '0'), previousRoll, endTime]);
                    
                    console.log(`  [${date}] ${leader}: Ended ${previousMO} at 17:00`);
                }
            }
        }
        console.log(`✅ Inserted production data for ${moIndex} MOs with realistic pattern (Start -> Changeover -> End)\n`);

        // 6. Generate input_prod_auth
        // Format: [PROD/LIQUID/0001, ICY MINT, 00001, 09001, 09/11/2025; 09.36.00, 09/11/2025; 17.36.00, JOHN DOE]
        console.log('📊 Generating input_prod_auth...');
        for (const date of productionDates) {
            try {
                await postgresql.generateInputProdAuth(date);
            } catch (e) {
                console.warn(`Warning: Failed to generate for ${date}:`, e.message);
            }
        }
        console.log('✅ Input production auth generated\n');

        // 7. Insert Vendor Scan Data
        // Format: [PROD/LIQUID/0001, ICY MINT, 00001, CORRECT, 09/11/2025; 11.07.00]
        // Generate vendor scan for each MO based on authenticity range from input_prod_auth
        console.log('📷 Inserting vendor_scan data (based on input_prod_auth range for each MO)...');
        const inputProdResult = await postgresql.query(`
            SELECT manufacture_order_id, sku_name, authenticity_first_scanned, authenticity_last_scanned, first_scanned_at
            FROM input_prod_auth
            ORDER BY manufacture_order_id
        `);
        const inputProdData = inputProdResult.rows;

        const globalUsedLabels = new Set(); // Track all used authenticity_label globally to prevent duplicates
        let totalVendorScans = 0;
        let skippedDuplicates = 0;
        
        // Generate vendor scan for each MO based on its authenticity range
        for (const prod of inputProdData) {
            const moNumber = prod.manufacture_order_id;
            const firstAuth = parseInt(prod.authenticity_first_scanned);
            const lastAuth = parseInt(prod.authenticity_last_scanned);
            const scanDate = new Date(prod.first_scanned_at);
            
            // Calculate total codes in range for this MO
            const totalCodesInRange = lastAuth - firstAuth + 1;
            
            // Generate vendor scan: scan 70-85% of the range (ensuring Input Production QTY > Vendor Scan QTY)
            // This simulates real scenario where not all labels are scanned at vendor
            const scanPercentage = 0.70 + (Math.random() * 0.15); // 70-85%
            const targetScanCount = Math.floor(totalCodesInRange * scanPercentage);
            
            // Ensure vendor scan is always less than input production quantity
            // Add a small random reduction to ensure it's always less
            const finalScanCount = Math.max(1, Math.min(targetScanCount, totalCodesInRange - 1));
            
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
            
            // Take first finalScanCount codes to scan (ensuring it's less than total)
            const codesToScan = codesInRange.slice(0, finalScanCount);
            
            console.log(`   MO ${moNumber}: Range ${firstAuth}-${lastAuth} (Input Prod: ${totalCodesInRange}, Vendor Scan: ${codesToScan.length}, ${(codesToScan.length/totalCodesInRange*100).toFixed(1)}%)`);
            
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
        console.log(`✅ Inserted ${totalVendorScans} vendor scan records${skippedDuplicates > 0 ? ` (${skippedDuplicates} duplicates skipped)` : ''}\n`);

        // 8. Insert Final Scan Data
        // Format: [PROD/LIQUID/0001, ICY MINT, 9989]
        // count_product based on vendor_scan_qty (ensuring vendor_scan_qty > final_scan_qty)
        console.log('📦 Inserting final_scan data (based on vendor_scan_qty)...');
        
        // Get vendor scan count per MO
        const vendorScanCounts = await postgresql.query(`
            SELECT 
                manufacturing_order_id,
                COUNT(*) as vendor_scan_qty
            FROM vendor_scan
            GROUP BY manufacturing_order_id
        `);
        
        // Create a map for quick lookup
        const vendorScanMap = new Map();
        vendorScanCounts.rows.forEach(row => {
            vendorScanMap.set(row.manufacturing_order_id, parseInt(row.vendor_scan_qty));
        });
        
        // Get MOs from input_prod_auth to get SKU and scan date
        const finalScanMOs = await postgresql.query(`
            SELECT DISTINCT 
                manufacture_order_id, 
                sku_name, 
                first_scanned_at
            FROM input_prod_auth
            ORDER BY manufacture_order_id
        `);

        let finalScanInserted = 0;
        for (const prod of finalScanMOs.rows) {
            const moNumber = prod.manufacture_order_id;
            const skuName = prod.sku_name;
            const vendorScanQty = vendorScanMap.get(moNumber) || 0;
            
            if (vendorScanQty === 0) {
                console.warn(`   Warning: No vendor scan found for MO ${moNumber}, skipping final scan`);
                continue;
            }
            
            // Final scan: 85-95% of vendor scan (ensuring vendor_scan_qty > final_scan_qty)
            // This simulates real scenario where some products are lost between vendor scan and final scan
            const finalScanPercentage = 0.85 + (Math.random() * 0.10); // 85-95%
            let finalQty = Math.floor(vendorScanQty * finalScanPercentage);
            
            // Ensure final scan is always less than vendor scan (minimum difference of 1)
            finalQty = Math.max(1, Math.min(finalQty, vendorScanQty - 1));
            
            // Scan time: end of production day (same as end time)
            const scanDate = new Date(prod.first_scanned_at);
            const scanTime = new Date(scanDate);
            scanTime.setHours(17, 36, 0, 0);
            
            await postgresql.query(`
                INSERT INTO final_scan 
                (manufacturing_order_id, sku_name, count_product, scanned_at)
                VALUES ($1, $2, $3, $4)
            `, [moNumber, skuName, finalQty, scanTime]);
            
            console.log(`   MO ${moNumber}: Vendor Scan: ${vendorScanQty}, Final Scan: ${finalQty} (${((finalQty/vendorScanQty)*100).toFixed(1)}%)`);
            finalScanInserted++;
        }
        console.log(`✅ Inserted ${finalScanInserted} final scan records\n`);

        // 9. Calculate Loss Tracking for all MOs
        console.log('🧮 Calculating loss tracking...');
        const moListResult = await postgresql.query(`
            SELECT DISTINCT 
                manufacture_order_id, 
                DATE(first_scanned_at) as prod_date
            FROM input_prod_auth
            ORDER BY manufacture_order_id
        `);
        const moList = moListResult.rows;

        let calculated = 0;
        let failed = 0;
        for (const mo of moList) {
            try {
                // Normalize date format
                let prodDate = mo.prod_date;
                if (prodDate instanceof Date) {
                    prodDate = prodDate.toISOString().split('T')[0];
                } else if (typeof prodDate === 'string') {
                    prodDate = prodDate.split('T')[0];
                }
                
                console.log(`   Calculating for MO: ${mo.manufacture_order_id}, Date: ${prodDate}...`);
                await postgresql.calculateLossTracking(mo.manufacture_order_id, prodDate);
                calculated++;
            } catch (e) {
                failed++;
                console.warn(`   ⚠️  Failed to calculate for ${mo.manufacture_order_id}: ${e.message}`);
            }
        }
        console.log(`✅ Calculated loss tracking for ${calculated} MOs${failed > 0 ? ` (${failed} failed)` : ''}\n`);

        console.log('========================================');
        console.log('✅ Dummy data insertion completed!');
        console.log('========================================');
        console.log('\nSummary:');
        console.log(`- Master Vendor: ${masterVendorData.length} records (${moNumbers.length} rolls, 10000 codes each)`);
        console.log(`- Production MOs: ${moIndex} MOs (7 days backward from today, 3 MOs per day)`);
        console.log(`- Production Dates: ${productionDates[0]} to ${productionDates[productionDates.length - 1]}`);
        console.log(`- Input Prod Auth: Generated from production data`);
        console.log(`- Vendor Scan: ${totalVendorScans} records`);
        console.log(`- Final Scan: ${finalScanMOs.rows.length} records`);
        console.log(`- Loss Tracking: ${calculated} MOs calculated`);
        console.log('\n💡 Data Format:');
        console.log('   - Master Vendor: [roll, authenticity_code, marketing_code, tanggal_kirim, nama_vendor]');
        console.log('   - Input Prod Auth: [MO, SKU, auth_first, auth_last, first_scanned_at, last_scanned_at, leader]');
        console.log('   - Vendor Scan: [MO, authenticity_label, status, scanned_at]');
        console.log('   - Final Scan: [MO, SKU, count_product]');
        console.log('\n');

    } catch (error) {
        console.error('❌ Error:', error);
        throw error;
    } finally {
        await postgresql.close();
        process.exit(0);
    }
}

// Run
insertDummyData().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
});

