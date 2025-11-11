const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, 'data', 'production.db');
const DB_DIR = path.dirname(DB_PATH);

// Ensure data directory exists
if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
}

class Database {
    constructor() {
        this.db = null;
    }

    connect() {
        return new Promise((resolve, reject) => {
            this.db = new sqlite3.Database(DB_PATH, (err) => {
                if (err) {
                    console.error('Error opening database:', err);
                    reject(err);
                } else {
                    console.log('Connected to SQLite database');
                    this.initializeTables().then(resolve).catch(reject);
                }
            });
        });
    }

    initializeTables() {
        return new Promise((resolve, reject) => {
            const createTablesSQL = `
                CREATE TABLE IF NOT EXISTS production_start (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    production_leader TEXT NOT NULL,
                    mo_number TEXT NOT NULL,
                    sku_name TEXT NOT NULL,
                    authenticity_first TEXT NOT NULL,
                    roll_number INTEGER NOT NULL DEFAULT 1,
                    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
                );

                CREATE TABLE IF NOT EXISTS production_end (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    production_leader TEXT NOT NULL,
                    mo_number TEXT NOT NULL,
                    sku_name TEXT NOT NULL,
                    authenticity_last TEXT NOT NULL,
                    roll_number INTEGER NOT NULL,
                    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
                );

                CREATE TABLE IF NOT EXISTS production_changeover (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    previous_mo_number TEXT,
                    new_mo_number TEXT,
                    previous_sku_name TEXT,
                    new_sku_name TEXT,
                    authenticity_initial TEXT NOT NULL,
                    roll_number INTEGER NOT NULL,
                    production_leader TEXT,
                    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
                );

                CREATE TABLE IF NOT EXISTS mqtt_logs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    process_type TEXT NOT NULL,
                    topic TEXT NOT NULL,
                    message TEXT NOT NULL,
                    status TEXT NOT NULL,
                    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
                );
            `;

            this.db.exec(createTablesSQL, (err) => {
                if (err) {
                    console.error('Error creating tables:', err);
                    reject(err);
                } else {
                    console.log('Database tables initialized');
                    // Run migration to add missing columns if table already exists
                    this.migrateChangeoverTable().then(() => {
                        resolve();
                    }).catch((migrateErr) => {
                        console.warn('Migration warning:', migrateErr.message);
                        // Continue even if migration fails
                        resolve();
                    });
                }
            });
        });
    }

    // Migrate production_changeover table to add new columns
    migrateChangeoverTable() {
        return new Promise((resolve, reject) => {
            // Check if table exists
            this.db.all("SELECT name FROM sqlite_master WHERE type='table' AND name='production_changeover'", [], (err, rows) => {
                if (err) {
                    reject(err);
                    return;
                }

                if (rows.length === 0) {
                    // Table doesn't exist, will be created by CREATE TABLE
                    resolve();
                    return;
                }

                // Check which columns exist
                this.db.all("PRAGMA table_info(production_changeover)", [], (err, columns) => {
                    if (err) {
                        reject(err);
                        return;
                    }

                    const existingColumns = columns.map(col => col.name);
                    const columnsToAdd = [];

                    if (!existingColumns.includes('previous_mo_number')) {
                        columnsToAdd.push('ALTER TABLE production_changeover ADD COLUMN previous_mo_number TEXT');
                    }
                    if (!existingColumns.includes('new_mo_number')) {
                        columnsToAdd.push('ALTER TABLE production_changeover ADD COLUMN new_mo_number TEXT');
                    }
                    if (!existingColumns.includes('previous_sku_name')) {
                        columnsToAdd.push('ALTER TABLE production_changeover ADD COLUMN previous_sku_name TEXT');
                    }
                    if (!existingColumns.includes('new_sku_name')) {
                        columnsToAdd.push('ALTER TABLE production_changeover ADD COLUMN new_sku_name TEXT');
                    }
                    if (!existingColumns.includes('production_leader')) {
                        columnsToAdd.push('ALTER TABLE production_changeover ADD COLUMN production_leader TEXT');
                    }

                    // Migrate old data if old columns exist
                    if (existingColumns.includes('mo_number') && columnsToAdd.length > 0) {
                        // First add new columns
                        let addColumnPromises = columnsToAdd.map(sql => {
                            return new Promise((resolve, reject) => {
                                this.db.run(sql, (err) => {
                                    if (err && !err.message.includes('duplicate column')) {
                                        reject(err);
                                    } else {
                                        resolve();
                                    }
                                });
                            });
                        });

                        Promise.all(addColumnPromises).then(() => {
                            // Migrate data from old columns to new columns
                            this.db.run(`
                                UPDATE production_changeover 
                                SET new_mo_number = COALESCE(new_mo_number, mo_number),
                                    new_sku_name = COALESCE(new_sku_name, sku_name)
                                WHERE (new_mo_number IS NULL OR new_mo_number = '') 
                                   OR (new_sku_name IS NULL OR new_sku_name = '')
                            `, (err) => {
                                if (err) {
                                    console.warn('Warning: Could not migrate old data:', err.message);
                                }
                                resolve();
                            });
                        }).catch(reject);
                    } else if (columnsToAdd.length > 0) {
                        // Just add missing columns
                        let addColumnPromises = columnsToAdd.map(sql => {
                            return new Promise((resolve, reject) => {
                                this.db.run(sql, (err) => {
                                    if (err && !err.message.includes('duplicate column')) {
                                        reject(err);
                                    } else {
                                        resolve();
                                    }
                                });
                            });
                        });
                        Promise.all(addColumnPromises).then(resolve).catch(reject);
                    } else {
                        resolve();
                    }
                });
            });
        });
    }

