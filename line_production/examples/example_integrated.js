/**
 * Contoh Penggunaan Bersama: Warehouse API + Odoo API
 * File ini menunjukkan cara menggunakan kedua API secara bersamaan
 */

const WarehouseService = require('../services/warehouseService');
const OdooService = require('../services/odooService');

// Inisialisasi services
const warehouseService = new WarehouseService();
const odooService = new OdooService();

// ============================================
// CONTOH 1: Validasi Authenticity & Track Produksi
// ============================================
async function contoh1_ValidateAndTrack(marketingId, moNumber) {
    console.log('\n' + '='.repeat(60));
    console.log('CONTOH 1: Validasi Authenticity & Track Produksi');
    console.log('='.repeat(60));
    
    try {
        // Step 1: Validasi authenticity dari Warehouse API
        console.log('\n📦 Step 1: Validating authenticity...');
        console.log(`   Marketing ID: ${marketingId}`);
        
        const vendor = await warehouseService.getVendorByMarketingId(marketingId);
        
        if (!vendor.success || !vendor.data || vendor.data.length === 0) {
            console.log('❌ Vendor validation failed');
            return;
        }
        
        const vendorData = vendor.data[0];
        console.log('✅ Vendor validated:');
        console.log('   Marketing ID:', vendorData.marketing_id || vendorData.marketing_code);
        console.log('   Vendor Name:', vendorData.vendor_name || vendorData.nama_vendor);
        
        if (vendorData.roll_start_code && vendorData.roll_end_code) {
            console.log('   Authenticity Range:', 
                vendorData.roll_start_code, '-', vendorData.roll_end_code);
        }
        
        // Step 2: Track produksi dari Odoo API
        console.log('\n🏭 Step 2: Tracking production...');
        console.log(`   MO Number: ${moNumber}`);
        
        const domain = [["origin", "=", moNumber]];
        const pickings = await odooService.searchStockPicking(domain, null, 10, 0);
        
        if (pickings.length === 0) {
            console.log(`❌ No production found for MO: ${moNumber}`);
            return;
        }
        
        console.log(`✅ Found ${pickings.length} picking(s):`);
        pickings.forEach(picking => {
            console.log(`   - ${picking.name} (${picking.state})`);
        });
        
        // Step 3: Get detailed moves
        console.log('\n📊 Step 3: Getting production details...');
        const result = await odooService.getStockMoveFromPicking(pickings);
        
        console.log(`✅ Production details:`);
        console.log(`   Total Moves: ${result.moves.length}`);
        
        result.pickings.forEach((picking, index) => {
            console.log(`\n   Picking ${index + 1}: ${picking.name}`);
            if (picking.moves && picking.moves.length > 0) {
                picking.moves.forEach(move => {
                    const productName = move.product_id ? move.product_id[1] : 'N/A';
                    const qty = move.quantity_done || move.product_uom_qty || 0;
                    console.log(`     - ${productName}: ${qty}`);
                });
            }
        });
        
        console.log('\n✅ Workflow completed successfully!');
        
        return {
            vendor: vendorData,
            pickings: result.pickings,
            moves: result.moves
        };
        
    } catch (error) {
        console.error('❌ Error in workflow:', error.message);
        return null;
    }
}

// ============================================
// CONTOH 2: Batch Processing
// ============================================
async function contoh2_BatchProcess(marketingIds, moNumbers) {
    console.log('\n' + '='.repeat(60));
    console.log('CONTOH 2: Batch Processing');
    console.log('='.repeat(60));
    
    const results = [];
    
    for (let i = 0; i < marketingIds.length; i++) {
        const marketingId = marketingIds[i];
        const moNumber = moNumbers[i];
        
        try {
            console.log(`\nProcessing ${i + 1}/${marketingIds.length}:`);
            console.log(`   Marketing ID: ${marketingId}`);
            console.log(`   MO Number: ${moNumber}`);
            
            // Validate vendor
            const vendor = await warehouseService.getVendorByMarketingId(marketingId);
            const vendorValid = vendor.success && vendor.data && vendor.data.length > 0;
            
            // Track production
            const domain = [["origin", "=", moNumber]];
            const pickings = await odooService.searchStockPicking(domain, null, 10, 0);
            
            results.push({
                marketingId,
                moNumber,
                vendorValid,
                pickingsFound: pickings.length,
                success: vendorValid && pickings.length > 0
            });
            
            console.log(`   ✅ Vendor: ${vendorValid ? 'Valid' : 'Invalid'}`);
            console.log(`   ✅ Pickings: ${pickings.length}`);
            
            // Delay untuk avoid rate limiting
            await new Promise(resolve => setTimeout(resolve, 500));
            
        } catch (error) {
            console.error(`   ❌ Error: ${error.message}`);
            results.push({
                marketingId,
                moNumber,
                error: error.message,
                success: false
            });
        }
    }
    
    // Summary
    console.log('\n' + '='.repeat(60));
    console.log('BATCH PROCESSING SUMMARY');
    console.log('='.repeat(60));
    
    results.forEach((result, index) => {
        const status = result.success ? '✅' : '❌';
        console.log(`${index + 1}. ${status} ${result.marketingId}`);
        console.log(`   Vendor: ${result.vendorValid ? 'Valid' : 'Invalid'}`);
        console.log(`   Pickings: ${result.pickingsFound || 0}`);
        if (result.error) {
            console.log(`   Error: ${result.error}`);
        }
    });
    
    const successCount = results.filter(r => r.success).length;
    console.log(`\n✅ Success: ${successCount}/${results.length}`);
    
    return results;
}

