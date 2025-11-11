/**
 * Script untuk fix dan calculate loss tracking untuk semua MO
 */

const postgresql = require('../postgresql');

async function fixLossTracking() {
    try {
        console.log('🔧 Fixing Loss Tracking...\n');
        
        // Connect
        console.log('1. Connecting to PostgreSQL...');
        await postgresql.connect();
        console.log('✅ Connected\n');

        // Get all production dates
        console.log('2. Getting all production dates...');
        const dates = await postgresql.query(`
            SELECT DISTINCT DATE(created_at) as date
            FROM production_start
            ORDER BY date DESC
        `);
        console.log(`   Found ${dates.rows.length} production dates\n`);

        // Generate input_prod_auth for all dates
        console.log('3. Generating input_prod_auth for all dates...');
        let totalGenerated = 0;
        for (const dateRow of dates.rows) {
            const date = dateRow.date instanceof Date 
                ? dateRow.date.toISOString().split('T')[0]
                : (typeof dateRow.date === 'string' ? dateRow.date.split('T')[0] : dateRow.date);
            
            try {
                const result = await postgresql.generateInputProdAuth(date);
                totalGenerated += result.generated || 0;
                console.log(`   ✅ ${date}: ${result.generated || 0} records`);
            } catch (error) {
                console.log(`   ❌ ${date}: ${error.message}`);
            }
        }
        console.log(`   Total generated: ${totalGenerated} records\n`);

        // Get all MOs
        console.log('4. Getting all MOs...');
        const moList = await postgresql.query(`
            SELECT DISTINCT 
                s.mo_number,
                DATE(s.created_at) as production_date
            FROM production_start s
            INNER JOIN production_end e ON s.mo_number = e.mo_number AND s.roll_number = e.roll_number
            ORDER BY s.created_at DESC
        `);
        console.log(`   Found ${moList.rows.length} MOs\n`);

        // Calculate loss tracking for all MOs
        console.log('5. Calculating loss tracking for all MOs...');
        let calculated = 0;
        let failed = 0;
        
        for (const mo of moList.rows) {
            const moNumber = mo.mo_number;
            let productionDate = mo.production_date;
            
            // Normalize date
            if (productionDate instanceof Date) {
                productionDate = productionDate.toISOString().split('T')[0];
            } else if (typeof productionDate === 'string') {
                productionDate = productionDate.split('T')[0];
            }
            
            try {
                const result = await postgresql.calculateLossTracking(moNumber, productionDate);
                calculated++;
                console.log(`   ✅ ${moNumber} (${productionDate}): Loss ${result.total_loss || 0} (${result.loss_percentage || 0}%)`);
            } catch (error) {
                failed++;
                console.log(`   ❌ ${moNumber} (${productionDate}): ${error.message}`);
            }
        }
        
        console.log(`\n📊 Summary:`);
        console.log(`   - Generated: ${totalGenerated} input_prod_auth records`);
        console.log(`   - Calculated: ${calculated} MOs`);
        console.log(`   - Failed: ${failed} MOs`);

        // Check final count
        const finalCount = await postgresql.query('SELECT COUNT(*) as count FROM loss_tracking_result');
        console.log(`   - Loss Tracking Results: ${finalCount.rows[0].count} records`);

    } catch (error) {
        console.error('❌ Error:', error.message);
        console.error('Stack:', error.stack);
    } finally {
        await postgresql.close();
        process.exit(0);
    }
}

fixLossTracking().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
});