    // Helper function to get local time string (WIB - UTC+7)
    getLocalTimeString() {
        const now = new Date();
        // Get current UTC time
        const utcTime = now.getTime() + (now.getTimezoneOffset() * 60 * 1000);
        // Add 7 hours for WIB (UTC+7)
        const wibTime = new Date(utcTime + (7 * 60 * 60 * 1000));
        // Format as YYYY-MM-DD HH:MM:SS
        const year = wibTime.getUTCFullYear();
        const month = String(wibTime.getUTCMonth() + 1).padStart(2, '0');
        const day = String(wibTime.getUTCDate()).padStart(2, '0');
        const hours = String(wibTime.getUTCHours()).padStart(2, '0');
        const minutes = String(wibTime.getUTCMinutes()).padStart(2, '0');
        const seconds = String(wibTime.getUTCSeconds()).padStart(2, '0');
        return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
    }

    insertStartProduction(data) {
        return new Promise((resolve, reject) => {
            const localTime = this.getLocalTimeString();
            const sql = `INSERT INTO production_start 
                (production_leader, mo_number, sku_name, authenticity_first, roll_number, timestamp) 
                VALUES (?, ?, ?, ?, ?, ?)`;
            
            this.db.run(sql, [
                data.production_leader,
                data.mo_number,
                data.sku_name,
                data.authenticity_first,
                data.roll_number || 1,
                localTime
            ], function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve({ id: this.lastID, ...data, timestamp: localTime });
                }
            });
        });
    }

    insertEndProduction(data) {
        return new Promise((resolve, reject) => {
            const localTime = this.getLocalTimeString();
            const sql = `INSERT INTO production_end 
                (production_leader, mo_number, sku_name, authenticity_last, roll_number, timestamp) 
                VALUES (?, ?, ?, ?, ?, ?)`;
            
            this.db.run(sql, [
                data.production_leader,
                data.mo_number,
                data.sku_name,
                data.authenticity_last,
                data.roll_number,
                localTime
            ], function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve({ id: this.lastID, ...data, timestamp: localTime });
                }
            });
        });
    }

    insertChangeover(data) {
        return new Promise((resolve, reject) => {
            const localTime = this.getLocalTimeString();
            const sql = `INSERT INTO production_changeover 
                (previous_mo_number, new_mo_number, previous_sku_name, new_sku_name, authenticity_initial, roll_number, production_leader, timestamp) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
            
            this.db.run(sql, [
                data.previous_mo_number,
                data.new_mo_number,
                data.previous_sku_name || null,
                data.new_sku_name,
                data.authenticity_initial,
                data.roll_number,
                data.production_leader || null,
                localTime
            ], function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve({ id: this.lastID, ...data, timestamp: localTime });
                }
            });
        });
    }

    // Get completed productions (those that have both start and end)
    getCompletedProductions(limit = 50) {
        return new Promise((resolve, reject) => {
            const sql = `
                SELECT 
                    ps.mo_number,
                    ps.sku_name,
                    ps.authenticity_first,
                    pe.authenticity_last,
                    pe.roll_number as last_roll_number,
                    ps.timestamp as start_time,
                    pe.timestamp as end_time,
                    (SELECT COUNT(DISTINCT roll_number) 
                     FROM production_start 
                     WHERE mo_number = ps.mo_number) as total_rolls_used
                FROM production_start ps
                INNER JOIN production_end pe ON ps.mo_number = pe.mo_number
                ORDER BY pe.timestamp DESC
                LIMIT ?
            `;
            
            this.db.all(sql, [limit], (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(rows);
                }
            });
        });
    }

    // Get last authenticity code for a specific MO number
    getLastAuthenticityCode(moNumber) {
        return new Promise((resolve, reject) => {
            const sql = `
                SELECT authenticity_last, roll_number
                FROM production_end
                WHERE mo_number = ?
                ORDER BY timestamp DESC
                LIMIT 1
            `;
            
            this.db.get(sql, [moNumber], (err, row) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(row);
                }
            });
        });
    }

    // Get all rolls used for a specific MO number
    getRollsUsedForMO(moNumber) {
        return new Promise((resolve, reject) => {
            const sql = `
                SELECT DISTINCT roll_number
                FROM production_start
                WHERE mo_number = ?
                ORDER BY roll_number
            `;
            
            this.db.all(sql, [moNumber], (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(rows.map(r => r.roll_number));
                }
            });
        });
    }

    insertMqttLog(log) {
        return new Promise((resolve, reject) => {
            const sql = `INSERT INTO mqtt_logs 
                (process_type, topic, message, status) 
                VALUES (?, ?, ?, ?)`;
            
            this.db.run(sql, [
                log.process_type,
                log.topic,
                log.message,
                log.status
            ], function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve({ id: this.lastID });
                }
            });
        });
    }

    getHistory(processType, limit = 50) {
        return new Promise((resolve, reject) => {
            let tableName;
            switch(processType) {
                case 'start':
                    tableName = 'production_start';
                    break;
                case 'end':
                    tableName = 'production_end';
                    break;
                case 'changeover':
                    tableName = 'production_changeover';
                    break;
                default:
                    reject(new Error('Invalid process type'));
                    return;
            }

            const sql = `SELECT * FROM ${tableName} ORDER BY timestamp DESC LIMIT ?`;
            this.db.all(sql, [limit], (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(rows);
                }
            });
        });
    }

    // Get history grouped by date
    getHistoryByDate(limit = 30) {
        return new Promise((resolve, reject) => {
            // Get all start productions - SQLite uses strftime for date extraction
            const startSql = `
                SELECT 
                    strftime('%Y-%m-%d', timestamp) as date,
                    id,
                    production_leader,
                    mo_number,
                    sku_name,
                    authenticity_first,
                    roll_number,
                    timestamp
                FROM production_start
                ORDER BY timestamp DESC
            `;
            
            this.db.all(startSql, [], (err, startRows) => {
                if (err) {
                    console.error('[DB] Error fetching start productions:', err);
                    reject(err);
                    return;
                }
                
                console.log(`[DB] Fetched ${startRows ? startRows.length : 0} start productions`);
                
                // Get all end productions
                const endSql = `
                    SELECT 
                        strftime('%Y-%m-%d', timestamp) as date,
                        id,
                        production_leader,
                        mo_number,
                        sku_name,
                        authenticity_last,
                        roll_number,
                        timestamp
                    FROM production_end
                    ORDER BY timestamp DESC
                `;
                
                this.db.all(endSql, [], (err, endRows) => {
                    if (err) {
                        console.error('[DB] Error fetching end productions:', err);
                        reject(err);
                        return;
                    }
                    
                    console.log(`[DB] Fetched ${endRows ? endRows.length : 0} end productions`);
                    
                    // Get all changeovers
                    const changeoverSql = `
                        SELECT 
                            strftime('%Y-%m-%d', timestamp) as date,
                            id,
                            previous_mo_number,
                            new_mo_number,
                            previous_sku_name,
                            new_sku_name,
                            authenticity_initial,
                            roll_number,
                            production_leader,
                            timestamp
                        FROM production_changeover
                        ORDER BY timestamp DESC
                    `;
                    
                    this.db.all(changeoverSql, [], (err, changeoverRows) => {
                        if (err) {
                            console.error('[DB] Error fetching changeovers:', err);
                            // Don't reject, just log and continue with empty array
                            console.warn('[DB] Continuing without changeover data');
                            changeoverRows = [];
                        }
                        
                        console.log(`[DB] Fetched ${changeoverRows ? changeoverRows.length : 0} changeovers`);
                        
                        // Combine all data by date
                        const dateMap = new Map();
                        
                        // Process start data
                        if (startRows && startRows.length > 0) {
                            startRows.forEach(row => {
                                const date = row.date;
                                if (!date) return; // Skip if no date
                                
                                if (!dateMap.has(date)) {
                                    dateMap.set(date, {
                                        date: date,
                                        start: [],
                                        end: [],
                                        changeover: []
                                    });
                                }
                                dateMap.get(date).start.push({
                                    type: 'start',
                                    id: row.id,
                                    production_leader: row.production_leader,
                                    mo_number: row.mo_number,
                                    sku_name: row.sku_name,
                                    authenticity_first: row.authenticity_first,
                                    roll_number: row.roll_number,
                                    timestamp: row.timestamp
                                });
                            });
                        }
                        
                        // Process end data
                        if (endRows && endRows.length > 0) {
                            endRows.forEach(row => {
                                const date = row.date;
                                if (!date) return; // Skip if no date
                                
                                if (!dateMap.has(date)) {
                                    dateMap.set(date, {
                                        date: date,
                                        start: [],
                                        end: [],
                                        changeover: []
                                    });
                                }
                                dateMap.get(date).end.push({
                                    type: 'end',
                                    id: row.id,
                                    production_leader: row.production_leader,
                                    mo_number: row.mo_number,
                                    sku_name: row.sku_name,
                                    authenticity_last: row.authenticity_last,
                                    roll_number: row.roll_number,
                                    timestamp: row.timestamp
                                });
                            });
                        }
                        
                        // Process changeover data
                        if (changeoverRows && changeoverRows.length > 0) {
                            changeoverRows.forEach(row => {
                                const date = row.date;
                                if (!date) return; // Skip if no date
                                
                                if (!dateMap.has(date)) {
                                    dateMap.set(date, {
                                        date: date,
                                        start: [],
                                        end: [],
                                        changeover: []
                                    });
                                }
                                dateMap.get(date).changeover.push({
                                    type: 'changeover',
                                    id: row.id,
                                    previous_mo_number: row.previous_mo_number,
                                    new_mo_number: row.new_mo_number,
                                    previous_sku_name: row.previous_sku_name,
                                    new_sku_name: row.new_sku_name,
                                    authenticity_initial: row.authenticity_initial,
                                    roll_number: row.roll_number,
                                    production_leader: row.production_leader,
                                    timestamp: row.timestamp
                                });
                            });
                        }
                        
                        // Convert map to array, sort by date descending, and limit
                        const result = Array.from(dateMap.values())
                            .sort((a, b) => {
                                const dateA = new Date(a.date);
                                const dateB = new Date(b.date);
                                return dateB - dateA; // Descending order
                            })
                            .slice(0, limit);
                        
                        console.log(`[DB] Returning ${result.length} days of history`);
                        resolve(result);
                    });
                });
            });
        });
    }

    // Get detailed history for a specific date, grouped by production leader
    getHistoryDetailByDate(date) {
        return new Promise((resolve, reject) => {
            // Get all start productions for the date
            const startSql = `
                SELECT 
                    id,
                    production_leader,
                    mo_number,
                    sku_name,
                    authenticity_first,
                    roll_number,
                    timestamp
                FROM production_start
                WHERE strftime('%Y-%m-%d', timestamp) = ?
                ORDER BY timestamp ASC
            `;
            
            this.db.all(startSql, [date], (err, startRows) => {
                if (err) {
                    console.error('[DB] Error fetching start productions:', err);
                    reject(err);
                    return;
                }
                
                // Get all end productions for the date
                const endSql = `
                    SELECT 
                        id,
                        production_leader,
                        mo_number,
                        sku_name,
                        authenticity_last,
                        roll_number,
                        timestamp
                    FROM production_end
                    WHERE strftime('%Y-%m-%d', timestamp) = ?
                    ORDER BY timestamp ASC
                `;
                
                this.db.all(endSql, [date], (err, endRows) => {
                    if (err) {
                        console.error('[DB] Error fetching end productions:', err);
                        reject(err);
                        return;
                    }
                    
                    // Get all changeovers for the date
                    const changeoverSql = `
                        SELECT 
                            id,
                            previous_mo_number,
                            new_mo_number,
                            previous_sku_name,
                            new_sku_name,
                            authenticity_initial,
                            roll_number,
                            production_leader,
                            timestamp
                        FROM production_changeover
                        WHERE strftime('%Y-%m-%d', timestamp) = ?
                        ORDER BY timestamp ASC
                    `;
                    
                    this.db.all(changeoverSql, [date], (err, changeoverRows) => {
                        if (err) {
                            console.error('[DB] Error fetching changeovers:', err);
                            changeoverRows = [];
                        }
                        
                        // Group by production leader
                        const leaderMap = new Map();
                        
                        // Process start productions
                        (startRows || []).forEach(item => {
                            const leader = item.production_leader || 'Unknown';
                            if (!leaderMap.has(leader)) {
                                leaderMap.set(leader, {
                                    production_leader: leader,
                                    start: [],
                                    end: [],
                                    changeover: []
                                });
                            }
                            leaderMap.get(leader).start.push(item);
                        });
                        
                        // Process end productions
                        (endRows || []).forEach(item => {
                            const leader = item.production_leader || 'Unknown';
                            if (!leaderMap.has(leader)) {
                                leaderMap.set(leader, {
                                    production_leader: leader,
                                    start: [],
                                    end: [],
                                    changeover: []
                                });
                            }
                            leaderMap.get(leader).end.push(item);
                        });
                        
                        // Process changeovers
                        (changeoverRows || []).forEach(item => {
                            const leader = item.production_leader || 'Unknown';
                            if (!leaderMap.has(leader)) {
                                leaderMap.set(leader, {
                                    production_leader: leader,
                                    start: [],
                                    end: [],
                                    changeover: []
                                });
                            }
                            leaderMap.get(leader).changeover.push(item);
                        });
                        
                        // Convert to array and calculate summary
                        const leaders = Array.from(leaderMap.values()).map(leaderData => {
                            const total = leaderData.start.length + leaderData.end.length + leaderData.changeover.length;
                            return {
                                ...leaderData,
                                summary: {
                                    total_start: leaderData.start.length,
                                    total_end: leaderData.end.length,
                                    total_changeover: leaderData.changeover.length,
                                    total_activities: total
                                }
                            };
                        });
                        
                        // Overall summary
                        const overallSummary = {
                            total_start: startRows ? startRows.length : 0,
                            total_end: endRows ? endRows.length : 0,
                            total_changeover: changeoverRows ? changeoverRows.length : 0,
                            total_activities: (startRows ? startRows.length : 0) + 
                                            (endRows ? endRows.length : 0) + 
                                            (changeoverRows ? changeoverRows.length : 0),
                            total_leaders: leaders.length
                        };
                        
                        const result = {
                            date: date,
                            leaders: leaders,
                            summary: overallSummary
                        };
                        
                        resolve(result);
                    });
                });
            });
        });
    }

    close() {
        return new Promise((resolve, reject) => {
            if (this.db) {
                this.db.close((err) => {
                    if (err) {
                        reject(err);
                    } else {
                        console.log('Database connection closed');
                        resolve();
                    }
                });
            } else {
                resolve();
            }
        });
    }
}

module.exports = new Database();




