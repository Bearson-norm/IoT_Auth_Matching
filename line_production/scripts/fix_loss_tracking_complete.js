/**
 * Script untuk memperbaiki dan menghitung ulang semua loss tracking
 * dengan formula yang benar
 */

const postgresql = require('../postgresql');

async function fixAllLossTracking() {
    try {
        console.log('Connecting to PostgreSQL...');
        await postgresql.connect();
        console.log('✅ Connected\n');

        // 1. Hapus semua data loss tracking yang salah
        console.log('🗑️  Deleting all existing loss tracking results...');
        await postgresql.query('DELETE FROM loss_tracking_result');
        console.log('✅ Deleted all existing results\n');

        // 2. Ambil semua input_prod_auth untuk mendapatkan daftar MO
        console.log('📋 Getting all production data...');
        const inputProdResult = await postgresql.query(`
            SELECT DISTINCT 
                manufacture_order_id,
                sku_name,
                roll_number,
                authenticity_first_scanned,
                authenticity_last_scanned,
                first_scanned_at,
                production_leader
            FROM input_prod_auth
            ORDER BY manufacture_order_id, first_scanned_at
        `);
        console.log(`✅ Found ${inputProdResult.rows.length} production records\n`);

        let success = 0;
        let failed = 0;

        // 3. Hitung loss tracking untuk setiap MO
        for (const prod of inputProdResult.rows) {
            try {
                const moNumber = prod.manufacture_order_id;
                const prodDate = new Date(prod.first_scanned_at);
                const dateStr = prodDate.toISOString().split('T')[0]; // YYYY-MM-DD
                
                console.log(`\n📊 Processing MO: ${moNumber}, Date: ${dateStr}`);

                // Get quantities
                const firstAuth = parseInt(prod.authenticity_first_scanned) || 0;
                const lastAuth = parseInt(prod.authenticity_last_scanned) || 0;
                const inputQty = lastAuth - firstAuth + 1;

                // Get vendor scan count (by MO, ignore date for now)
                const vendorScanResult = await postgresql.query(`
                    SELECT COUNT(DISTINCT authenticity_label) as qty
                    FROM vendor_scan
                    WHERE manufacturing_order_id = $1
                `, [moNumber]);
                const vendorQty = parseInt(vendorScanResult.rows[0]?.qty || 0);

                // Get final scan count (by MO, ignore date for now)
                const finalScanResult = await postgresql.query(`
                    SELECT COALESCE(SUM(count_product), 0) as qty
                    FROM final_scan
                    WHERE manufacturing_order_id = $1
                `, [moNumber]);
                const finalQty = parseInt(finalScanResult.rows[0]?.qty || 0);

                // Get master vendor quantity (from roll)
                const rollNumber = prod.roll_number;
                const rollNumberStr = rollNumber !== null && rollNumber !== undefined 
                    ? rollNumber.toString().padStart(3, '0') 
                    : '000';
                
                const masterVendorResult = await postgresql.query(`
                    SELECT COUNT(*) as qty
                    FROM master_vendor
                    WHERE roll = $1
                `, [rollNumberStr]);
                const masterQty = parseInt(masterVendorResult.rows[0]?.qty || 0);

                console.log(`   Master Qty: ${masterQty}`);
                console.log(`   Input Qty: ${inputQty}`);
                console.log(`   Vendor Qty: ${vendorQty}`);
                console.log(`   Final Qty: ${finalQty}`);

                // Calculate losses
                // Loss Input Production: Products produced but not scanned at vendor
                // Formula: Input Production Qty - Vendor Scan Qty
                const lossInputProd = Math.max(0, inputQty - vendorQty);
                
                // Loss Final Scan: Products scanned at vendor but not at final scan
                // Formula: Vendor Scan Qty - Final Scan Qty
                // This shows how many products were lost between vendor scan and final scan
                const lossFinalScan = Math.max(0, vendorQty - finalQty);
                
                // Total Loss: Actual production loss (from input production to final scan)
                // Formula: Input Production Qty - Final Scan Qty
                const totalLoss = Math.max(0, inputQty - finalQty);
                
                // Loss Percentage: Based on input quantity
                const lossPercentage = inputQty > 0 ? ((totalLoss / inputQty) * 100).toFixed(2) : '0.00';
                
                // Loss Vendor Scan: Not used in current calculation (set to 0)
                const lossVendorScan = 0;

                console.log(`   Loss Input Production: ${lossInputProd} (Input ${inputQty} - Vendor ${vendorQty})`);
                console.log(`   Loss Final Scan: ${lossFinalScan} (Vendor ${vendorQty} - Final ${finalQty})`);
                console.log(`   Total Loss: ${totalLoss} (${lossPercentage}%) (Input ${inputQty} - Final ${finalQty})`);

                // Insert or update
                await postgresql.query(`
                    INSERT INTO loss_tracking_result (
                        manufacturing_order_id, sku_name, production_date,
                        master_vendor_qty, input_prod_qty, vendor_scan_qty, final_scan_qty,
                        loss_vendor_scan, loss_input_prod, loss_final_scan,
                        total_loss, loss_percentage
                    )
                    VALUES ($1, $2, $3::date, $4, $5, $6, $7, $8, $9, $10, $11, $12)
                    ON CONFLICT (manufacturing_order_id, production_date) DO UPDATE
                    SET master_vendor_qty = EXCLUDED.master_vendor_qty,
                        input_prod_qty = EXCLUDED.input_prod_qty,
                        vendor_scan_qty = EXCLUDED.vendor_scan_qty,
                        final_scan_qty = EXCLUDED.final_scan_qty,
                        loss_vendor_scan = EXCLUDED.loss_vendor_scan,
                        loss_input_prod = EXCLUDED.loss_input_prod,
                        loss_final_scan = EXCLUDED.loss_final_scan,
                        total_loss = EXCLUDED.total_loss,
                        loss_percentage = EXCLUDED.loss_percentage
                `, [
                    moNumber,
                    prod.sku_name,
                    dateStr,
                    masterQty,
                    inputQty,
                    vendorQty,
                    finalQty,
                    lossVendorScan,
                    lossInputProd,
                    lossFinalScan,
                    totalLoss,
                    lossPercentage
                ]);

                success++;
                console.log(`   ✅ Saved`);

            } catch (e) {
                failed++;
                console.error(`   ❌ Error: ${e.message}`);
            }
        }

        console.log('\n========================================');
        console.log('✅ Loss tracking fix completed!');
        console.log(`   Success: ${success}`);
        console.log(`   Failed: ${failed}`);
        console.log('========================================\n');

    } catch (error) {
        console.error('❌ Error:', error);
        throw error;
    } finally {
        await postgresql.close();
        process.exit(0);
    }
}

fixAllLossTracking();

