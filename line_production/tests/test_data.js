/**
 * Script untuk test dan verifikasi data di database
 * Jalankan dengan: node test_data.js
 */

const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = path.join(__dirname, 'data', 'production.db');

const db = new sqlite3.Database(DB_PATH, (err) => {
    if (err) {
        console.error('❌ Error opening database:', err);
        process.exit(1);
    }
    console.log('✅ Connected to database\n');
});

// Check all tables
console.log('📊 Checking database tables...\n');

db.all("SELECT name FROM sqlite_master WHERE type='table'", [], (err, tables) => {
    if (err) {
        console.error('Error:', err);
        db.close();
        return;
    }
    
    console.log('Tables found:', tables.map(t => t.name).join(', '), '\n');
    
    // Check production_start
    db.all("SELECT COUNT(*) as count FROM production_start", [], (err, rows) => {
        if (err) {
            console.error('Error:', err);
        } else {
            console.log(`📊 production_start: ${rows[0].count} records`);
        }
        
        // Check production_end
        db.all("SELECT COUNT(*) as count FROM production_end", [], (err, rows) => {
            if (err) {
                console.error('Error:', err);
            } else {
                console.log(`📊 production_end: ${rows[0].count} records`);
            }
            
            // Check production_changeover
            db.all("SELECT COUNT(*) as count FROM production_changeover", [], (err, rows) => {
                if (err) {
                    console.error('Error:', err);
                } else {
                    console.log(`📊 production_changeover: ${rows[0].count} records`);
                }
                
                // Show sample data
                console.log('\n📋 Sample data from production_start:');
                db.all("SELECT * FROM production_start LIMIT 3", [], (err, rows) => {
                    if (err) {
                        console.error('Error:', err);
                    } else {
                        rows.forEach(row => {
                            console.log(`  - ID: ${row.id}, MO: ${row.mo_number}, SKU: ${row.sku_name}, Date: ${row.timestamp}`);
                        });
                    }
                    
                    console.log('\n📋 Sample data from production_end:');
                    db.all("SELECT * FROM production_end LIMIT 3", [], (err, rows) => {
                        if (err) {
                            console.error('Error:', err);
                        } else {
                            rows.forEach(row => {
                                console.log(`  - ID: ${row.id}, MO: ${row.mo_number}, SKU: ${row.sku_name}, Date: ${row.timestamp}`);
                            });
                        }
                        
                        console.log('\n📋 Sample data from production_changeover:');
                        db.all("SELECT * FROM production_changeover LIMIT 3", [], (err, rows) => {
                            if (err) {
                                console.error('Error:', err);
                            } else {
                                if (rows.length === 0) {
                                    console.log('  (no records)');
                                } else {
                                    rows.forEach(row => {
                                        console.log(`  - ID: ${row.id}, Previous MO: ${row.previous_mo_number}, New MO: ${row.new_mo_number}, Date: ${row.timestamp}`);
                                    });
                                }
                            }
                            
                            // Test the query
                            console.log('\n🔍 Testing getHistoryByDate query...');
                            db.all(`
                                SELECT 
                                    strftime('%Y-%m-%d', timestamp) as date,
                                    COUNT(*) as count
                                FROM production_start
                                GROUP BY strftime('%Y-%m-%d', timestamp)
                                ORDER BY date DESC
                                LIMIT 5
                            `, [], (err, rows) => {
                                if (err) {
                                    console.error('❌ Query error:', err);
                                } else {
                                    console.log('✅ Query successful:');
                                    rows.forEach(row => {
                                        console.log(`  - ${row.date}: ${row.count} records`);
                                    });
                                }
                                
                                db.close();
                                console.log('\n✅ Test completed');
                            });
                        });
                    });
                });
            });
        });
    });
});



