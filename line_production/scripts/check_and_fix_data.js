/**
 * Script untuk memeriksa dan memperbaiki data yang hilang
 */

const postgresql = require('../postgresql');

async function checkAndFix() {
    try {
        console.log('🔍 Checking database status...\n');
        await postgresql.connect();

        // Check all tables
        const checks = await Promise.all([
            postgresql.query('SELECT COUNT(*) as count FROM production_start'),
            postgresql.query('SELECT COUNT(*) as count FROM production_end'),
            postgresql.query('SELECT COUNT(*) as count FROM input_prod_auth'),
            postgresql.query('SELECT COUNT(*) as count FROM master_vendor'),
            postgresql.query('SELECT COUNT(*) as count FROM vendor_scan'),
            postgresql.query('SELECT COUNT(*) as count FROM final_scan')
        ]);

        const [start, end, input, master, vendor, final] = checks.map(r => parseInt(r.rows[0].count));

        console.log('📊 Current Data Status:');
        console.log(`  - Production Start: ${start}`);
        console.log(`  - Production End: ${end}`);
        console.log(`  - Input Prod Auth: ${input}`);
        console.log(`  - Master Vendor: ${master}`);
        console.log(`  - Vendor Scan: ${vendor}`);
        console.log(`  - Final Scan: ${final}\n`);

        // If no production data, suggest running dummy data script
        if (start === 0 && end === 0) {
            console.log('⚠️  No production data found!');
            console.log('💡 Please run: npm run dummy-data\n');
            process.exit(0);
        }

        // If production data exists but input_prod_auth is empty, generate it
        if (start > 0 && end > 0 && input === 0) {
            console.log('🔄 Generating input_prod_auth from production data...\n');
            
            // Get all unique dates
            const datesResult = await postgresql.query(`
                SELECT DISTINCT DATE(created_at) as date 
                FROM production_start 
                ORDER BY date
            `);
            
            const dates = datesResult.rows.map(r => r.date);
            console.log(`Found ${dates.length} production dates: ${dates.join(', ')}\n`);

            let totalGenerated = 0;
            for (const date of dates) {
                try {
                    const result = await postgresql.generateInputProdAuth(date);
                    totalGenerated += result.generated || 0;
                    console.log(`✅ Generated ${result.generated || 0} records for ${date}`);
                } catch (e) {
                    console.error(`❌ Error generating for ${date}:`, e.message);
                }
            }
            
            console.log(`\n✅ Total generated: ${totalGenerated} records\n`);
        }

        // Check final status
        const finalCheck = await postgresql.query('SELECT COUNT(*) as count FROM input_prod_auth');
        const finalCount = parseInt(finalCheck.rows[0].count);
        
        console.log('📊 Final Status:');
        console.log(`  - Input Prod Auth: ${finalCount} records\n`);

        if (finalCount > 0) {
            console.log('✅ Data is ready! You can now load it in the frontend.\n');
        } else {
            console.log('⚠️  Still no data. Please check:\n');
            console.log('  1. Run: npm run dummy-data');
            console.log('  2. Check PostgreSQL connection');
            console.log('  3. Check if production_start and production_end have data\n');
        }

    } catch (error) {
        console.error('❌ Error:', error.message);
        console.error(error.stack);
    } finally {
        await postgresql.close();
        process.exit(0);
    }
}

checkAndFix();



