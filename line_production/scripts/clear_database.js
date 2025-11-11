/**
 * Script untuk mengosongkan database - menghapus semua data dari semua tabel
 * Jalankan dengan: node scripts/clear_database.js
 * 
 * Catatan: Pastikan server tidak sedang berjalan saat menjalankan script ini
 */

const config = require('../config');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const postgresql = require('../postgresql');

const DB_PATH = path.join(__dirname, '..', 'data', 'production.db');
const DB_DIR = path.dirname(DB_PATH);

// Tabel-tabel yang akan dikosongkan untuk SQLite
const SQLITE_TABLES = [
    'production_start',
    'production_end',
    'production_changeover',
    'mqtt_logs'
];

// Tabel-tabel yang akan dikosongkan untuk PostgreSQL
const POSTGRESQL_TABLES = [
    'loss_tracking_result',
    'final_scan',
    'vendor_scan',
    'input_prod_auth',
    'master_vendor',
    'production_changeover',
    'production_end',
    'production_start'
];

async function clearSQLite() {
    return new Promise((resolve, reject) => {
        console.log('📦 Menggunakan database: SQLite\n');
        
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
                    reject(new Error('Database is locked'));
                    return;
                } else {
                    console.error('❌ Error opening database:', err);
                    reject(err);
                    return;
                }
            }
            
            console.log('✅ Database opened successfully\n');
            console.log('🗑️  Menghapus semua data dari tabel...\n');
            
            // Build DELETE statements
            const deleteSQL = SQLITE_TABLES.map(table => `DELETE FROM ${table};`).join('\n');
            
            db.exec(deleteSQL, (err) => {
                if (err) {
                    console.error('❌ Error deleting data:', err);
                    db.close();
                    reject(err);
                    return;
                }
                
                console.log('✅ Semua data berhasil dihapus dari tabel:');
                SQLITE_TABLES.forEach(table => {
                    console.log(`   - ${table}`);
                });
                console.log('\n🎉 Database berhasil dikosongkan!\n');
                
                db.close((err) => {
                    if (err) {
                        console.error('Error closing database:', err);
                        reject(err);
                    } else {
                        console.log('Database connection closed.');
                        resolve();
                    }
                });
            });
        });
    });
}

async function clearPostgreSQL() {
    try {
        console.log('📦 Menggunakan database: PostgreSQL\n');
        
        console.log('🔌 Menghubungkan ke PostgreSQL...');
        await postgresql.connect();
        console.log('✅ Terhubung ke PostgreSQL\n');
        
        console.log('🗑️  Menghapus semua data dari tabel...\n');
        
        // Delete data from all tables in reverse order (to respect foreign key constraints)
        for (const table of POSTGRESQL_TABLES) {
            try {
                const result = await postgresql.query(`DELETE FROM ${table}`);
                console.log(`   ✅ ${table}: ${result.rowCount} baris dihapus`);
            } catch (err) {
                // If table doesn't exist, just skip it
                if (err.message.includes('does not exist')) {
                    console.log(`   ⚠️  ${table}: Tabel tidak ditemukan (dilewati)`);
                } else {
                    console.error(`   ❌ ${table}: Error - ${err.message}`);
                    throw err;
                }
            }
        }
        
        console.log('\n✅ Semua data berhasil dihapus!');
        console.log('\n🎉 Database berhasil dikosongkan!\n');
        
        await postgresql.close();
        console.log('Database connection closed.');
    } catch (error) {
        console.error('\n❌ Error:', error.message);
        if (error.code === 'ECONNREFUSED') {
            console.error('💡 Pastikan PostgreSQL server sedang berjalan');
        }
        throw error;
    }
}

async function main() {
    console.log('═══════════════════════════════════════════════════════');
    console.log('  🗑️  CLEAR DATABASE - Mengosongkan Database');
    console.log('═══════════════════════════════════════════════════════\n');
    console.log('⚠️  PERINGATAN: Semua data akan dihapus permanen!');
    console.log('⚠️  Pastikan server tidak sedang berjalan!\n');
    
    const usePostgreSQL = config.database.primary === 'postgresql';
    
    try {
        if (usePostgreSQL) {
            await clearPostgreSQL();
        } else {
            await clearSQLite();
        }
        
        console.log('\n✅ Selesai!');
        process.exit(0);
    } catch (error) {
        console.error('\n❌ Gagal mengosongkan database:', error.message);
        process.exit(1);
    }
}

// Run the script
main();

