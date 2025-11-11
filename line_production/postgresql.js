const { Pool } = require('pg');
const config = require('./config');

class PostgreSQL {
    constructor() {
        this.pool = null;
    }

    connect() {
        // PostgreSQL configuration from config or environment
        const pgConfig = {
            host: process.env.PG_HOST || config.postgresql?.host || 'localhost',
            port: process.env.PG_PORT || config.postgresql?.port || 5432,
            database: process.env.PG_DATABASE || config.postgresql?.database || 'iot_auth_matching',
            user: process.env.PG_USER || config.postgresql?.user || 'iot_app_user',
            password: process.env.PG_PASSWORD || config.postgresql?.password || 'admin123',
            max: 20, // Maximum number of clients in the pool
            idleTimeoutMillis: 30000,
            connectionTimeoutMillis: 2000,
        };

        this.pool = new Pool(pgConfig);

        // Test connection
        return this.pool.query('SELECT NOW()')
            .then(() => {
                console.log('Connected to PostgreSQL database');
                return this.initializeTables();
            })
            .catch((err) => {
                console.error('PostgreSQL connection error:', err.message);
                throw err;
            });
    }

    async initializeTables() {
        const createTablesQuery = `
            -- Production Start Table
            CREATE TABLE IF NOT EXISTS production_start (
                id SERIAL PRIMARY KEY,
                production_leader VARCHAR(100) NOT NULL,
                mo_number VARCHAR(50) NOT NULL,
                sku_name VARCHAR(100) NOT NULL,
                authenticity_first VARCHAR(50) NOT NULL,
                roll_number INTEGER NOT NULL DEFAULT 1,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(mo_number, roll_number)
            );

            -- Production End Table
            CREATE TABLE IF NOT EXISTS production_end (
                id SERIAL PRIMARY KEY,
                production_leader VARCHAR(100) NOT NULL,
                mo_number VARCHAR(50) NOT NULL,
                sku_name VARCHAR(100) NOT NULL,
                authenticity_last VARCHAR(50) NOT NULL,
                roll_number INTEGER NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(mo_number, roll_number)
            );

            -- Production Changeover Table
            CREATE TABLE IF NOT EXISTS production_changeover (
                id SERIAL PRIMARY KEY,
                production_leader VARCHAR(100),
                previous_mo_number VARCHAR(50),
                new_mo_number VARCHAR(50) NOT NULL,
                previous_sku_name VARCHAR(100),
                new_sku_name VARCHAR(100) NOT NULL,
                authenticity_initial VARCHAR(50) NOT NULL,
                roll_number INTEGER NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );

            -- Note: master_vendor_auth removed - use master_vendor with aggregation instead

            -- Input Production Auth Table (from UI production data)
            CREATE TABLE IF NOT EXISTS input_prod_auth (
                id SERIAL PRIMARY KEY,
                manufacture_order_id VARCHAR(50) NOT NULL,
                sku_name VARCHAR(100) NOT NULL,
                authenticity_first_scanned INTEGER NOT NULL,
                authenticity_last_scanned INTEGER NOT NULL,
                first_scanned_at TIMESTAMP NOT NULL,
                last_scanned_at TIMESTAMP NOT NULL,
                production_leader VARCHAR(100),
                leader_scan VARCHAR(100),
                roll_number INTEGER,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            
            -- Add leader_scan column if it doesn't exist (migration)
            DO $$ 
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns 
                    WHERE table_name = 'input_prod_auth' AND column_name = 'leader_scan'
                ) THEN
                    ALTER TABLE input_prod_auth ADD COLUMN leader_scan VARCHAR(100);
                END IF;
            END $$;

            -- Vendor Scan Table (from scan camera vendor)
            CREATE TABLE IF NOT EXISTS vendor_scan (
                id SERIAL PRIMARY KEY,
                manufacturing_order_id VARCHAR(50) NOT NULL,
                authenticity_label VARCHAR(100) NOT NULL UNIQUE,
                status VARCHAR(50),
                scanned_at TIMESTAMP NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            
            -- Add UNIQUE constraint on authenticity_label if it doesn't exist (migration)
            DO $$ 
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM pg_constraint 
                    WHERE conname = 'vendor_scan_authenticity_label_key'
                ) THEN
                    ALTER TABLE vendor_scan ADD CONSTRAINT vendor_scan_authenticity_label_key UNIQUE (authenticity_label);
                END IF;
            END $$;

            -- Final Scan Table (from scan camera inspeksi carton)
            CREATE TABLE IF NOT EXISTS final_scan (
                id SERIAL PRIMARY KEY,
                manufacturing_order_id VARCHAR(50) NOT NULL,
                sku_name VARCHAR(100) NOT NULL,
                count_product INTEGER NOT NULL,
                scanned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );

            -- Loss Tracking Result Table
            CREATE TABLE IF NOT EXISTS loss_tracking_result (
                id SERIAL PRIMARY KEY,
                manufacturing_order_id VARCHAR(50) NOT NULL,
                sku_name VARCHAR(100) NOT NULL,
                production_date DATE NOT NULL,
                master_vendor_qty INTEGER,
                input_prod_qty INTEGER,
                vendor_scan_qty INTEGER,
                final_scan_qty INTEGER,
                loss_vendor_scan INTEGER,
                loss_input_prod INTEGER,
                loss_final_scan INTEGER,
                total_loss INTEGER,
                loss_percentage DECIMAL(5,2),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(manufacturing_order_id, production_date)
            );

            -- Create indexes for better performance
            CREATE INDEX IF NOT EXISTS idx_production_start_mo ON production_start(mo_number);
            CREATE INDEX IF NOT EXISTS idx_production_start_created ON production_start(created_at);
            CREATE INDEX IF NOT EXISTS idx_production_end_mo ON production_end(mo_number);
            CREATE INDEX IF NOT EXISTS idx_production_end_created ON production_end(created_at);
            CREATE INDEX IF NOT EXISTS idx_production_changeover_mo ON production_changeover(new_mo_number);
            CREATE INDEX IF NOT EXISTS idx_production_changeover_created ON production_changeover(created_at);
            
            -- Indexes for loss tracking tables
            CREATE INDEX IF NOT EXISTS idx_master_vendor_roll ON master_vendor(roll);
            CREATE INDEX IF NOT EXISTS idx_master_vendor_authenticity ON master_vendor(authenticity_code);
            CREATE INDEX IF NOT EXISTS idx_input_prod_auth_mo ON input_prod_auth(manufacture_order_id);
            CREATE INDEX IF NOT EXISTS idx_vendor_scan_mo ON vendor_scan(manufacturing_order_id);
            CREATE INDEX IF NOT EXISTS idx_final_scan_mo ON final_scan(manufacturing_order_id);
            CREATE INDEX IF NOT EXISTS idx_loss_tracking_mo ON loss_tracking_result(manufacturing_order_id);
        `;

        try {
            await this.pool.query(createTablesQuery);
            console.log('PostgreSQL tables initialized');
        } catch (err) {
            console.error('Error initializing PostgreSQL tables:', err);
            throw err;
        }
    }

