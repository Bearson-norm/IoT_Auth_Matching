/**
 * Script untuk migrate/update struktur database
 * Menambahkan kolom baru ke tabel production_changeover
 * Jalankan dengan: node migrate_database.js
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

// Helper function untuk check if column exists
function columnExists(tableName, columnName) {
    return new Promise((resolve, reject) => {
        db.all(`PRAGMA table_info(${tableName})`, [], (err, rows) => {
            if (err) {
                reject(err);
                return;
            }
            const exists = rows.some(row => row.name === columnName);
            resolve(exists);
        });
    });
}

// Helper function untuk run SQL
function runSQL(sql) {
    return new Promise((resolve, reject) => {
        db.run(sql, (err) => {
            if (err) {
                reject(err);
            } else {
                resolve();
            }
        });
    });
}

async function migrateDatabase() {
    try {
        console.log('🔄 Starting database migration...\n');

        // Check if production_changeover table exists
        db.all("SELECT name FROM sqlite_master WHERE type='table' AND name='production_changeover'", [], async (err, rows) => {
            if (err) {
                console.error('Error checking table:', err);
                process.exit(1);
            }

            if (rows.length === 0) {
                console.log('⚠️  Table production_changeover does not exist. Creating new table...');
                // Create table with new structure
                await runSQL(`
                    CREATE TABLE IF NOT EXISTS production_changeover (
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
                `);
                console.log('✅ Table production_changeover created with new structure\n');
            } else {
                console.log('📋 Table production_changeover exists. Checking columns...\n');
                
                // Check and add missing columns
                const columnsToAdd = [
                    { name: 'previous_mo_number', sql: 'ALTER TABLE production_changeover ADD COLUMN previous_mo_number TEXT' },
                    { name: 'new_mo_number', sql: 'ALTER TABLE production_changeover ADD COLUMN new_mo_number TEXT' },
                    { name: 'previous_sku_name', sql: 'ALTER TABLE production_changeover ADD COLUMN previous_sku_name TEXT' },
                    { name: 'new_sku_name', sql: 'ALTER TABLE production_changeover ADD COLUMN new_sku_name TEXT' },
                    { name: 'production_leader', sql: 'ALTER TABLE production_changeover ADD COLUMN production_leader TEXT' }
                ];

                for (const col of columnsToAdd) {
                    const exists = await columnExists('production_changeover', col.name);
                    if (!exists) {
                        console.log(`  ➕ Adding column: ${col.name}...`);
                        try {
                            await runSQL(col.sql);
                            console.log(`  ✅ Column ${col.name} added successfully`);
                        } catch (error) {
                            // If column already exists or other error
                            if (error.message.includes('duplicate column')) {
                                console.log(`  ⚠️  Column ${col.name} already exists (skipping)`);
                            } else {
                                throw error;
                            }
                        }
                    } else {
                        console.log(`  ✓ Column ${col.name} already exists`);
                    }
                }

                // Migrate existing data if old columns exist
                const hasOldColumns = await columnExists('production_changeover', 'mo_number');
                if (hasOldColumns) {
                    console.log('\n📦 Migrating existing data...');
                    
                    // Check if we have old data to migrate
                    db.all("SELECT COUNT(*) as count FROM production_changeover WHERE previous_mo_number IS NULL", [], async (err, rows) => {
                        if (err) {
                            console.error('Error checking data:', err);
                        } else {
                            const count = rows[0]?.count || 0;
                            if (count > 0) {
                                console.log(`  Found ${count} records to migrate`);
                                
                                // Update existing records: copy mo_number to new_mo_number if new_mo_number is null
                                await runSQL(`
                                    UPDATE production_changeover 
                                    SET new_mo_number = COALESCE(new_mo_number, mo_number),
                                        new_sku_name = COALESCE(new_sku_name, sku_name)
                                    WHERE new_mo_number IS NULL OR new_sku_name IS NULL
                                `);
                                console.log('  ✅ Data migrated successfully');
                            } else {
                                console.log('  ✓ No data to migrate');
                            }
                        }
                        
                        // Drop old columns if they exist (optional - comment out if you want to keep them)
                        // Uncomment these lines if you want to remove old columns:
                        /*
                        console.log('\n🗑️  Removing old columns...');
                        // SQLite doesn't support DROP COLUMN directly, so we need to recreate table
                        // This is optional and can be done manually if needed
                        */
                        
                        console.log('\n✅ Migration completed successfully!');
                        db.close();
                    });
                } else {
                    console.log('\n✅ Migration completed successfully!');
                    db.close();
                }
            }
        });
    } catch (error) {
        console.error('❌ Error during migration:', error);
        db.close();
        process.exit(1);
    }
}

// Run migration
migrateDatabase();



