/**
 * Insert Sample Data for Loss Tracking
 * Script untuk mengisi data dummy ke database PostgreSQL untuk testing loss tracking
 */

const postgresql = require('../postgresql');
const config = require('../config');

async function insertSampleData() {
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

        // 1. Insert Master Vendor Data
        console.log('📦 Inserting master_vendor data...');
        const masterVendorData = [];
        const rolls = ['ROLL001', 'ROLL002', 'ROLL003', 'ROLL004', 'ROLL005'];
        const vendors = ['Vendor A', 'Vendor B', 'Vendor C'];
        
        for (let i = 0; i < rolls.length; i++) {
            const roll = rolls[i];
            const vendor = vendors[i % vendors.length];
            const startCode = (i + 1) * 1000;
            const endCode = startCode + 999; // 1000 codes per roll
            
            for (let code = startCode; code <= endCode; code++) {
                masterVendorData.push({
                    roll: roll,
                    authenticity_code: code,
                    marketing_code: `MC${String(i + 1).padStart(3, '0')}`,
                    tanggal_kirim: new Date(2024, 10, 15 + i).toISOString().split('T')[0],
                    nama_vendor: vendor
                });
            }
        }

        // Insert in batches
        for (let i = 0; i < masterVendorData.length; i += 500) {
            const batch = masterVendorData.slice(i, i + 500);
            const values = batch.map((item, idx) => {
                const baseIdx = i + idx;
                const rollStart = item.authenticity_code - (item.authenticity_code % 1000);
                const rollEnd = rollStart + 999;
                return `('${item.roll}', ${item.authenticity_code}, '${item.marketing_code}', '${item.tanggal_kirim}', '${item.nama_vendor}', ${rollStart}, ${rollEnd}, 1000)`;
            }).join(',');
            
            await postgresql.query(`
                INSERT INTO master_vendor (roll, authenticity_code, marketing_code, tanggal_kirim, nama_vendor, roll_start_code, roll_end_code, total_codes_in_roll)
                VALUES ${values}
                ON CONFLICT DO NOTHING
            `);
        }
        console.log(`✅ Inserted ${masterVendorData.length} master_vendor records\n`);

        // 2. Note: master_vendor_auth removed - using master_vendor directly with aggregation
        console.log('✅ Master vendor data ready (using master_vendor directly)\n');

        // 3. Insert Production Start and End Data
        console.log('📊 Inserting production data...');
        const today = new Date();
        const productionDates = [];
        
        // Generate data for last 7 days
        for (let i = 0; i < 7; i++) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            productionDates.push(date.toISOString().split('T')[0]);
        }

        const leaders = ['John Doe', 'Jane Smith', 'Bob Wilson', 'Alice Brown'];
        const skus = ['SKU-001', 'SKU-002', 'SKU-003'];
        
        let moCounter = 1;
        for (const date of productionDates) {
            const moCount = Math.floor(Math.random() * 3) + 2; // 2-4 MO per day
            
            for (let mo = 0; mo < moCount; mo++) {
                const moNumber = `MO${String(moCounter).padStart(4, '0')}`;
                const leader = leaders[Math.floor(Math.random() * leaders.length)];
                const sku = skus[Math.floor(Math.random() * skus.length)];
                const rollNum = Math.floor(Math.random() * 5) + 1; // Roll 1-5
                
                // Calculate authenticity codes based on roll
                const rollIndex = rollNum - 1;
                const startCode = (rollIndex + 1) * 1000;
                const firstAuth = startCode + Math.floor(Math.random() * 100);
                const lastAuth = firstAuth + Math.floor(Math.random() * 800) + 100; // 100-900 codes used
                
                const startTime = new Date(date);
                startTime.setHours(8 + Math.floor(Math.random() * 2), Math.floor(Math.random() * 60), 0);
                
                const endTime = new Date(startTime);
                endTime.setHours(startTime.getHours() + Math.floor(Math.random() * 8) + 4); // 4-12 hours duration
                
                // Insert production_start
                await postgresql.query(`
                    INSERT INTO production_start 
                    (production_leader, mo_number, sku_name, authenticity_first, roll_number, created_at)
                    VALUES ($1, $2, $3, $4, $5, $6)
                    ON CONFLICT (mo_number, roll_number) DO UPDATE
                    SET production_leader = EXCLUDED.production_leader,
                        sku_name = EXCLUDED.sku_name,
                        authenticity_first = EXCLUDED.authenticity_first,
                        created_at = EXCLUDED.created_at
                `, [leader, moNumber, sku, firstAuth.toString(), rollNum, startTime]);
                
                // Insert production_end
                await postgresql.query(`
                    INSERT INTO production_end 
                    (production_leader, mo_number, sku_name, authenticity_last, roll_number, created_at)
                    VALUES ($1, $2, $3, $4, $5, $6)
                    ON CONFLICT (mo_number, roll_number) DO UPDATE
                    SET production_leader = EXCLUDED.production_leader,
                        sku_name = EXCLUDED.sku_name,
                        authenticity_last = EXCLUDED.authenticity_last,
                        created_at = EXCLUDED.created_at
                `, [leader, moNumber, sku, lastAuth.toString(), rollNum, endTime]);
                
                moCounter++;
            }
        }
        console.log(`✅ Inserted production data for ${moCounter - 1} MOs\n`);

        // 4. Generate input_prod_auth
        console.log('📊 Generating input_prod_auth...');
        for (const date of productionDates) {
            try {
                await postgresql.generateInputProdAuth(date);
            } catch (e) {
                console.warn(`Warning: Failed to generate for ${date}:`, e.message);
            }
        }
        console.log('✅ Input production auth generated\n');

        // 5. Insert Vendor Scan Data
        console.log('📷 Inserting vendor_scan data...');
        const vendorScanResult = await postgresql.query(`
            SELECT manufacture_order_id, authenticity_first_scanned, authenticity_last_scanned, first_scanned_at
            FROM input_prod_auth
            LIMIT 20
        `);
        const vendorScanCount = vendorScanResult.rows;

        for (const prod of vendorScanCount) {
            const moNumber = prod.manufacture_order_id;
            const firstAuth = prod.authenticity_first_scanned;
            const lastAuth = prod.authenticity_last_scanned;
            const scanDate = new Date(prod.first_scanned_at);
            
            // Simulate vendor scan: scan 90-95% of authenticity codes
            const totalCodes = lastAuth - firstAuth + 1;
            const scanCount = Math.floor(totalCodes * (0.90 + Math.random() * 0.05));
            const scannedCodes = [];
            
            // Randomly select codes to scan
            const codesToScan = new Set();
            while (codesToScan.size < scanCount) {
                const code = firstAuth + Math.floor(Math.random() * totalCodes);
                codesToScan.add(code);
            }
            
            // Insert vendor scan records
            for (const code of Array.from(codesToScan).slice(0, 100)) { // Limit to 100 per MO for performance
                const scanTime = new Date(scanDate);
                scanTime.setMinutes(scanTime.getMinutes() + Math.floor(Math.random() * 480)); // Within 8 hours
                
                await postgresql.query(`
                    INSERT INTO vendor_scan 
                    (manufacturing_order_id, authenticity_label, status, scanned_at)
                    VALUES ($1, $2, $3, $4)
                    ON CONFLICT DO NOTHING
                `, [moNumber, code.toString(), Math.random() > 0.1 ? 'OK' : 'REJECTED', scanTime]);
            }
        }
        console.log('✅ Vendor scan data inserted\n');

        // 6. Insert Final Scan Data
        console.log('📦 Inserting final_scan data...');
        const finalScanResult = await postgresql.query(`
            SELECT DISTINCT manufacture_order_id, sku_name, authenticity_first_scanned, authenticity_last_scanned
            FROM input_prod_auth
            LIMIT 20
        `);
        const finalScanMOs = finalScanResult.rows;

        for (const prod of finalScanMOs) {
            const moNumber = prod.manufacture_order_id;
            const skuName = prod.sku_name;
            const firstAuth = prod.authenticity_first_scanned;
            const lastAuth = prod.authenticity_last_scanned;
            
            // Final scan: 85-90% of input production (some loss during production)
            const inputQty = lastAuth - firstAuth + 1;
            const finalQty = Math.floor(inputQty * (0.85 + Math.random() * 0.05));
            
            const scanTime = new Date();
            scanTime.setDate(scanTime.getDate() - Math.floor(Math.random() * 7));
            scanTime.setHours(16 + Math.floor(Math.random() * 4), Math.floor(Math.random() * 60), 0);
            
            await postgresql.query(`
                INSERT INTO final_scan 
                (manufacturing_order_id, sku_name, count_product, scanned_at)
                VALUES ($1, $2, $3, $4)
            `, [moNumber, skuName, finalQty, scanTime]);
        }
        console.log('✅ Final scan data inserted\n');

        // 7. Calculate Loss Tracking for some MOs
        console.log('🧮 Calculating loss tracking...');
        const moListResult = await postgresql.query(`
            SELECT DISTINCT manufacture_order_id, DATE(first_scanned_at) as prod_date
            FROM input_prod_auth
            LIMIT 10
        `);
        const moList = moListResult.rows;

        let calculated = 0;
        for (const mo of moList) {
            try {
                await postgresql.calculateLossTracking(mo.manufacture_order_id, mo.prod_date);
                calculated++;
            } catch (e) {
                console.warn(`Warning: Failed to calculate for ${mo.manufacture_order_id}:`, e.message);
            }
        }
        console.log(`✅ Calculated loss tracking for ${calculated} MOs\n`);

        console.log('========================================');
        console.log('✅ Sample data insertion completed!');
        console.log('========================================');
        console.log('\nSummary:');
        console.log(`- Master Vendor: ${masterVendorData.length} records`);
        console.log(`- Production MOs: ${moCounter - 1} MOs`);
        console.log(`- Vendor Scan: Multiple records per MO`);
        console.log(`- Final Scan: ${finalScanMOs.length} records`);
        console.log(`- Loss Tracking: ${calculated} MOs calculated`);
        console.log('\n💡 Tips:');
        console.log('   - Open halaman Analisis untuk melihat data');
        console.log('   - Klik tab "Loss Tracking" untuk melihat hasil');
        console.log('   - Klik tab "Trace Authenticity" untuk trace nomor authenticity');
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
insertSampleData().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
});