    async query(text, params) {
        const start = Date.now();
        try {
            const res = await this.pool.query(text, params);
            const duration = Date.now() - start;
            console.log('Executed query', { text, duration, rows: res.rowCount });
            return res;
        } catch (err) {
            console.error('Query error:', err);
            throw err;
        }
    }

    /**
     * Insert or update master_vendor data from warehouse API
     * @param {Object} vendorData - Vendor data from warehouse API
     * @returns {Promise<Object>} Inserted/updated record
     */
    async upsertMasterVendor(vendorData) {
        // Ensure master_vendor table exists
        await this.query(`
            CREATE TABLE IF NOT EXISTS master_vendor (
                id SERIAL PRIMARY KEY,
                roll VARCHAR(50) NOT NULL,
                authenticity_code INTEGER NOT NULL,
                marketing_code VARCHAR(50),
                tanggal_kirim DATE,
                nama_vendor VARCHAR(100),
                roll_start_code INTEGER,
                roll_end_code INTEGER,
                total_codes_in_roll INTEGER,
                serial VARCHAR(100),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(roll, authenticity_code)
            )
        `);

        // Create index if not exists
        await this.query(`
            CREATE INDEX IF NOT EXISTS idx_master_vendor_roll ON master_vendor(roll);
            CREATE INDEX IF NOT EXISTS idx_master_vendor_authenticity ON master_vendor(authenticity_code);
            CREATE INDEX IF NOT EXISTS idx_master_vendor_marketing_code ON master_vendor(marketing_code);
        `);

        // Create trigger for updated_at if not exists
        await this.query(`
            CREATE OR REPLACE FUNCTION update_updated_at_column()
            RETURNS TRIGGER AS $$
            BEGIN
                NEW.updated_at = CURRENT_TIMESTAMP;
                RETURN NEW;
            END;
            $$ language 'plpgsql';

            DROP TRIGGER IF EXISTS update_master_vendor_updated_at ON master_vendor;
            CREATE TRIGGER update_master_vendor_updated_at 
            BEFORE UPDATE ON master_vendor 
            FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
        `);

        const query = `
            INSERT INTO master_vendor (
                roll, 
                authenticity_code, 
                marketing_code, 
                tanggal_kirim, 
                nama_vendor, 
                roll_start_code, 
                roll_end_code, 
                total_codes_in_roll,
                serial
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            ON CONFLICT (roll, authenticity_code) 
            DO UPDATE SET
                marketing_code = EXCLUDED.marketing_code,
                tanggal_kirim = EXCLUDED.tanggal_kirim,
                nama_vendor = EXCLUDED.nama_vendor,
                roll_start_code = EXCLUDED.roll_start_code,
                roll_end_code = EXCLUDED.roll_end_code,
                total_codes_in_roll = EXCLUDED.total_codes_in_roll,
                serial = EXCLUDED.serial,
                updated_at = CURRENT_TIMESTAMP
            RETURNING *
        `;

        const values = [
            vendorData.roll || vendorData.roll_number || '000',
            vendorData.authenticity_code || vendorData.authenticity || vendorData.serial || null,
            vendorData.marketing_code || vendorData.marketing_id || vendorData.mo_number || null,
            vendorData.tanggal_kirim || vendorData.delivery_date || null,
            vendorData.nama_vendor || vendorData.vendor_name || null,
            vendorData.roll_start_code || vendorData.authenticity_code || null,
            vendorData.roll_end_code || null,
            vendorData.total_codes_in_roll || null,
            vendorData.serial || null
        ];

        const result = await this.query(query, values);
        return result.rows[0];
    }

    /**
     * Batch insert/update master_vendor data
     * @param {Array} vendorDataList - Array of vendor data from warehouse API
     * @returns {Promise<Object>} Summary of inserted/updated records
     */
    async batchUpsertMasterVendor(vendorDataList) {
        if (!vendorDataList || vendorDataList.length === 0) {
            return { inserted: 0, updated: 0, errors: [] };
        }

        let inserted = 0;
        let updated = 0;
        const errors = [];

        // Process in batches of 100 to avoid overwhelming the database
        const batchSize = 100;
        for (let i = 0; i < vendorDataList.length; i += batchSize) {
            const batch = vendorDataList.slice(i, i + batchSize);
            
            for (const vendorData of batch) {
                try {
                    const existing = await this.query(
                        'SELECT id FROM master_vendor WHERE roll = $1 AND authenticity_code = $2',
                        [vendorData.roll || '000', vendorData.authenticity_code || vendorData.authenticity || vendorData.serial]
                    );
                    
                    const result = await this.upsertMasterVendor(vendorData);
                    
                    if (existing.rows.length > 0) {
                        updated++;
                    } else {
                        inserted++;
                    }
                } catch (error) {
                    console.error(`[PostgreSQL] Error upserting vendor data:`, error);
                    errors.push({
                        vendorData,
                        error: error.message
                    });
                }
            }
        }

        return { inserted, updated, errors, total: vendorDataList.length };
    }

    async insertStartProduction(data) {
        const query = `
            INSERT INTO production_start (production_leader, mo_number, sku_name, authenticity_first, roll_number, created_at)
            VALUES ($1, $2, $3, $4, $5, $6)
            ON CONFLICT (mo_number, roll_number) DO UPDATE
            SET production_leader = EXCLUDED.production_leader,
                sku_name = EXCLUDED.sku_name,
                authenticity_first = EXCLUDED.authenticity_first,
                created_at = EXCLUDED.created_at
            RETURNING *
        `;
        // Use CURRENT_TIMESTAMP to ensure timezone-aware timestamp
        // Or use NOW() which respects PostgreSQL timezone settings
        const values = [
            data.production_leader,
            data.mo_number,
            data.sku_name,
            data.authenticity_first,
            data.roll_number || 1,
            new Date() // PostgreSQL will handle timezone conversion
        ];
        const result = await this.query(query, values);
        console.log(`[PostgreSQL] Inserted start production: MO ${data.mo_number}, created_at: ${result.rows[0]?.created_at}`);
        return result.rows[0];
    }

    async insertEndProduction(data) {
        const query = `
            INSERT INTO production_end (production_leader, mo_number, sku_name, authenticity_last, roll_number, created_at)
            VALUES ($1, $2, $3, $4, $5, $6)
            ON CONFLICT (mo_number, roll_number) DO UPDATE
            SET production_leader = EXCLUDED.production_leader,
                sku_name = EXCLUDED.sku_name,
                authenticity_last = EXCLUDED.authenticity_last,
                created_at = EXCLUDED.created_at
            RETURNING *
        `;
        const values = [
            data.production_leader,
            data.mo_number,
            data.sku_name,
            data.authenticity_last,
            data.roll_number,
            new Date().toISOString()
        ];
        const result = await this.query(query, values);
        return result.rows[0];
    }

