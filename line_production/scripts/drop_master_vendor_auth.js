/**
 * Script untuk menghapus tabel master_vendor_auth yang sudah tidak digunakan
 * Tabel ini dihapus karena redundant dengan master_vendor (bisa di-aggregate langsung)
 */

const postgresql = require('../postgresql');

async function dropMasterVendorAuth() {
    try {
        console.log('Connecting to PostgreSQL...');
        await postgresql.connect();
        console.log('✅ Connected\n');

        // Check if table exists
        const checkTable = await postgresql.query(`
            SELECT EXISTS (
                SELECT FROM information_schema.tables 
                WHERE table_name = 'master_vendor_auth'
            )
        `);

        if (!checkTable.rows[0].exists) {
            console.log('ℹ️  Table master_vendor_auth does not exist. Nothing to drop.\n');
            return;
        }

        console.log('🗑️  Dropping table master_vendor_auth...');
        
        // Drop table (CASCADE will drop dependent objects)
        await postgresql.query('DROP TABLE IF EXISTS master_vendor_auth CASCADE');
        
        console.log('✅ Table master_vendor_auth dropped successfully\n');
        console.log('💡 Note: Use master_vendor with aggregation instead:');
        console.log('   SELECT roll, COUNT(*) as authenticity, ... FROM master_vendor GROUP BY roll\n');

    } catch (error) {
        console.error('❌ Error:', error.message);
        throw error;
    } finally {
        await postgresql.close();
        process.exit(0);
    }
}

dropMasterVendorAuth().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
});



