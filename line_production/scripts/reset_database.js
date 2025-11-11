/**
 * Script untuk reset database - menghapus semua data dan membuat ulang dengan struktur baru
 * Jalankan dengan: node reset_database.js
 * 
 * Catatan: Pastikan server tidak sedang berjalan saat menjalankan script ini
 */

const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, '..', 'data', 'production.db');
const DB_DIR = path.dirname(DB_PATH);

console.log('🔄 Resetting database...\n');
console.log('⚠️  Pastikan server tidak sedang berjalan!\n');

// Ensure data directory exists
if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
    console.log('📁 Created data directory\n');
}

// Try to open database first to check if it's locked
const db = new sqlite3.Database(DB_PATH, sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE, (err) => {
    if (err) {
        if (err.code === 'SQLITE_BUSY' || err.message.includes('locked')) {
            console.error('❌ Database sedang digunakan!');
            console.error('💡 Silakan tutup server terlebih dahulu (Ctrl+C di terminal server)');
            console.error('💡 Atau tutup aplikasi lain yang menggunakan database ini\n');
            process.exit(1);
        } else {
            console.error('❌ Error opening database:', err);
            process.exit(1);
        }
    }
    
    console.log('✅ Database opened successfully\n');
    
    // Delete all data from tables
    console.log('🗑️  Deleting all data from tables...\n');
    
    const deleteSQL = `
        DELETE FROM production_start;
        DELETE FROM production_end;
        DELETE FROM production_changeover;
        DELETE FROM mqtt_logs;
    `;
    
    db.exec(deleteSQL, (err) => {
        if (err) {
            console.error('❌ Error deleting data:', err);
            db.close();
            process.exit(1);
        }
        
        console.log('✅ All data deleted\n');
        
        // Drop and recreate tables with new structure
        console.log('🔨 Recreating tables with new structure...\n');
        
        const recreateSQL = `
            DROP TABLE IF EXISTS production_start;
            DROP TABLE IF EXISTS production_end;
            DROP TABLE IF EXISTS production_changeover;
            DROP TABLE IF EXISTS mqtt_logs;

            CREATE TABLE production_start (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                production_leader TEXT NOT NULL,
                mo_number TEXT NOT NULL,
                sku_name TEXT NOT NULL,
                authenticity_first TEXT NOT NULL,
                roll_number INTEGER NOT NULL DEFAULT 1,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE production_end (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                production_leader TEXT NOT NULL,
                mo_number TEXT NOT NULL,
                sku_name TEXT NOT NULL,
                authenticity_last TEXT NOT NULL,
                roll_number INTEGER NOT NULL,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE production_changeover (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                previous_mo_number TEXT NOT NULL,
                new_mo_number TEXT NOT NULL,
                previous_sku_name TEXT,
                new_sku_name TEXT NOT NULL,
                authenticity_initial TEXT NOT NULL,
                roll_number INTEGER NOT NULL,
                production_leader TEXT,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE mqtt_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                process_type TEXT NOT NULL,
                topic TEXT NOT NULL,
                message TEXT NOT NULL,
                status TEXT NOT NULL,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
            );
        `;
        
        db.exec(recreateSQL, (err) => {
            if (err) {
                console.error('❌ Error recreating tables:', err);
                db.close();
                process.exit(1);
            }
            
            console.log('✅ Tables recreated successfully:');
            console.log('   - production_start');
            console.log('   - production_end');
            console.log('   - production_changeover (with new structure)');
            console.log('   - mqtt_logs');
            console.log('\n🎉 Database reset completed!');
            console.log('💡 You can now run: npm run sample-data\n');
            
            db.close((err) => {
                if (err) {
                    console.error('Error closing database:', err);
                } else {
                    console.log('Database connection closed.');
                }
            });
        });
    });
});