// ============================================
// CONTOH 3: Validasi Authenticity Code dengan Range Check
// ============================================
async function contoh3_ValidateAuthenticityWithRange(marketingId, authenticityCode) {
    console.log('\n' + '='.repeat(60));
    console.log('CONTOH 3: Validasi Authenticity Code dengan Range Check');
    console.log('='.repeat(60));
    
    try {
        console.log(`\n🔍 Validating:`);
        console.log(`   Marketing ID: ${marketingId}`);
        console.log(`   Authenticity Code: ${authenticityCode}`);
        
        // Get vendor data from Warehouse API
        const vendor = await warehouseService.getVendorByMarketingId(marketingId);
        
        if (!vendor.success || !vendor.data || vendor.data.length === 0) {
            console.log('\n❌ Vendor not found');
            return { valid: false, reason: 'Vendor not found' };
        }
        
        const vendorData = vendor.data[0];
        const startCode = vendorData.roll_start_code || vendorData.authenticity;
        const endCode = vendorData.roll_end_code || (startCode + 1000);
        
        // Check range
        const inRange = authenticityCode >= startCode && authenticityCode <= endCode;
        
        console.log('\n📊 Validation Result:');
        console.log(`   Vendor: ${vendorData.vendor_name || vendorData.nama_vendor}`);
        console.log(`   Authenticity Range: ${startCode} - ${endCode}`);
        console.log(`   Code: ${authenticityCode}`);
        console.log(`   Status: ${inRange ? '✅ VALID' : '❌ INVALID'}`);
        
        if (!inRange) {
            console.log(`   Reason: Code is out of range`);
        }
        
        return {
            valid: inRange,
            vendor: vendorData,
            range: { start: startCode, end: endCode },
            code: authenticityCode
        };
        
    } catch (error) {
        console.error('\n❌ Error:', error.message);
        return { valid: false, reason: error.message };
    }
}

// ============================================
// CONTOH 4: Generate Production Report
// ============================================
async function contoh4_GenerateProductionReport(moNumber) {
    console.log('\n' + '='.repeat(60));
    console.log('CONTOH 4: Generate Production Report');
    console.log('='.repeat(60));
    
    try {
        console.log(`\n📊 Generating report for MO: ${moNumber}`);
        
        // Get production data from Odoo
        const domain = [["origin", "=", moNumber]];
        const pickings = await odooService.searchStockPicking(domain, null, 10, 0);
        
        if (pickings.length === 0) {
            console.log(`❌ No production found for MO: ${moNumber}`);
            return null;
        }
        
        // Get moves
        const result = await odooService.getStockMoveFromPicking(pickings);
        
        // Generate report
        const report = {
            moNumber: moNumber,
            generatedAt: new Date().toISOString(),
            summary: {
                totalPickings: result.pickings.length,
                totalMoves: result.moves.length,
                completedPickings: result.pickings.filter(p => p.state === 'done').length
            },
            pickings: result.pickings.map(picking => ({
                name: picking.name,
                state: picking.state,
                scheduledDate: picking.scheduled_date,
                dateDone: picking.date_done,
                location: {
                    from: picking.location_id ? picking.location_id[1] : null,
                    to: picking.location_dest_id ? picking.location_dest_id[1] : null
                },
                products: picking.moves ? picking.moves.map(move => ({
                    name: move.product_id ? move.product_id[1] : 'N/A',
                    quantity: move.quantity_done || move.product_uom_qty || 0,
                    uom: move.product_uom ? move.product_uom[1] : ''
                })) : []
            }))
        };
        
        console.log('\n✅ Report generated:');
        console.log(JSON.stringify(report, null, 2));
        
        return report;
        
    } catch (error) {
        console.error('❌ Error generating report:', error.message);
        return null;
    }
}

// ============================================
// MAIN: Jalankan Semua Contoh
// ============================================
async function runAllExamples() {
    console.log('\n' + '='.repeat(60));
    console.log('  INTEGRATED API - CONTOH PENGGUNAAN');
    console.log('='.repeat(60));
    
    // Uncomment contoh yang ingin dijalankan
    
    // await contoh1_ValidateAndTrack('FBAS77558981', 'PROD/MO/19131');
    
    // await contoh2_BatchProcess(
    //     ['FBAS77558981', 'FBAS77558982'],
    //     ['PROD/MO/19131', 'PROD/MO/19132']
    // );
    
    // await contoh3_ValidateAuthenticityWithRange('FBAS77558981', 1000001);
    
    // await contoh4_GenerateProductionReport('PROD/MO/19131');
    
    console.log('\n' + '='.repeat(60));
    console.log('  SELESAI');
    console.log('='.repeat(60) + '\n');
}

// Export functions
module.exports = {
    contoh1_ValidateAndTrack,
    contoh2_BatchProcess,
    contoh3_ValidateAuthenticityWithRange,
    contoh4_GenerateProductionReport
};

// Jalankan jika file ini di-run langsung
if (require.main === module) {
    runAllExamples().catch(error => {
        console.error('Unexpected error:', error);
        process.exit(1);
    });
}


