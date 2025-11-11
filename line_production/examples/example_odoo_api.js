/**
 * Contoh Penggunaan Odoo API
 * File ini berisi contoh-contoh praktis penggunaan Odoo API
 */

const OdooService = require('../services/odooService');

// Inisialisasi service
const odooService = new OdooService();

// ============================================
// CONTOH 1: Test Koneksi
// ============================================
async function contoh1_TestKoneksi() {
    console.log('\n' + '='.repeat(60));
    console.log('CONTOH 1: Test Koneksi');
    console.log('='.repeat(60));
    
    try {
        const result = await odooService.testConnection();
        if (result.success) {
            console.log('✅ Odoo API connected!');
            console.log('   Base URL:', result.baseURL);
            console.log('   Has Session:', result.hasSession ? 'Yes' : 'No');
        } else {
            console.error('❌ Connection failed:', result.message);
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

// ============================================
// CONTOH 2: Search Stock Picking (Basic)
// ============================================
async function contoh2_SearchStockPicking() {
    console.log('\n' + '='.repeat(60));
    console.log('CONTOH 2: Search Stock Picking (Basic)');
    console.log('='.repeat(60));
    
    try {
        // Search tanpa filter, limit 10
        const pickings = await odooService.searchStockPicking([], null, 10, 0);
        
        console.log(`\n✅ Found ${pickings.length} picking(s)\n`);
        
        pickings.forEach((picking, index) => {
            console.log(`Picking ${index + 1}:`);
            console.log('   ID:', picking.id);
            console.log('   Name:', picking.name);
            console.log('   Origin:', picking.origin);
            console.log('   State:', picking.state);
            console.log('   Scheduled Date:', picking.scheduled_date);
            console.log('   Date Done:', picking.date_done || 'Not done');
            console.log('');
        });
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

// ============================================
// CONTOH 3: Get Stock Picking by Type
// ============================================
async function contoh3_GetStockPickingByType() {
    console.log('\n' + '='.repeat(60));
    console.log('CONTOH 3: Get Stock Picking by Type');
    console.log('='.repeat(60));
    
    try {
        // picking_type_id = 347 adalah "PRODUCTION: Store Finished Product"
        const pickingTypeId = 347;
        console.log(`\nSearching for picking_type_id: ${pickingTypeId}`);
        
        const pickings = await odooService.getStockPickingByType(pickingTypeId, null, 10, 0);
        
        console.log(`\n✅ Found ${pickings.length} production picking(s)\n`);
        
        pickings.forEach((picking, index) => {
            console.log(`Picking ${index + 1}: ${picking.name}`);
            console.log('   Origin:', picking.origin);
            console.log('   State:', picking.state);
            console.log('   From:', picking.location_id ? picking.location_id[1] : 'N/A');
            console.log('   To:', picking.location_dest_id ? picking.location_dest_id[1] : 'N/A');
            console.log('   Scheduled:', picking.scheduled_date);
            console.log('   Done:', picking.date_done || 'Not done');
            console.log('   Moves:', picking.move_ids_without_package?.length || 0);
            console.log('');
        });
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

// ============================================
// CONTOH 4: Search Stock Move by IDs
// ============================================
async function contoh4_SearchStockMove() {
    console.log('\n' + '='.repeat(60));
    console.log('CONTOH 4: Search Stock Move by IDs');
    console.log('='.repeat(60));
    
    try {
        // Contoh move IDs (bisa diganti dengan IDs yang valid)
        const moveIds = [10123, 10124];
        console.log(`\nSearching for move IDs: ${moveIds.join(', ')}`);
        
        const moves = await odooService.searchStockMove(moveIds);
        
        console.log(`\n✅ Found ${moves.length} move(s)\n`);
        
        moves.forEach((move, index) => {
            const productName = move.product_id ? move.product_id[1] : 'N/A';
            const uom = move.product_uom ? move.product_uom[1] : '';
            
            console.log(`Move ${index + 1}:`);
            console.log('   ID:', move.id);
            console.log('   Product:', productName);
            console.log('   Quantity:', move.quantity_done || move.product_uom_qty || 0, uom);
            console.log('   State:', move.state);
            console.log('');
        });
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

// ============================================
// CONTOH 5: Get Stock Picking with Moves
// ============================================
async function contoh5_GetPickingsWithMoves() {
    console.log('\n' + '='.repeat(60));
    console.log('CONTOH 5: Get Stock Picking with Moves');
    console.log('='.repeat(60));
    
    try {
        // Get pickings dengan picking_type_id = 347 dan moves-nya
        const domain = [["picking_type_id", "=", 347]];
        console.log('\nSearching for production pickings with moves...');
        
        const result = await odooService.getStockPickingWithMoves(domain, 5, 0);
        
        console.log(`\n✅ Found ${result.pickings.length} picking(s)`);
        console.log(`✅ Found ${result.moves.length} unique move(s)\n`);
        
        result.pickings.forEach((picking, index) => {
            console.log(`${'='.repeat(60)}`);
            console.log(`Picking ${index + 1}: ${picking.name}`);
            console.log(`Origin: ${picking.origin}`);
            console.log(`State: ${picking.state}`);
            console.log(`Date Done: ${picking.date_done || 'Not done'}`);
            console.log(`Moves: ${picking.moves ? picking.moves.length : 0}`);
            
            if (picking.moves && picking.moves.length > 0) {
                console.log('\n   Products:');
                picking.moves.forEach(move => {
                    const productName = move.product_id ? move.product_id[1] : 'N/A';
                    const qty = move.quantity_done || move.product_uom_qty || 0;
                    const uom = move.product_uom ? move.product_uom[1] : '';
                    console.log(`     - ${productName}: ${qty} ${uom}`);
                });
            }
            console.log('');
        });
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

// ============================================
// CONTOH 6: Filter Stock Picking dengan Domain
// ============================================
async function contoh6_FilterPickings() {
    console.log('\n' + '='.repeat(60));
    console.log('CONTOH 6: Filter Stock Picking dengan Domain');
    console.log('='.repeat(60));
    
    try {
        // Filter 1: picking_type_id = 347 AND state = "done"
        console.log('\nFilter 1: Production pickings yang sudah done');
        const domain1 = [
            ["picking_type_id", "=", 347],
            ["state", "=", "done"]
        ];
        
        const pickings1 = await odooService.searchStockPicking(domain1, null, 10, 0);
        console.log(`✅ Found ${pickings1.length} completed production picking(s)`);
        
        // Filter 2: Date range
        console.log('\nFilter 2: Pickings dalam date range');
        const domain2 = [
            ["picking_type_id", "=", 347],
            ["date_done", ">=", "2025-01-01"],
            ["date_done", "<=", "2025-12-31"]
        ];
        
        const pickings2 = await odooService.searchStockPicking(domain2, null, 10, 0);
        console.log(`✅ Found ${pickings2.length} picking(s) in date range`);
        
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

// ============================================
// CONTOH 7: Track Production by MO Number
// ============================================
async function contoh7_TrackProductionByMO(moNumber) {
    console.log('\n' + '='.repeat(60));
    console.log('CONTOH 7: Track Production by MO Number');
    console.log('='.repeat(60));
    
    try {
        console.log(`\n🔍 Tracking production for MO: ${moNumber}`);
        
        // Search picking by origin (MO number)
        const domain = [["origin", "=", moNumber]];
        const pickings = await odooService.searchStockPicking(domain, null, 10, 0);
        
        if (pickings.length === 0) {
            console.log(`\n❌ No pickings found for MO: ${moNumber}`);
            return null;
        }
        
        console.log(`\n✅ Found ${pickings.length} picking(s)\n`);
        
        // Get moves for each picking
        const result = await odooService.getStockMoveFromPicking(pickings);
        
        // Display summary
        result.pickings.forEach((picking, index) => {
            console.log(`${'='.repeat(60)}`);
            console.log(`Picking ${index + 1}: ${picking.name}`);
            console.log(`   State: ${picking.state}`);
            console.log(`   Scheduled: ${picking.scheduled_date}`);
            console.log(`   Done: ${picking.date_done || 'Not done'}`);
            
            if (picking.location_id && picking.location_dest_id) {
                console.log(`   Location: ${picking.location_id[1]} → ${picking.location_dest_id[1]}`);
            }
            
            console.log(`   Moves: ${picking.moves ? picking.moves.length : 0}`);
            
            if (picking.moves && picking.moves.length > 0) {
                console.log('\n   Products:');
                picking.moves.forEach(move => {
                    const productName = move.product_id ? move.product_id[1] : 'N/A';
                    const qty = move.quantity_done || move.product_uom_qty || 0;
                    const uom = move.product_uom ? move.product_uom[1] : '';
                    console.log(`     - ${productName}: ${qty} ${uom}`);
                });
            }
            console.log('');
        });
        
        return result;
    } catch (error) {
        console.error('❌ Error tracking production:', error.message);
        return null;
    }
}

// ============================================
// CONTOH 8: Get Moves from Picking Records
// ============================================
async function contoh8_GetMovesFromPickings() {
    console.log('\n' + '='.repeat(60));
    console.log('CONTOH 8: Get Moves from Picking Records');
    console.log('='.repeat(60));
    
    try {
        // Get some pickings first
        console.log('\nGetting pickings...');
        const pickings = await odooService.searchStockPicking([], null, 3, 0);
        
        if (pickings.length === 0) {
            console.log('❌ No pickings found');
            return;
        }
        
        console.log(`✅ Found ${pickings.length} picking(s)`);
        console.log('\nGetting moves for these pickings...');
        
        // Get moves
        const result = await odooService.getStockMoveFromPicking(pickings);
        
        console.log(`\n✅ Processed ${result.pickings.length} picking(s)`);
        console.log(`✅ Found ${result.moves.length} unique move(s)\n`);
        
        result.pickings.forEach((picking, index) => {
            console.log(`Picking ${index + 1}: ${picking.name}`);
            console.log(`   Moves: ${picking.moves ? picking.moves.length : 0}`);
            
            if (picking.moves && picking.moves.length > 0) {
                picking.moves.forEach(move => {
                    const productName = move.product_id ? move.product_id[1] : 'N/A';
                    console.log(`     - ${productName}`);
                });
            }
            console.log('');
        });
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

// ============================================
// MAIN: Jalankan Semua Contoh
// ============================================
async function runAllExamples() {
    console.log('\n' + '='.repeat(60));
    console.log('  ODOO API - CONTOH PENGGUNAAN');
    console.log('='.repeat(60));
    
    // Uncomment contoh yang ingin dijalankan
    
    await contoh1_TestKoneksi();
    // await contoh2_SearchStockPicking();
    // await contoh3_GetStockPickingByType();
    // await contoh4_SearchStockMove();
    // await contoh5_GetPickingsWithMoves();
    // await contoh6_FilterPickings();
    // await contoh7_TrackProductionByMO('PROD/MO/19131');
    // await contoh8_GetMovesFromPickings();
    
    console.log('\n' + '='.repeat(60));
    console.log('  SELESAI');
    console.log('='.repeat(60) + '\n');
}

// Export functions untuk digunakan di file lain
module.exports = {
    contoh1_TestKoneksi,
    contoh2_SearchStockPicking,
    contoh3_GetStockPickingByType,
    contoh4_SearchStockMove,
    contoh5_GetPickingsWithMoves,
    contoh6_FilterPickings,
    contoh7_TrackProductionByMO,
    contoh8_GetMovesFromPickings
};

// Jalankan jika file ini di-run langsung
if (require.main === module) {
    runAllExamples().catch(error => {
        console.error('Unexpected error:', error);
        process.exit(1);
    });
}