    async insertChangeover(data) {
        const query = `
            INSERT INTO production_changeover 
            (production_leader, previous_mo_number, new_mo_number, previous_sku_name, new_sku_name, authenticity_initial, roll_number, created_at)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING *
        `;
        const values = [
            data.production_leader || null,
            data.previous_mo_number || null,
            data.new_mo_number,
            data.previous_sku_name || null,
            data.new_sku_name,
            data.authenticity_initial,
            data.roll_number,
            new Date().toISOString()
        ];
        const result = await this.query(query, values);
        return result.rows[0];
    }

    async getCompletedProductions(limit = 50) {
        // Get productions that have started (for changeover, we need both completed and active productions)
        // Include both completed (have end) and active (only start) productions
        const query = `
            SELECT DISTINCT 
                s.mo_number, 
                s.sku_name, 
                s.production_leader, 
                s.created_at as start_time, 
                e.created_at as end_time,
                e.authenticity_last,
                (SELECT COUNT(DISTINCT roll_number) 
                 FROM production_start 
                 WHERE mo_number = s.mo_number) as total_rolls_used
            FROM production_start s
            LEFT JOIN production_end e ON s.mo_number = e.mo_number AND s.roll_number = e.roll_number
            ORDER BY s.created_at DESC
            LIMIT $1
        `;
        const result = await this.query(query, [limit]);
        
        // Format the result to match expected structure
        return result.rows.map(row => ({
            mo_number: row.mo_number,
            sku_name: row.sku_name,
            production_leader: row.production_leader,
            start_time: row.start_time,
            end_time: row.end_time,
            authenticity_last: row.authenticity_last || null,
            total_rolls_used: row.total_rolls_used || 1
        }));
    }

    async getLastAuthenticityCode(moNumber) {
        // First try to get from production_end (completed production)
        let query = `
            SELECT authenticity_last as authenticity_code, roll_number
            FROM production_end
            WHERE mo_number = $1
            ORDER BY created_at DESC
            LIMIT 1
        `;
        let result = await this.query(query, [moNumber]);
        
        // If not found in production_end, get from production_start (active production)
        if (result.rows.length === 0) {
            query = `
                SELECT authenticity_first as authenticity_code, roll_number
                FROM production_start
                WHERE mo_number = $1
                ORDER BY created_at DESC
                LIMIT 1
            `;
            result = await this.query(query, [moNumber]);
        }
        
        return result.rows[0] || null;
    }

    async getRollsUsedForMO(moNumber) {
        const query = `
            SELECT DISTINCT roll_number
            FROM production_start
            WHERE mo_number = $1
            ORDER BY roll_number
        `;
        const result = await this.query(query, [moNumber]);
        return result.rows.map(row => row.roll_number);
    }

    async getHistoryByDate(limit = 30) {
        // Get all unique dates from all production tables first
        // Use AT TIME ZONE 'Asia/Jakarta' to ensure correct date extraction in WIB timezone
        // This ensures we get all days that have any production activity
        const allDatesQuery = `
            SELECT DISTINCT DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') as date
            FROM (
                SELECT created_at FROM production_start
                UNION
                SELECT created_at FROM production_end
                UNION
                SELECT created_at FROM production_changeover
            ) all_dates
            ORDER BY DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') DESC
            LIMIT $1
        `;
        const datesResult = await this.query(allDatesQuery, [limit]);
        // Ensure dates are in YYYY-MM-DD format (PostgreSQL date type)
        // PostgreSQL DATE type should already be in YYYY-MM-DD format, but we normalize to be safe
        const dates = datesResult.rows.map(r => {
            const date = r.date;
            if (date instanceof Date) {
                // For Date objects, convert to YYYY-MM-DD in local timezone
                const year = date.getFullYear();
                const month = String(date.getMonth() + 1).padStart(2, '0');
                const day = String(date.getDate()).padStart(2, '0');
                return `${year}-${month}-${day}`;
            }
            if (typeof date === 'string') {
                // Extract YYYY-MM-DD from string (handle both date and datetime strings)
                const dateMatch = date.match(/^(\d{4}-\d{2}-\d{2})/);
                if (dateMatch) {
                    return dateMatch[1];
                }
                return date.split('T')[0];
            }
            return date;
        });

        if (dates.length === 0) {
            console.log('[PostgreSQL] No production dates found');
            return [];
        }

        console.log(`[PostgreSQL] Found ${dates.length} production dates:`, dates);

        // Use ANY with array for better performance
        // Convert to WIB timezone for date comparison
        // Get start productions for all dates
        const startQuery = `
            SELECT 
                DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') as date,
                COUNT(*) as start_count,
                json_agg(json_build_object(
                    'id', id,
                    'production_leader', production_leader,
                    'mo_number', mo_number,
                    'sku_name', sku_name,
                    'authenticity_first', authenticity_first,
                    'roll_number', roll_number,
                    'created_at', created_at
                )) as start_items
            FROM production_start
            WHERE DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') = ANY($1::date[])
            GROUP BY DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta')
        `;

        // Get end productions for all dates
        const endQuery = `
            SELECT 
                DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') as date,
                COUNT(*) as end_count,
                json_agg(json_build_object(
                    'id', id,
                    'production_leader', production_leader,
                    'mo_number', mo_number,
                    'sku_name', sku_name,
                    'authenticity_last', authenticity_last,
                    'roll_number', roll_number,
                    'created_at', created_at
                )) as end_items
            FROM production_end
            WHERE DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') = ANY($1::date[])
            GROUP BY DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta')
        `;

        // Get changeover for all dates
        const changeoverQuery = `
            SELECT 
                DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') as date,
                COUNT(*) as changeover_count,
                json_agg(json_build_object(
                    'id', id,
                    'production_leader', production_leader,
                    'previous_mo_number', previous_mo_number,
                    'new_mo_number', new_mo_number,
                    'previous_sku_name', previous_sku_name,
                    'new_sku_name', new_sku_name,
                    'authenticity_initial', authenticity_initial,
                    'roll_number', roll_number,
                    'created_at', created_at
                )) as changeover_items
            FROM production_changeover
            WHERE DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') = ANY($1::date[])
            GROUP BY DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta')
        `;

        const [startResult, endResult, changeoverResult] = await Promise.all([
            this.query(startQuery, [dates]),
            this.query(endQuery, [dates]),
            this.query(changeoverQuery, [dates])
        ]);
        
        console.log(`[PostgreSQL] Retrieved: ${startResult.rows.length} start dates, ${endResult.rows.length} end dates, ${changeoverResult.rows.length} changeover dates`);

        // Initialize dateMap with all dates found (even if no activities)
        const dateMap = new Map();
        dates.forEach(date => {
            // Normalize date to string format for consistent matching
            const dateKey = typeof date === 'string' ? date.split('T')[0] : date.toISOString().split('T')[0];
            dateMap.set(dateKey, {
                date: dateKey,
                start: [],
                end: [],
                changeover: []
            });
        });

        // Helper function to normalize date consistently
        const normalizeDate = (date) => {
            if (date instanceof Date) {
                // For Date objects, convert to YYYY-MM-DD in local timezone
                const year = date.getFullYear();
                const month = String(date.getMonth() + 1).padStart(2, '0');
                const day = String(date.getDate()).padStart(2, '0');
                return `${year}-${month}-${day}`;
            }
            if (typeof date === 'string') {
                // Extract YYYY-MM-DD from string (handle both date and datetime strings)
                const dateMatch = date.match(/^(\d{4}-\d{2}-\d{2})/);
                if (dateMatch) {
                    return dateMatch[1];
                }
                return date.split('T')[0];
            }
            return date;
        };

        // Add start activities
        startResult.rows.forEach(row => {
            const rowDate = normalizeDate(row.date);
            
            if (dateMap.has(rowDate)) {
                dateMap.get(rowDate).start = row.start_items || [];
            } else {
                console.warn(`[PostgreSQL] Start date ${rowDate} not found in dateMap. Available dates: ${Array.from(dateMap.keys()).join(', ')}`);
            }
        });

        // Add end activities
        endResult.rows.forEach(row => {
            const rowDate = normalizeDate(row.date);
            
            if (dateMap.has(rowDate)) {
                dateMap.get(rowDate).end = row.end_items || [];
            } else {
                console.warn(`[PostgreSQL] End date ${rowDate} not found in dateMap. Available dates: ${Array.from(dateMap.keys()).join(', ')}`);
            }
        });

        // Add changeover activities
        changeoverResult.rows.forEach(row => {
            const rowDate = normalizeDate(row.date);
            
            if (dateMap.has(rowDate)) {
                dateMap.get(rowDate).changeover = row.changeover_items || [];
            } else {
                console.warn(`[PostgreSQL] Changeover date ${rowDate} not found in dateMap. Available dates: ${Array.from(dateMap.keys()).join(', ')}`);
            }
        });

        const result = Array.from(dateMap.values()).sort((a, b) => new Date(b.date) - new Date(a.date));
        console.log(`[PostgreSQL] Returning ${result.length} days of history`);
        return result;
    }

