/**
 * Script untuk insert sample data ke database
 * Jalankan dengan: node insert_sample_data.js
 */

const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, '..', 'data', 'production.db');
const DB_DIR = path.dirname(DB_PATH);

// Ensure data directory exists
if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
}

const db = new sqlite3.Database(DB_PATH, (err) => {
    if (err) {
        console.error('Error opening database:', err);
        process.exit(1);
    }
    console.log('Connected to SQLite database');
});

// Helper function untuk insert data
function insertData(sql, params) {
    return new Promise((resolve, reject) => {
        db.run(sql, params, function(err) {
            if (err) {
                reject(err);
            } else {
                resolve(this.lastID);
            }
        });
    });
}

async function insertSampleData() {
    try {
        console.log('Inserting sample data...\n');

        // Get current date and time
        const now = new Date();
        const today = now.toISOString().split('T')[0];
        const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

        // Sample data untuk hari ini
        console.log('📅 Inserting data for TODAY...');
        
        // Start Production - Hari ini
        await insertData(
            `INSERT INTO production_start 
            (production_leader, mo_number, sku_name, authenticity_first, roll_number, timestamp) 
            VALUES (?, ?, ?, ?, ?, ?)`,
            ['John Doe', 'MO001', 'SKU-A', '1000', 1, `${today} 08:00:00`]
        );
        console.log('  ✓ Start Production: MO001');

        await insertData(
            `INSERT INTO production_start 
            (production_leader, mo_number, sku_name, authenticity_first, roll_number, timestamp) 
            VALUES (?, ?, ?, ?, ?, ?)`,
            ['Jane Smith', 'MO002', 'SKU-B', '2000', 1, `${today} 09:30:00`]
        );
        console.log('  ✓ Start Production: MO002');

        // Changeover - Hari ini
        await insertData(
            `INSERT INTO production_changeover 
            (previous_mo_number, new_mo_number, previous_sku_name, new_sku_name, authenticity_initial, roll_number, production_leader, timestamp) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            ['MO001', 'MO003', 'SKU-A', 'SKU-C', '1500', 1, 'John Doe', `${today} 12:00:00`]
        );
        console.log('  ✓ Changeover: MO001 → MO003');

        // End Production - Hari ini
        await insertData(
            `INSERT INTO production_end 
            (production_leader, mo_number, sku_name, authenticity_last, roll_number, timestamp) 
            VALUES (?, ?, ?, ?, ?, ?)`,
            ['John Doe', 'MO001', 'SKU-A', '1499', 1, `${today} 11:45:00`]
        );
        console.log('  ✓ End Production: MO001');

        await insertData(
            `INSERT INTO production_end 
            (production_leader, mo_number, sku_name, authenticity_last, roll_number, timestamp) 
            VALUES (?, ?, ?, ?, ?, ?)`,
            ['Jane Smith', 'MO002', 'SKU-B', '2500', 1, `${today} 17:00:00`]
        );
        console.log('  ✓ End Production: MO002');

        // Sample data untuk kemarin
        console.log('\n📅 Inserting data for YESTERDAY...');
        
        await insertData(
            `INSERT INTO production_start 
            (production_leader, mo_number, sku_name, authenticity_first, roll_number, timestamp) 
            VALUES (?, ?, ?, ?, ?, ?)`,
            ['Bob Wilson', 'MO004', 'SKU-D', '3000', 1, `${yesterday} 08:00:00`]
        );
        console.log('  ✓ Start Production: MO004');

        await insertData(
            `INSERT INTO production_start 
            (production_leader, mo_number, sku_name, authenticity_first, roll_number, timestamp) 
            VALUES (?, ?, ?, ?, ?, ?)`,
            ['Alice Brown', 'MO005', 'SKU-E', '4000', 1, `${yesterday} 10:00:00`]
        );
        console.log('  ✓ Start Production: MO005');

        await insertData(
            `INSERT INTO production_changeover 
            (previous_mo_number, new_mo_number, previous_sku_name, new_sku_name, authenticity_initial, roll_number, production_leader, timestamp) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            ['MO004', 'MO006', 'SKU-D', 'SKU-F', '3500', 1, 'Bob Wilson', `${yesterday} 13:00:00`]
        );
        console.log('  ✓ Changeover: MO004 → MO006');

        await insertData(
            `INSERT INTO production_end 
            (production_leader, mo_number, sku_name, authenticity_last, roll_number, timestamp) 
            VALUES (?, ?, ?, ?, ?, ?)`,
            ['Bob Wilson', 'MO004', 'SKU-D', '3499', 1, `${yesterday} 12:45:00`]
        );
        console.log('  ✓ End Production: MO004');

        await insertData(
            `INSERT INTO production_end 
            (production_leader, mo_number, sku_name, authenticity_last, roll_number, timestamp) 
            VALUES (?, ?, ?, ?, ?, ?)`,
            ['Alice Brown', 'MO005', 'SKU-E', '4500', 1, `${yesterday} 16:30:00`]
        );
        console.log('  ✓ End Production: MO005');

        // Sample data untuk 2 hari yang lalu
        console.log('\n📅 Inserting data for 2 DAYS AGO...');
        
        await insertData(
            `INSERT INTO production_start 
            (production_leader, mo_number, sku_name, authenticity_first, roll_number, timestamp) 
            VALUES (?, ?, ?, ?, ?, ?)`,
            ['Charlie Davis', 'MO007', 'SKU-G', '5000', 1, `${twoDaysAgo} 08:00:00`]
        );
        console.log('  ✓ Start Production: MO007');

        await insertData(
            `INSERT INTO production_end 
            (production_leader, mo_number, sku_name, authenticity_last, roll_number, timestamp) 
            VALUES (?, ?, ?, ?, ?, ?)`,
            ['Charlie Davis', 'MO007', 'SKU-G', '5500', 1, `${twoDaysAgo} 17:00:00`]
        );
        console.log('  ✓ End Production: MO007');

        console.log('\n✅ Sample data inserted successfully!');
        console.log('\n📊 Summary:');
        console.log(`   - Today (${today}): 2 starts, 1 changeover, 2 ends`);
        console.log(`   - Yesterday (${yesterday}): 2 starts, 1 changeover, 2 ends`);
        console.log(`   - 2 Days Ago (${twoDaysAgo}): 1 start, 0 changeover, 1 end`);
        console.log('\n🌐 You can now test the history by date feature!');

    } catch (error) {
        console.error('❌ Error inserting sample data:', error);
        process.exit(1);
    } finally {
        db.close((err) => {
            if (err) {
                console.error('Error closing database:', err);
            } else {
                console.log('\nDatabase connection closed.');
            }
        });
    }
}

// Run the script
insertSampleData();