    async getHistoryDetailByDate(date) {
        // Normalize date to YYYY-MM-DD format
        const normalizedDate = date instanceof Date
            ? date.toISOString().split('T')[0]
            : (typeof date === 'string' ? date.split('T')[0] : date);
        
        console.log(`[PostgreSQL] Getting history detail for date: ${normalizedDate}`);
        
        // Include timestamp field for frontend compatibility
        // Use AT TIME ZONE to convert UTC to WIB for date comparison
        const startQuery = `
            SELECT 
                production_leader,
                mo_number,
                sku_name,
                authenticity_first,
                roll_number,
                created_at,
                created_at as timestamp
            FROM production_start
            WHERE DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') = $1::date
            ORDER BY created_at DESC
        `;
        const endQuery = `
            SELECT 
                production_leader,
                mo_number,
                sku_name,
                authenticity_last,
                roll_number,
                created_at,
                created_at as timestamp
            FROM production_end
            WHERE DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') = $1::date
            ORDER BY created_at DESC
        `;
        const changeoverQuery = `
            SELECT 
                production_leader,
                previous_mo_number,
                new_mo_number,
                previous_sku_name,
                new_sku_name,
                authenticity_initial,
                roll_number,
                created_at,
                created_at as timestamp
            FROM production_changeover
            WHERE DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') = $1::date
            ORDER BY created_at DESC
        `;

        const [startResult, endResult, changeoverResult] = await Promise.all([
            this.query(startQuery, [normalizedDate]),
            this.query(endQuery, [normalizedDate]),
            this.query(changeoverQuery, [normalizedDate])
        ]);

        console.log(`[PostgreSQL] Found ${startResult.rows.length} start, ${endResult.rows.length} end, ${changeoverResult.rows.length} changeover activities`);

        // Group by production leader
        const leaderMap = new Map();

        startResult.rows.forEach(item => {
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

        endResult.rows.forEach(item => {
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

        changeoverResult.rows.forEach(item => {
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

        return Array.from(leaderMap.values());
    }

    // Analysis methods
    async getProductionAnalysis(startDate, endDate) {
        // Use timezone-aware date extraction
        const query = `
            WITH date_list AS (
                SELECT DISTINCT DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') as production_date
                FROM production_start
                WHERE DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') BETWEEN $1::date AND $2::date
                UNION
                SELECT DISTINCT DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') as production_date
                FROM production_end
                WHERE DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') BETWEEN $1::date AND $2::date
                UNION
                SELECT DISTINCT DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') as production_date
                FROM production_changeover
                WHERE DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') BETWEEN $1::date AND $2::date
            ),
            daily_data AS (
                SELECT 
                    dl.production_date,
                    -- Count distinct MO numbers from all three tables
                    (
                        SELECT COUNT(DISTINCT mo_number)
                        FROM (
                            SELECT mo_number FROM production_start WHERE DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') = dl.production_date
                            UNION
                            SELECT mo_number FROM production_end WHERE DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') = dl.production_date
                            UNION
                            SELECT new_mo_number as mo_number FROM production_changeover WHERE DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') = dl.production_date
                            UNION
                            SELECT previous_mo_number as mo_number FROM production_changeover WHERE DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') = dl.production_date AND previous_mo_number IS NOT NULL
                        ) all_mos
                    ) as total_mo,
                    -- Count start activities separately to avoid Cartesian product
                    (
                        SELECT COUNT(*) 
                        FROM production_start 
                        WHERE DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') = dl.production_date
                    ) as total_start,
                    -- Count end activities separately
                    (
                        SELECT COUNT(*) 
                        FROM production_end 
                        WHERE DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') = dl.production_date
                    ) as total_end,
                    -- Count changeover activities separately
                    (
                        SELECT COUNT(*) 
                        FROM production_changeover 
                        WHERE DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') = dl.production_date
                    ) as total_changeover,
                    -- Collect all unique leaders from all three tables (separately to avoid Cartesian product)
                    (
                        SELECT ARRAY_AGG(DISTINCT production_leader) 
                        FROM production_start 
                        WHERE DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') = dl.production_date
                        AND production_leader IS NOT NULL
                    ) as start_leaders,
                    (
                        SELECT ARRAY_AGG(DISTINCT production_leader) 
                        FROM production_end 
                        WHERE DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') = dl.production_date
                        AND production_leader IS NOT NULL
                    ) as end_leaders,
                    (
                        SELECT ARRAY_AGG(DISTINCT production_leader) 
                        FROM production_changeover 
                        WHERE DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') = dl.production_date
                        AND production_leader IS NOT NULL
                    ) as changeover_leaders
                FROM date_list dl
            )
            SELECT 
                production_date,
                COALESCE(total_mo, 0) as total_mo,
                -- Count distinct leaders from all three sources
                COALESCE(
                    (
                        SELECT COUNT(DISTINCT leader)
                        FROM (
                            SELECT unnest(COALESCE(start_leaders, ARRAY[]::text[])) as leader
                            UNION
                            SELECT unnest(COALESCE(end_leaders, ARRAY[]::text[])) as leader
                            UNION
                            SELECT unnest(COALESCE(changeover_leaders, ARRAY[]::text[])) as leader
                        ) all_leaders
                    ),
                    0
                ) as total_leaders,
                COALESCE(total_start, 0) as total_start,
                COALESCE(total_end, 0) as total_end,
                COALESCE(total_changeover, 0) as total_changeover
            FROM daily_data
            ORDER BY production_date DESC
        `;
        const result = await this.query(query, [startDate, endDate]);
        return result.rows;
    }

    async getOEEAnalysis(startDate, endDate) {
        const query = `
            SELECT 
                s.mo_number,
                s.sku_name,
                s.production_leader,
                s.created_at as start_time,
                e.created_at as end_time,
                EXTRACT(EPOCH FROM (e.created_at - s.created_at)) / 3600 as duration_hours,
                s.authenticity_first,
                e.authenticity_last,
                (CAST(e.authenticity_last AS INTEGER) - CAST(s.authenticity_first AS INTEGER) + 1) as quantity_produced
            FROM production_start s
            INNER JOIN production_end e ON s.mo_number = e.mo_number AND s.roll_number = e.roll_number
            WHERE DATE(s.created_at) BETWEEN $1 AND $2
            ORDER BY s.created_at DESC
        `;
        const result = await this.query(query, [startDate, endDate]);
        return result.rows;
    }

    async getLeaderPerformance(startDate, endDate) {
        const query = `
            SELECT 
                production_leader,
                COUNT(DISTINCT mo_number) as total_mo,
                COUNT(*) as total_activities,
                MIN(created_at) as first_activity,
                MAX(created_at) as last_activity
            FROM (
                SELECT production_leader, mo_number, created_at FROM production_start
                WHERE DATE(created_at) BETWEEN $1 AND $2
                UNION ALL
                SELECT production_leader, mo_number, created_at FROM production_end
                WHERE DATE(created_at) BETWEEN $1 AND $2
                UNION ALL
                SELECT production_leader, new_mo_number as mo_number, created_at FROM production_changeover
                WHERE DATE(created_at) BETWEEN $1 AND $2
            ) combined
            GROUP BY production_leader
            ORDER BY total_activities DESC
        `;
        const result = await this.query(query, [startDate, endDate]);
        return result.rows;
    }

    async getSKUPerformance(startDate, endDate) {
        const query = `
            SELECT 
                sku_name,
                COUNT(DISTINCT mo_number) as total_mo,
                COUNT(*) as total_productions,
                AVG(EXTRACT(EPOCH FROM (end_time - start_time)) / 3600) as avg_duration_hours
            FROM (
                SELECT 
                    s.sku_name,
                    s.mo_number,
                    s.created_at as start_time,
                    e.created_at as end_time
                FROM production_start s
                INNER JOIN production_end e ON s.mo_number = e.mo_number AND s.roll_number = e.roll_number
                WHERE DATE(s.created_at) BETWEEN $1 AND $2
            ) production_data
            GROUP BY sku_name
            ORDER BY total_productions DESC
        `;
        const result = await this.query(query, [startDate, endDate]);
        return result.rows;
    }

    async getEfficiencyMetrics(startDate, endDate) {
        const query = `
            SELECT 
                DATE(s.created_at) as production_date,
                COUNT(DISTINCT s.mo_number) as mo_count,
                SUM(EXTRACT(EPOCH FROM (e.created_at - s.created_at)) / 3600) as total_hours,
                AVG(EXTRACT(EPOCH FROM (e.created_at - s.created_at)) / 3600) as avg_hours_per_mo,
                COUNT(*) as completed_productions
            FROM production_start s
            INNER JOIN production_end e ON s.mo_number = e.mo_number AND s.roll_number = e.roll_number
            WHERE DATE(s.created_at) BETWEEN $1 AND $2
            GROUP BY DATE(s.created_at)
            ORDER BY production_date DESC
        `;
        const result = await this.query(query, [startDate, endDate]);
        return result.rows;
    }

    // Loss Tracking Methods
    
    // Sync master vendor data (no longer needed - master_vendor_auth removed)
    // This function is kept for backward compatibility but does nothing
    // Use master_vendor directly with aggregation when needed
    async syncMasterVendorAuth() {
        console.log('[PostgreSQL] syncMasterVendorAuth called - no longer needed, using master_vendor directly');
        return { synced: 0, message: 'master_vendor_auth removed - use master_vendor with aggregation' };
    }

    // Generate input_prod_auth from UI production data
    // Note: Production can span multiple days. This function generates records for productions
    // that START on the given productionDate. If production spans multiple days, it will
    // still be included as long as the start date matches.
    async generateInputProdAuth(productionDate) {
        // Normalize date format
        const normalizedDate = productionDate instanceof Date
            ? productionDate.toISOString().split('T')[0]
            : (typeof productionDate === 'string' ? productionDate.split('T')[0] : productionDate);
        
        console.log(`[PostgreSQL] Generating input_prod_auth for date: ${normalizedDate}`);
        
        // First, delete existing data for productions that START on this date
        // (to avoid duplicates when regenerating)
        // Use timezone-aware date extraction
        await this.query(`
            DELETE FROM input_prod_auth 
            WHERE manufacture_order_id IN (
                SELECT mo_number FROM production_start 
                WHERE DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') = $1::date
            )
        `, [normalizedDate]);

        // Generate from production_start and production_end
        // Include all productions that START on productionDate, regardless of when they END
        // This allows for multi-day productions
        // Use timezone-aware date extraction
        const query = `
            INSERT INTO input_prod_auth (
                manufacture_order_id, sku_name, authenticity_first_scanned, 
                authenticity_last_scanned, first_scanned_at, last_scanned_at,
                production_leader, leader_scan, roll_number
            )
            SELECT 
                s.mo_number as manufacture_order_id,
                s.sku_name,
                CAST(s.authenticity_first AS INTEGER) as authenticity_first_scanned,
                CAST(e.authenticity_last AS INTEGER) as authenticity_last_scanned,
                s.created_at as first_scanned_at,
                e.created_at as last_scanned_at,
                s.production_leader,
                s.production_leader as leader_scan,
                s.roll_number
            FROM production_start s
            INNER JOIN production_end e ON s.mo_number = e.mo_number AND s.roll_number = e.roll_number
            WHERE DATE(s.created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') = $1::date
            -- Ensure end is after start (sanity check)
            AND e.created_at >= s.created_at
        `;
        const result = await this.query(query, [normalizedDate]);
        console.log(`[PostgreSQL] Generated ${result.rowCount} input_prod_auth records for date ${normalizedDate}`);
        return { generated: result.rowCount };
    }

    // Get vendor scan data
    async getVendorScan(moNumber, startDate, endDate) {
        const query = `
            SELECT 
                manufacturing_order_id,
                authenticity_label,
                status,
                scanned_at,
                COUNT(*) as scan_count
            FROM vendor_scan
            WHERE manufacturing_order_id = $1
            AND DATE(scanned_at) BETWEEN $2 AND $3
            GROUP BY manufacturing_order_id, authenticity_label, status, scanned_at
            ORDER BY scanned_at DESC
        `;
        const result = await this.query(query, [moNumber, startDate, endDate]);
        return result.rows;
    }

    // Get final scan data
    async getFinalScan(moNumber, startDate, endDate) {
        const query = `
            SELECT 
                manufacturing_order_id,
                sku_name,
                count_product,
                scanned_at
            FROM final_scan
            WHERE manufacturing_order_id = $1
            AND DATE(scanned_at) BETWEEN $2 AND $3
            ORDER BY scanned_at DESC
        `;
        const result = await this.query(query, [moNumber, startDate, endDate]);
        return result.rows;
    }

    // Calculate loss tracking
    async calculateLossTracking(moNumber, productionDate) {
        console.log(`[PostgreSQL] Calculating loss tracking for MO: ${moNumber}, Date: ${productionDate}`);
        
        // Get quantities from different sources
        // Note: productionDate might be in different format, so we normalize it
        let normalizedDate = productionDate;
        if (productionDate instanceof Date) {
            // Convert Date to YYYY-MM-DD format
            const year = productionDate.getFullYear();
            const month = String(productionDate.getMonth() + 1).padStart(2, '0');
            const day = String(productionDate.getDate()).padStart(2, '0');
            normalizedDate = `${year}-${month}-${day}`;
        } else if (typeof productionDate === 'string') {
            // Handle various date string formats
            // Try to extract YYYY-MM-DD format
            const dateMatch = productionDate.match(/(\d{4}-\d{2}-\d{2})/);
            if (dateMatch) {
                normalizedDate = dateMatch[1];
            } else {
                // Fallback: remove time and timezone
                normalizedDate = productionDate.split('T')[0].split(' ')[0];
            }
        }
        
        // Ensure format is YYYY-MM-DD
        if (!/^\d{4}-\d{2}-\d{2}$/.test(normalizedDate)) {
            throw new Error(`Invalid date format: ${normalizedDate}. Expected YYYY-MM-DD`);
        }
        
        console.log(`[PostgreSQL] Normalized date: ${normalizedDate} (original: ${productionDate})`);
        
        // Try to find input_prod_auth by MO number and date
        // If not found with exact date, try to find by MO number only (for flexibility)
        let inputProdQuery = `
            SELECT 
                manufacture_order_id,
                sku_name,
                (authenticity_last_scanned - authenticity_first_scanned + 1) as qty_used,
                roll_number,
                production_leader,
                leader_scan,
                DATE(first_scanned_at) as prod_date
            FROM input_prod_auth
            WHERE manufacture_order_id = $1
            AND DATE(first_scanned_at) = $2::date
        `;
        let inputProd = await this.query(inputProdQuery, [moNumber, normalizedDate]);
        
        // If not found with exact date, try without date filter
        if (inputProd.rows.length === 0) {
            console.log(`[PostgreSQL] No input_prod_auth found for exact date ${normalizedDate}, trying without date filter...`);
            inputProdQuery = `
                SELECT 
                    manufacture_order_id,
                    sku_name,
                    (authenticity_last_scanned - authenticity_first_scanned + 1) as qty_used,
                    roll_number,
                    production_leader,
                    leader_scan,
                    DATE(first_scanned_at) as prod_date
                FROM input_prod_auth
                WHERE manufacture_order_id = $1
                ORDER BY first_scanned_at DESC
                LIMIT 1
            `;
            inputProd = await this.query(inputProdQuery, [moNumber]);
            if (inputProd.rows.length > 0) {
                console.log(`[PostgreSQL] Found input_prod_auth for MO ${moNumber} with date ${inputProd.rows[0].prod_date} (different from requested ${normalizedDate})`);
            }
        }
        
        console.log(`[PostgreSQL] Input Prod Auth: ${inputProd.rows.length} records found for MO ${moNumber}`);

        if (inputProd.rows.length === 0) {
            throw new Error(`No input_prod_auth data found for MO ${moNumber} on date ${productionDate}. Please generate input_prod_auth first.`);
        }

        const rollNumber = inputProd.rows[0]?.roll_number;
        const skuName = inputProd.rows[0]?.sku_name || '';
        const productionLeader = inputProd.rows[0]?.production_leader || inputProd.rows[0]?.leader_scan || '';

        // Get vendor scan count - SIMPLIFIED: Only by MO number (ignore date filter)
        // This ensures we always get data if it exists for the MO
        const vendorScanQuery = `
            SELECT COUNT(DISTINCT authenticity_label) as qty_scanned
            FROM vendor_scan
            WHERE manufacturing_order_id = $1
        `;
        const vendorScan = await this.query(vendorScanQuery, [moNumber]);
        const vendorQty = parseInt(vendorScan.rows[0]?.qty_scanned || 0);
        console.log(`[PostgreSQL] Vendor Scan: ${vendorQty} scanned for MO ${moNumber}`);

        // Get final scan count - SIMPLIFIED: Only by MO number (ignore date filter)
        // This ensures we always get data if it exists for the MO
        const finalScanQuery = `
            SELECT COALESCE(SUM(count_product), 0) as qty_final
            FROM final_scan
            WHERE manufacturing_order_id = $1
        `;
        const finalScan = await this.query(finalScanQuery, [moNumber]);
        const finalQty = parseInt(finalScan.rows[0]?.qty_final || 0);
        console.log(`[PostgreSQL] Final Scan: ${finalQty} products for MO ${moNumber}`);

        // Get master vendor quantity (from roll used in production)
        // Aggregate directly from master_vendor (count authenticity codes per roll)
        // Use roll_number from input_prod_auth
        // Note: roll_number in input_prod_auth is integer, but roll in master_vendor is string with padding (e.g., "000", "001")
        // So we need to match with padding: 0 -> "000", 1 -> "001", etc.
        const rollNumberStr = rollNumber !== null && rollNumber !== undefined 
            ? rollNumber.toString().padStart(3, '0') 
            : '000';
        
        const masterVendorQuery = `
            SELECT COALESCE(COUNT(*), 0) as qty_master
            FROM master_vendor mv
            WHERE mv.roll = $1
        `;
        const masterVendor = await this.query(masterVendorQuery, [rollNumberStr]);
        console.log(`[PostgreSQL] Master Vendor (roll ${rollNumber} -> "${rollNumberStr}"): ${masterVendor.rows[0]?.qty_master || 0} codes`);

        // Calculate losses
        const masterQty = parseInt(masterVendor.rows[0]?.qty_master || 0);
        const inputQty = parseInt(inputProd.rows[0]?.qty_used || 0);
        // vendorQty and finalQty already extracted above

        console.log(`[PostgreSQL] Quantities - Master: ${masterQty}, Input: ${inputQty}, Vendor: ${vendorQty}, Final: ${finalQty}`);

        // Calculate losses
        // Loss Input Production: Products produced but not scanned at vendor
        // Formula: Input Production Qty - Vendor Scan Qty
        // Example: 900 produced, 750 scanned at vendor → Loss Input Production = 150
        const lossInputProd = Math.max(0, inputQty - vendorQty);
        
        // Loss Final Scan: Products scanned at vendor but not at final scan
        // Formula: Vendor Scan Qty - Final Scan Qty
        // This shows how many products were lost between vendor scan and final scan
        // Example: 750 vendor, 700 final → Loss Final Scan = 50
        const lossFinalScan = Math.max(0, vendorQty - finalQty);
        
        // Total Loss: The actual production loss (from production to final inspection)
        // Formula: Input Production Qty - Final Scan Qty
        // This represents the real production loss - what was produced vs what reached final
        // Example: 900 produced, 700 at final → Total Loss = 200
        const totalLoss = Math.max(0, inputQty - finalQty);
        
        // Loss Percentage: Based on input quantity (what was actually produced)
        // Formula: (Total Loss / Input Qty) × 100
        // Example: 200 / 900 × 100 = 22.22%
        const lossPercentage = inputQty > 0 ? ((totalLoss / inputQty) * 100).toFixed(2) : '0.00';
        
        // Loss Vendor Scan: Not used in current calculation (set to 0)
        const lossVendorScan = 0;

        console.log(`[PostgreSQL] Losses - Vendor: ${lossVendorScan}, Input: ${lossInputProd}, Final: ${lossFinalScan}, Total: ${totalLoss}, Percentage: ${lossPercentage}%`);

        // Save to loss_tracking_result
        // Use normalizedDate as DATE type to ensure consistency
        // ON CONFLICT will update existing record if (manufacturing_order_id, production_date) already exists
        // Note: loss_tracking_result table doesn't have production_leader column, so we'll store it via JOIN in getLossTrackingResults
        const insertQuery = `
            INSERT INTO loss_tracking_result (
                manufacturing_order_id, sku_name, production_date,
                master_vendor_qty, input_prod_qty, vendor_scan_qty, final_scan_qty,
                loss_vendor_scan, loss_input_prod, loss_final_scan,
                total_loss, loss_percentage
            )
            VALUES ($1, $2, $3::date, $4, $5, $6, $7, $8, $9, $10, $11, $12)
            ON CONFLICT (manufacturing_order_id, production_date) DO UPDATE
            SET master_vendor_qty = EXCLUDED.master_vendor_qty,
                input_prod_qty = EXCLUDED.input_prod_qty,
                vendor_scan_qty = EXCLUDED.vendor_scan_qty,
                final_scan_qty = EXCLUDED.final_scan_qty,
                loss_vendor_scan = EXCLUDED.loss_vendor_scan,
                loss_input_prod = EXCLUDED.loss_input_prod,
                loss_final_scan = EXCLUDED.loss_final_scan,
                total_loss = EXCLUDED.total_loss,
                loss_percentage = EXCLUDED.loss_percentage,
                created_at = loss_tracking_result.created_at
            RETURNING *
        `;
        
        console.log(`[PostgreSQL] Saving loss tracking result for MO ${moNumber}, Date: ${normalizedDate} (as DATE type)`);
        console.log(`[PostgreSQL] Production Leader: ${productionLeader || 'NOT FOUND'}`);
        const result = await this.query(insertQuery, [
            moNumber,
            skuName,
            normalizedDate, // Will be cast to DATE type in query
            masterQty,
            inputQty,
            vendorQty,
            finalQty,
            lossVendorScan,
            lossInputProd,
            lossFinalScan,
            totalLoss,
            lossPercentage
        ]);

        if (result.rows.length > 0) {
            console.log(`[PostgreSQL] Loss tracking result ${result.rows[0].id ? 'updated' : 'inserted'} for MO ${moNumber} on ${normalizedDate}`);
        }
        return result.rows[0];
    }

    // Get loss tracking results
    async getLossTrackingResults(startDate, endDate) {
        // Use DISTINCT to prevent duplicates if there are multiple input_prod_auth records
        // Also ensure we only get one record per (manufacturing_order_id, production_date)
        // Get production_leader from input_prod_auth, with fallback to leader_scan
        // Use subquery to get the latest input_prod_auth record for each MO
        const query = `
            SELECT DISTINCT ON (ltr.manufacturing_order_id, ltr.production_date)
                ltr.*,
                COALESCE(ipa.production_leader, ipa.leader_scan, '') as production_leader,
                ipa.authenticity_first_scanned,
                ipa.authenticity_last_scanned
            FROM loss_tracking_result ltr
            LEFT JOIN LATERAL (
                SELECT production_leader, leader_scan, authenticity_first_scanned, authenticity_last_scanned
                FROM input_prod_auth
                WHERE manufacture_order_id = ltr.manufacturing_order_id
                ORDER BY first_scanned_at DESC
                LIMIT 1
            ) ipa ON true
            WHERE ltr.production_date BETWEEN $1::date AND $2::date
            ORDER BY ltr.manufacturing_order_id, ltr.production_date, ltr.id DESC
        `;
        const result = await this.query(query, [startDate, endDate]);
        console.log(`[PostgreSQL] Retrieved ${result.rows.length} loss tracking results for period ${startDate} to ${endDate}`);
        
        // Log sample data for debugging
        if (result.rows.length > 0) {
            const sample = result.rows[0];
            console.log(`[PostgreSQL] Sample result: MO=${sample.manufacturing_order_id}, Leader=${sample.production_leader}, VendorQty=${sample.vendor_scan_qty}, FinalQty=${sample.final_scan_qty}`);
        }
        
        return result.rows;
    }

    // Trace authenticity number by MO and authenticity
    async traceAuthenticity(moNumber, authenticityNumber, startDate, endDate) {
        const authNum = parseInt(authenticityNumber);
        let query = '';
        let params = [];
        
        // If MO number is provided, filter by MO; otherwise search all
        if (moNumber && moNumber.trim() !== '') {
            query = `
                SELECT 
                    'master_vendor' as source,
                    roll,
                    authenticity_code::text as authenticity_label,
                    marketing_code,
                    tanggal_kirim,
                    nama_vendor,
                    created_at
                FROM master_vendor
                WHERE authenticity_code = $1
                AND DATE(created_at) BETWEEN $2 AND $3
                
                UNION ALL
                
                SELECT 
                    'input_prod' as source,
                    roll_number::text as roll,
                    authenticity_first_scanned::text || '-' || authenticity_last_scanned::text as authenticity_label,
                    sku_name as marketing_code,
                    DATE(first_scanned_at) as tanggal_kirim,
                    manufacture_order_id as nama_vendor,
                    first_scanned_at as created_at
                FROM input_prod_auth
                WHERE manufacture_order_id = $4
                AND $1 BETWEEN authenticity_first_scanned AND authenticity_last_scanned
                AND DATE(first_scanned_at) BETWEEN $2 AND $3
                
                UNION ALL
                
                SELECT 
                    'vendor_scan' as source,
                    NULL as roll,
                    authenticity_label,
                    status as marketing_code,
                    DATE(scanned_at) as tanggal_kirim,
                    manufacturing_order_id as nama_vendor,
                    scanned_at as created_at
                FROM vendor_scan
                WHERE manufacturing_order_id = $4
                AND authenticity_label::text = $1::text
                AND DATE(scanned_at) BETWEEN $2 AND $3
                
                ORDER BY created_at DESC
            `;
            params = [authNum, startDate, endDate, moNumber];
        } else {
            // Search all MOs if MO number not provided
            query = `
                SELECT 
                    'master_vendor' as source,
                    roll,
                    authenticity_code::text as authenticity_label,
                    marketing_code,
                    tanggal_kirim,
                    nama_vendor,
                    created_at
                FROM master_vendor
                WHERE authenticity_code = $1
                AND DATE(created_at) BETWEEN $2 AND $3
                
                UNION ALL
                
                SELECT 
                    'input_prod' as source,
                    roll_number::text as roll,
                    authenticity_first_scanned::text || '-' || authenticity_last_scanned::text as authenticity_label,
                    sku_name as marketing_code,
                    DATE(first_scanned_at) as tanggal_kirim,
                    manufacture_order_id as nama_vendor,
                    first_scanned_at as created_at
                FROM input_prod_auth
                WHERE $1 BETWEEN authenticity_first_scanned AND authenticity_last_scanned
                AND DATE(first_scanned_at) BETWEEN $2 AND $3
                
                UNION ALL
                
                SELECT 
                    'vendor_scan' as source,
                    NULL as roll,
                    authenticity_label,
                    status as marketing_code,
                    DATE(scanned_at) as tanggal_kirim,
                    manufacturing_order_id as nama_vendor,
                    scanned_at as created_at
                FROM vendor_scan
                WHERE authenticity_label::text = $1::text
                AND DATE(scanned_at) BETWEEN $2 AND $3
                
                ORDER BY created_at DESC
            `;
            params = [authNum, startDate, endDate];
        }
        
        const result = await this.query(query, params);
        return result.rows;
    }

    // Get MO list for a specific date
    async getMOListByDate(productionDate) {
        const query = `
            SELECT DISTINCT
                s.mo_number,
                s.sku_name,
                s.production_leader,
                s.created_at as start_time,
                e.created_at as end_time
            FROM production_start s
            LEFT JOIN production_end e ON s.mo_number = e.mo_number AND s.roll_number = e.roll_number
            WHERE DATE(s.created_at) = $1
            ORDER BY s.mo_number
        `;
        const result = await this.query(query, [productionDate]);
        return result.rows;
    }

    // Get master vendor data
    async getMasterVendor(limit = 100, offset = 0) {
        const query = `
            SELECT 
                id, roll, authenticity_code, marketing_code, 
                tanggal_kirim, nama_vendor, created_at
            FROM master_vendor
            ORDER BY created_at DESC, roll ASC, authenticity_code ASC
            LIMIT $1 OFFSET $2
        `;
        const result = await this.query(query, [limit, offset]);
        return result.rows;
    }

    // Get master vendor auth data (aggregated from master_vendor)
    async getMasterVendorAuth(limit = 100, offset = 0) {
        const query = `
            SELECT 
                MIN(id) as id,
                roll,
                COUNT(*) as authenticity,
                MAX(marketing_code) as marketing_code,
                MAX(tanggal_kirim) as tanggal_kirim,
                MAX(nama_vendor) as nama_vendor,
                MAX(created_at) as created_at
            FROM master_vendor
            GROUP BY roll
            ORDER BY created_at DESC, roll ASC
            LIMIT $1 OFFSET $2
        `;
        const result = await this.query(query, [limit, offset]);
        return result.rows;
    }

    // Get input production auth data
    async getInputProdAuth(startDate = null, endDate = null, limit = 100, offset = 0) {
        let query = `
            SELECT 
                id, manufacture_order_id, sku_name, 
                authenticity_first_scanned, authenticity_last_scanned,
                first_scanned_at, last_scanned_at,
                production_leader, leader_scan, roll_number, created_at
            FROM input_prod_auth
        `;
        const params = [];
        
        if (startDate && endDate) {
            // Use timezone-aware date extraction for filtering
            query += ` WHERE DATE(first_scanned_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') BETWEEN $1::date AND $2::date`;
            params.push(startDate, endDate);
            query += ` ORDER BY first_scanned_at DESC LIMIT $3 OFFSET $4`;
            params.push(limit, offset);
        } else {
            query += ` ORDER BY first_scanned_at DESC LIMIT $1 OFFSET $2`;
            params.push(limit, offset);
        }
        
        try {
            const result = await this.query(query, params);
            console.log(`[PostgreSQL] getInputProdAuth returned ${result.rows.length} rows`);
            return result.rows || [];
        } catch (error) {
            console.error('[PostgreSQL] Error in getInputProdAuth:', error);
            throw error;
        }
    }

    // Get vendor scan data
    async getVendorScanData(startDate = null, endDate = null, limit = 100, offset = 0) {
        let query = `
            SELECT 
                id, manufacturing_order_id, authenticity_label, 
                status, scanned_at, created_at
            FROM vendor_scan
        `;
        const params = [];
        
        if (startDate && endDate) {
            query += ` WHERE DATE(scanned_at) BETWEEN $1 AND $2`;
            params.push(startDate, endDate);
            query += ` ORDER BY scanned_at DESC LIMIT $3 OFFSET $4`;
            params.push(limit, offset);
        } else {
            query += ` ORDER BY scanned_at DESC LIMIT $1 OFFSET $2`;
            params.push(limit, offset);
        }
        
        const result = await this.query(query, params);
        return result.rows;
    }

    // Get final scan data
    async getFinalScanData(startDate = null, endDate = null, limit = 100, offset = 0) {
        let query = `
            SELECT 
                id, manufacturing_order_id, sku_name, 
                count_product, scanned_at, created_at
            FROM final_scan
        `;
        const params = [];
        
        if (startDate && endDate) {
            query += ` WHERE DATE(scanned_at) BETWEEN $1 AND $2`;
            params.push(startDate, endDate);
            query += ` ORDER BY scanned_at DESC LIMIT $3 OFFSET $4`;
            params.push(limit, offset);
        } else {
            query += ` ORDER BY scanned_at DESC LIMIT $1 OFFSET $2`;
            params.push(limit, offset);
        }
        
        const result = await this.query(query, params);
        return result.rows;
    }

    close() {
        if (this.pool) {
            return this.pool.end();
        }
    }
}

module.exports = new PostgreSQL();

