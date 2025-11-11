const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const cron = require('node-cron');
const database = require('./database');
const postgresql = require('./postgresql');
const mqttClient = require('./mqttClient');
const config = require('./config');
const WarehouseMOService = require('./services/warehouseMOService');
const MOSyncService = require('./services/moSyncService');
const APIIntegrationService = require('./services/apiIntegrationService');

const app = express();

// Determine which database to use
let db = null;
const usePostgreSQL = config.database.primary === 'postgresql';

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Initialize services
const moSyncService = new MOSyncService();
const apiIntegrationService = new APIIntegrationService();

// Initialize database and MQTT
async function initialize() {
    try {
        if (usePostgreSQL) {
            try {
                await postgresql.connect();
                db = postgresql;
                console.log('PostgreSQL database initialized');
            } catch (pgError) {
                console.warn('PostgreSQL connection failed, falling back to SQLite:', pgError.message);
                await database.connect();
                db = database;
                console.log('SQLite database initialized (fallback)');
            }
        } else {
            await database.connect();
            db = database;
            console.log('SQLite database initialized');
        }
        
        try {
            await mqttClient.connect();
            console.log('MQTT client initialized');
        } catch (mqttError) {
            console.warn('MQTT connection failed, continuing without MQTT:', mqttError.message);
            console.warn('Data will still be saved to database but not sent via MQTT');
        }

        // Initial MO sync
        try {
            await moSyncService.syncMOs();
            console.log('Initial MO sync completed');
        } catch (error) {
            console.warn('Initial MO sync failed:', error.message);
        }

        // Start scheduled MO sync (every 10 minutes)
        cron.schedule('*/10 * * * *', async () => {
            console.log('[Scheduler] Running MO sync...');
            await moSyncService.syncMOs();
        });
        console.log('MO sync scheduler started (every 10 minutes)');
    } catch (error) {
        console.error('Initialization error:', error);
        process.exit(1);
    }
}

// API Routes

// Get MO List (3 days window)
app.get('/api/mo/list', async (req, res) => {
    try {
        const moList = await database.getMOList3Days();
        res.json({
            success: true,
            data: moList,
            total: moList.length
        });
    } catch (error) {
        console.error('Error getting MO list:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Get Ongoing MOs
app.get('/api/mo/ongoing', async (req, res) => {
    try {
        const ongoingMOs = await database.getOngoingMOs();
        res.json({
            success: true,
            data: ongoingMOs,
            total: ongoingMOs.length
        });
    } catch (error) {
        console.error('Error getting ongoing MOs:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Manual MO Sync
app.post('/api/mo/sync', async (req, res) => {
    try {
        const result = await moSyncService.syncMOs();
        res.json({
            success: result.success,
            message: result.success ? 'MO sync completed' : 'MO sync failed',
            data: result
        });
    } catch (error) {
        console.error('Error in MO sync:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Get Warehouse Inputs
app.get('/api/warehouse/inputs', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 100;
        const inputs = await database.getWarehouseInputs(limit);
        
        res.json({
            success: true,
            data: inputs,
            total: inputs.length
        });
    } catch (error) {
        console.error('Error getting warehouse inputs:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Warehouse Input
app.post('/api/warehouse/input', async (req, res) => {
    try {
        const { mo_number, roll_number, authenticity_number } = req.body;

        if (!mo_number || !roll_number || !authenticity_number) {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields: mo_number, roll_number, authenticity_number'
            });
        }

        const inputData = {
            mo_number,
            roll_number,
            authenticity_number
        };

        const dbResult = await database.insertWarehouseInput(inputData);

        res.json({
            success: true,
            message: 'Warehouse input saved successfully',
            data: dbResult
        });
    } catch (error) {
        console.error('Error in warehouse input:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Get Production Instances
app.get('/api/production/instances', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 100;
        const moNumber = req.query.mo_number || null;

        let instances;
        if (moNumber) {
            instances = await database.getProductionInstancesByMO(moNumber);
        } else {
            instances = await database.getProductionInstances(limit);
        }

        res.json({
            success: true,
            data: instances,
            total: instances.length
        });
    } catch (error) {
        console.error('Error getting production instances:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Start Production
app.post('/api/production/start', async (req, res) => {
    try {
        const { production_leader, mo_number, sku_name, authenticity_first, quantity_target, production_line } = req.body;

        // Validation
        if (!production_leader || !mo_number || !sku_name || !authenticity_first) {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields: production_leader, mo_number, sku_name, authenticity_first'
            });
        }

        const data = {
            production_leader,
            mo_number,
            sku_name,
            authenticity_first,
            roll_number: 1, // Locked at 1 for start production
            quantity_target: quantity_target || null,
            production_line: production_line || null
        };

        // Save to database
        const dbResult = await db.insertStartProduction(data);

        // Create production instance
        try {
            await database.insertProductionInstance({
                instance_type: 'start',
                mo_number: data.mo_number,
                sku_name: data.sku_name,
                production_leader: data.production_leader,
                authenticity_first: data.authenticity_first,
                roll_number: data.roll_number,
                quantity_target: data.quantity_target,
                production_line: data.production_line
            });
        } catch (instError) {
            console.warn('Error creating production instance:', instError.message);
        }

        // Update MO status to on-going
        try {
            await database.updateMOStatus(mo_number, 'on-going');
        } catch (statusError) {
            console.warn('Error updating MO status:', statusError.message);
        }

        // Send via MQTT
        let mqttSent = false;
        try {
            await mqttClient.publishStartProduction(data);
            mqttSent = true;
        } catch (mqttError) {
            console.error('MQTT publish failed:', mqttError.message);
        }

        // Send to external API
        let apiSent = false;
        try {
            const apiResult = await apiIntegrationService.sendStartProduction(data);
            apiSent = apiResult.success;
        } catch (apiError) {
            console.error('External API send failed:', apiError.message);
        }

        res.json({
            success: true,
            message: 'Production start data saved successfully',
            data: dbResult,
            mqtt_sent: mqttSent,
            api_sent: apiSent
        });
    } catch (error) {
        console.error('Error in start production:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// End Production
app.post('/api/production/end', async (req, res) => {
    try {
        const { production_leader, mo_number, sku_name, authenticity_last, roll_number } = req.body;

        // Validation
        if (!mo_number || !authenticity_last) {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields: mo_number, authenticity_last'
            });
        }

        // Get MO info from cache if sku_name not provided
        let finalSkuName = sku_name;
        let productionLine = null;
        if (!finalSkuName) {
            const moList = await database.getMOList3Days();
            const moInfo = moList.find(mo => mo.mo_number === mo_number);
            if (moInfo) {
                finalSkuName = moInfo.sku_name;
                productionLine = moInfo.production_line;
            }
        }

        const data = {
            production_leader: production_leader || 'System',
            mo_number,
            sku_name: finalSkuName || mo_number,
            authenticity_last,
            roll_number: roll_number ? parseInt(roll_number) : null
        };

        // Save to database
        const dbResult = await db.insertEndProduction(data);

        // Create production instance
        try {
            await database.insertProductionInstance({
                instance_type: 'end',
                mo_number: data.mo_number,
                sku_name: data.sku_name,
                production_leader: data.production_leader,
                authenticity_last: data.authenticity_last,
                roll_number: data.roll_number,
                production_line: productionLine
            });
        } catch (instError) {
            console.warn('Error creating production instance:', instError.message);
        }

        // Update MO status to finished
        try {
            await database.updateMOStatus(mo_number, 'finished');
        } catch (statusError) {
            console.warn('Error updating MO status:', statusError.message);
        }

        // Generate input_prod_auth for the production date (if PostgreSQL is used)
        if (usePostgreSQL && db.generateInputProdAuth) {
            try {
                // Get the production start date to generate input_prod_auth
                // Use timezone-aware date extraction
                const startResult = await db.query(
                    `SELECT DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') as prod_date 
                     FROM production_start 
                     WHERE mo_number = $1 AND roll_number = $2 
                     LIMIT 1`,
                    [data.mo_number, data.roll_number]
                );
                if (startResult.rows.length > 0) {
                    const prodDate = startResult.rows[0].prod_date;
                    // Normalize date to YYYY-MM-DD format
                    const normalizedDate = prodDate instanceof Date
                        ? prodDate.toISOString().split('T')[0]
                        : (typeof prodDate === 'string' ? prodDate.split('T')[0] : prodDate);
                    await db.generateInputProdAuth(normalizedDate);
                    console.log(`[API] Generated input_prod_auth for date: ${normalizedDate}`);
                }
            } catch (genError) {
                console.warn('[API] Failed to generate input_prod_auth:', genError.message);
                // Don't fail the request if generation fails
            }
        }

        // Send via MQTT
        let mqttSent = false;
        try {
            await mqttClient.publishEndProduction(data);
            mqttSent = true;
        } catch (mqttError) {
            console.error('MQTT publish failed:', mqttError.message);
        }

        // Send to external API
        let apiSent = false;
        try {
            const apiResult = await apiIntegrationService.sendEndProduction(data);
            apiSent = apiResult.success;
        } catch (apiError) {
            console.error('External API send failed:', apiError.message);
        }

        res.json({
            success: true,
            message: 'Production end data saved successfully',
            data: dbResult,
            mqtt_sent: mqttSent,
            api_sent: apiSent
        });
    } catch (error) {
        console.error('Error in end production:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Get completed productions for changeover
app.get('/api/production/completed', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 50;
        const productions = await db.getCompletedProductions(limit);
        
        res.json({
            success: true,
            data: productions
        });
    } catch (error) {
        console.error('Error getting completed productions:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Get last authenticity code for a MO number
app.get('/api/production/last-authenticity/:moNumber', async (req, res) => {
    try {
        const { moNumber } = req.params;
        const lastAuth = await db.getLastAuthenticityCode(moNumber);
        
        if (!lastAuth) {
            return res.status(404).json({
                success: false,
                error: 'No production found for this MO number'
            });
        }

        // Get all rolls used
        const rolls = await db.getRollsUsedForMO(moNumber);
        
        // Handle both completed (authenticity_last) and active (authenticity_code) productions
        const authenticityCode = lastAuth.authenticity_last || lastAuth.authenticity_code;
        
        res.json({
            success: true,
            data: {
                last_authenticity_code: authenticityCode,
                last_roll_number: lastAuth.roll_number,
                all_rolls_used: rolls
            }
        });
    } catch (error) {
        console.error('Error getting last authenticity code:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Changeover - Optimized version
app.post('/api/production/changeover', async (req, res) => {
    try {
        const { 
            previous_mo_number, 
            new_mo_number, 
            new_sku_name, 
            authenticity_initial, 
            roll_number,
            production_leader,
            quantity_target,
            production_line
        } = req.body;

        // Validation
        if (!previous_mo_number || !new_mo_number || !authenticity_initial) {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields: previous_mo_number, new_mo_number, authenticity_initial'
            });
        }

        // Get previous MO info from cache
        let previousSkuName = null;
        let previousProductionLine = null;
        const moList = await database.getMOList3Days();
        const previousMO = moList.find(mo => mo.mo_number === previous_mo_number);
        if (previousMO) {
            previousSkuName = previousMO.sku_name;
            previousProductionLine = previousMO.production_line;
        }

        // Get new MO info from cache if sku_name not provided
        let finalNewSkuName = new_sku_name;
        let finalQuantityTarget = quantity_target;
        let finalProductionLine = production_line;
        const newMO = moList.find(mo => mo.mo_number === new_mo_number);
        if (newMO) {
            if (!finalNewSkuName) finalNewSkuName = newMO.sku_name;
            if (!finalQuantityTarget) finalQuantityTarget = newMO.quantity_target;
            if (!finalProductionLine) finalProductionLine = newMO.production_line;
        }

        const data = {
            previous_mo_number,
            new_mo_number,
            previous_sku_name: previousSkuName,
            new_sku_name: finalNewSkuName || new_mo_number,
            authenticity_initial,
            roll_number: roll_number ? parseInt(roll_number) : 1,
            production_leader: production_leader || null,
            quantity_target: finalQuantityTarget,
            production_line: finalProductionLine
        };

        // Save to database
        const dbResult = await db.insertChangeover(data);

        // Create production instance
        try {
            await database.insertProductionInstance({
                instance_type: 'changeover',
                mo_number: data.new_mo_number,
                sku_name: data.new_sku_name,
                production_leader: data.production_leader,
                authenticity_initial: data.authenticity_initial,
                roll_number: data.roll_number,
                quantity_target: data.quantity_target,
                previous_mo_number: data.previous_mo_number,
                previous_sku_name: data.previous_sku_name,
                production_line: data.production_line
            });
        } catch (instError) {
            console.warn('Error creating production instance:', instError.message);
        }

        // Also create a new start production record with the changeover data
        const startProductionData = {
            production_leader: production_leader || 'System',
            mo_number: new_mo_number,
            sku_name: finalNewSkuName || new_mo_number,
            authenticity_first: authenticity_initial,
            roll_number: data.roll_number
        };
        
        try {
            await db.insertStartProduction(startProductionData);
        } catch (startError) {
            console.warn('Could not create start production record:', startError.message);
        }

        // Update MO statuses
        try {
            await database.updateMOStatus(previous_mo_number, 'finished');
            await database.updateMOStatus(new_mo_number, 'on-going');
        } catch (statusError) {
            console.warn('Error updating MO statuses:', statusError.message);
        }

        // Generate input_prod_auth for the production date (if PostgreSQL is used)
        // Note: Changeover doesn't complete a production, so we generate for the previous MO's date
        if (usePostgreSQL && db.generateInputProdAuth) {
            try {
                // Get the previous MO's start date to generate input_prod_auth
                // Use timezone-aware date extraction
                const startResult = await db.query(
                    `SELECT DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') as prod_date 
                     FROM production_start 
                     WHERE mo_number = $1 
                     LIMIT 1`,
                    [previous_mo_number]
                );
                if (startResult.rows.length > 0) {
                    const prodDate = startResult.rows[0].prod_date;
                    // Normalize date to YYYY-MM-DD format
                    const normalizedDate = prodDate instanceof Date
                        ? prodDate.toISOString().split('T')[0]
                        : (typeof prodDate === 'string' ? prodDate.split('T')[0] : prodDate);
                    await db.generateInputProdAuth(normalizedDate);
                    console.log(`[API] Generated input_prod_auth for previous MO date: ${normalizedDate}`);
                }
            } catch (genError) {
                console.warn('[API] Failed to generate input_prod_auth after changeover:', genError.message);
                // Don't fail the request if generation fails
            }
        }

        // Send via MQTT
        let mqttSent = false;
        try {
            await mqttClient.publishChangeover(data);
            mqttSent = true;
        } catch (mqttError) {
            console.error('MQTT publish failed:', mqttError.message);
        }

        // Send to external API
        let apiSent = false;
        try {
            const apiResult = await apiIntegrationService.sendChangeover(data);
            apiSent = apiResult.success;
        } catch (apiError) {
            console.error('External API send failed:', apiError.message);
        }

        res.json({
            success: true,
            message: 'Changeover completed successfully. New production started.',
            data: {
                changeover: dbResult,
                new_production: {
                    mo_number: new_mo_number,
                    sku_name: finalNewSkuName,
                    authenticity_first: authenticity_initial,
                    roll_number: data.roll_number
                },
                previous_production: {
                    mo_number: previous_mo_number,
                    sku_name: previousSkuName
                }
            },
            mqtt_sent: mqttSent,
            api_sent: apiSent
        });
    } catch (error) {
        console.error('Error in changeover:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Get History by Date (grouped by day) - MUST BE BEFORE /api/history/:type
app.get('/api/history/by-date', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 30;
        
        if (isNaN(limit) || limit < 1) {
            return res.status(400).json({
                success: false,
                error: 'Invalid limit parameter. Must be a positive number.'
            });
        }
        
        console.log(`[API] Getting history by date with limit: ${limit}`);
        const history = await db.getHistoryByDate(limit);
        console.log(`[API] History retrieved: ${history ? history.length : 0} days`);
        
        res.json({
            success: true,
            data: history || []
        });
    } catch (error) {
        console.error('[API] Error getting history by date:', error);
        console.error('[API] Error stack:', error.stack);
        res.status(500).json({
            success: false,
            error: error.message || 'Internal server error',
            details: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
});

// Get History Detail by Date
app.get('/api/history/detail/:date', async (req, res) => {
    try {
        const { date } = req.params;
        
        // Validate date format (YYYY-MM-DD)
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid date format. Must be YYYY-MM-DD'
            });
        }
        
        console.log(`[API] Getting history detail for date: ${date}`);
        const detail = await db.getHistoryDetailByDate(date);
        
        res.json({
            success: true,
            data: detail
        });
    } catch (error) {
        console.error('[API] Error getting history detail:', error);
        res.status(500).json({
            success: false,
            error: error.message || 'Internal server error'
        });
    }
});

// Get History by Type - MUST BE AFTER /api/history/by-date
app.get('/api/history/:type', async (req, res) => {
    try {
        const { type } = req.params;
        const limit = parseInt(req.query.limit) || 50;

        if (!['start', 'end', 'changeover'].includes(type)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid type. Must be: start, end, or changeover'
            });
        }

        // For SQLite only - PostgreSQL uses getHistoryByDate
        let history = [];
        if (!usePostgreSQL && database.getHistory) {
            history = await database.getHistory(type, limit);
        } else {
            // For PostgreSQL, get all history and filter by type
            const allHistory = await db.getHistoryByDate(limit);
            history = allHistory.map(day => ({
                date: day.date,
                [type]: day[type] || []
            }));
        }
        res.json({
            success: true,
            data: history
        });
    } catch (error) {
        console.error('Error getting history:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Analysis API Endpoints
app.get('/api/analysis/production', async (req, res) => {
    try {
        const startDate = req.query.start_date || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        const endDate = req.query.end_date || new Date().toISOString().split('T')[0];

        if (!usePostgreSQL || !db.getProductionAnalysis) {
            return res.status(503).json({
                success: false,
                error: 'Analysis features require PostgreSQL database'
            });
        }

        const analysis = await db.getProductionAnalysis(startDate, endDate);
        res.json({
            success: true,
            data: analysis,
            period: { start_date: startDate, end_date: endDate }
        });
    } catch (error) {
        console.error('Error in production analysis:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

app.get('/api/analysis/oee', async (req, res) => {
    try {
        const startDate = req.query.start_date || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        const endDate = req.query.end_date || new Date().toISOString().split('T')[0];

        if (!usePostgreSQL || !db.getOEEAnalysis) {
            return res.status(503).json({
                success: false,
                error: 'Analysis features require PostgreSQL database'
            });
        }

        const oeeData = await db.getOEEAnalysis(startDate, endDate);
        res.json({
            success: true,
            data: oeeData,
            period: { start_date: startDate, end_date: endDate }
        });
    } catch (error) {
        console.error('Error in OEE analysis:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

app.get('/api/analysis/leaders', async (req, res) => {
    try {
        const startDate = req.query.start_date || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        const endDate = req.query.end_date || new Date().toISOString().split('T')[0];

        if (!usePostgreSQL || !db.getLeaderPerformance) {
            return res.status(503).json({
                success: false,
                error: 'Analysis features require PostgreSQL database'
            });
        }

        const leaders = await db.getLeaderPerformance(startDate, endDate);
        res.json({
            success: true,
            data: leaders,
            period: { start_date: startDate, end_date: endDate }
        });
    } catch (error) {
        console.error('Error in leader performance:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

app.get('/api/analysis/sku', async (req, res) => {
    try {
        const startDate = req.query.start_date || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        const endDate = req.query.end_date || new Date().toISOString().split('T')[0];

        if (!usePostgreSQL || !db.getSKUPerformance) {
            return res.status(503).json({
                success: false,
                error: 'Analysis features require PostgreSQL database'
            });
        }

        const skuData = await db.getSKUPerformance(startDate, endDate);
        res.json({
            success: true,
            data: skuData,
            period: { start_date: startDate, end_date: endDate }
        });
    } catch (error) {
        console.error('Error in SKU performance:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

app.get('/api/analysis/efficiency', async (req, res) => {
    try {
        const startDate = req.query.start_date || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        const endDate = req.query.end_date || new Date().toISOString().split('T')[0];

        if (!usePostgreSQL || !db.getEfficiencyMetrics) {
            return res.status(503).json({
                success: false,
                error: 'Analysis features require PostgreSQL database'
            });
        }

        const efficiency = await db.getEfficiencyMetrics(startDate, endDate);
        res.json({
            success: true,
            data: efficiency,
            period: { start_date: startDate, end_date: endDate }
        });
    } catch (error) {
        console.error('Error in efficiency metrics:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Loss Tracking API Endpoints
app.post('/api/loss-tracking/sync-master-vendor', async (req, res) => {
    try {
        if (!usePostgreSQL || !db.syncMasterVendorAuth) {
            return res.status(503).json({
                success: false,
                error: 'Loss tracking features require PostgreSQL database'
            });
        }

        const result = await db.syncMasterVendorAuth();
        res.json({
            success: true,
            message: 'Master vendor data synced successfully',
            data: result
        });
    } catch (error) {
        console.error('Error syncing master vendor:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

app.post('/api/loss-tracking/generate-input-prod', async (req, res) => {
    try {
        const { production_date } = req.body;
        
        if (!production_date) {
            return res.status(400).json({
                success: false,
                error: 'production_date is required (YYYY-MM-DD)'
            });
        }

        if (!usePostgreSQL || !db.generateInputProdAuth) {
            return res.status(503).json({
                success: false,
                error: 'Loss tracking features require PostgreSQL database'
            });
        }

        const result = await db.generateInputProdAuth(production_date);
        res.json({
            success: true,
            message: 'Input production auth generated successfully',
            data: result
        });
    } catch (error) {
        console.error('Error generating input prod auth:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

app.post('/api/loss-tracking/calculate', async (req, res) => {
    try {
        const { mo_number, production_date } = req.body;
        
        console.log(`[API] Calculate loss tracking - MO: ${mo_number}, Date: ${production_date}`);
        
        if (!mo_number || !production_date) {
            return res.status(400).json({
                success: false,
                error: 'mo_number and production_date are required'
            });
        }

        if (!usePostgreSQL || !db.calculateLossTracking) {
            return res.status(503).json({
                success: false,
                error: 'Loss tracking features require PostgreSQL database'
            });
        }

        // First generate input_prod_auth if not exists
        try {
            console.log(`[API] Generating input_prod_auth for date: ${production_date}`);
            const genResult = await db.generateInputProdAuth(production_date);
            console.log(`[API] Generated ${genResult.generated || 0} input_prod_auth records`);
        } catch (genError) {
            console.warn(`[API] Warning: Failed to generate input_prod_auth: ${genError.message}`);
            // Continue anyway, might already exist
        }
        
        // Then calculate loss tracking
        const result = await db.calculateLossTracking(mo_number, production_date);
        console.log(`[API] Loss tracking calculated successfully for MO ${mo_number}`);
        
        res.json({
            success: true,
            message: 'Loss tracking calculated successfully',
            data: result
        });
    } catch (error) {
        console.error('[API] Error calculating loss tracking:', error);
        console.error('[API] Error stack:', error.stack);
        res.status(500).json({
            success: false,
            error: error.message || 'Internal server error',
            details: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
});

app.get('/api/loss-tracking/results', async (req, res) => {
    try {
        const startDate = req.query.start_date || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        const endDate = req.query.end_date || new Date().toISOString().split('T')[0];

        if (!usePostgreSQL || !db.getLossTrackingResults) {
            return res.status(503).json({
                success: false,
                error: 'Loss tracking features require PostgreSQL database'
            });
        }

        const results = await db.getLossTrackingResults(startDate, endDate);
        res.json({
            success: true,
            data: results,
            period: { start_date: startDate, end_date: endDate }
        });
    } catch (error) {
        console.error('Error getting loss tracking results:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

app.get('/api/loss-tracking/trace', async (req, res) => {
    try {
        const moNumber = req.query.mo_number || null;
        const authenticity = req.query.authenticity || req.query.authenticity_number || null;
        const startDate = req.query.start_date || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        const endDate = req.query.end_date || new Date().toISOString().split('T')[0];

        console.log(`[API] Trace authenticity - MO: ${moNumber}, Authenticity: ${authenticity}, Period: ${startDate} to ${endDate}`);

        if (!authenticity) {
            return res.status(400).json({
                success: false,
                error: 'authenticity parameter is required'
            });
        }

        if (!usePostgreSQL || !db.traceAuthenticity) {
            return res.status(503).json({
                success: false,
                error: 'Loss tracking features require PostgreSQL database'
            });
        }

        const trace = await db.traceAuthenticity(moNumber, authenticity, startDate, endDate);
        console.log(`[API] Trace result: ${trace.length} records found`);
        
        res.json({
            success: true,
            data: trace,
            mo_number: moNumber,
            authenticity: authenticity,
            period: { start_date: startDate, end_date: endDate }
        });
    } catch (error) {
        console.error('[API] Error tracing authenticity:', error);
        console.error('[API] Error stack:', error.stack);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Get Master Vendor Data
app.get('/api/data/master-vendor', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 100;
        const offset = parseInt(req.query.offset) || 0;

        if (!usePostgreSQL || !db.getMasterVendor) {
            return res.status(503).json({
                success: false,
                error: 'This feature requires PostgreSQL database'
            });
        }

        const data = await db.getMasterVendor(limit, offset);
        res.json({
            success: true,
            data: data
        });
    } catch (error) {
        console.error('Error getting master vendor:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Get Master Vendor Auth Data
app.get('/api/data/master-vendor-auth', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 100;
        const offset = parseInt(req.query.offset) || 0;

        if (!usePostgreSQL || !db.getMasterVendorAuth) {
            return res.status(503).json({
                success: false,
                error: 'This feature requires PostgreSQL database'
            });
        }

        const data = await db.getMasterVendorAuth(limit, offset);
        res.json({
            success: true,
            data: data
        });
    } catch (error) {
        console.error('Error getting master vendor auth:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Get Input Production Auth Data
app.get('/api/data/input-prod-auth', async (req, res) => {
    try {
        const startDate = req.query.start_date || null;
        const endDate = req.query.end_date || null;
        const limit = parseInt(req.query.limit) || 100;
        const offset = parseInt(req.query.offset) || 0;

        console.log(`[API] GET /api/data/input-prod-auth - startDate: ${startDate}, endDate: ${endDate}, limit: ${limit}, offset: ${offset}`);

        if (!usePostgreSQL || !db.getInputProdAuth) {
            console.error('[API] PostgreSQL not available or getInputProdAuth method not found');
            return res.status(503).json({
                success: false,
                error: 'This feature requires PostgreSQL database'
            });
        }

        const data = await db.getInputProdAuth(startDate, endDate, limit, offset);
        console.log(`[API] Retrieved ${data.length} records from input_prod_auth`);
        
        res.json({
            success: true,
            data: data || []
        });
    } catch (error) {
        console.error('[API] Error getting input prod auth:', error);
        console.error('[API] Error stack:', error.stack);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Get Vendor Scan Data
app.get('/api/data/vendor-scan', async (req, res) => {
    try {
        const startDate = req.query.start_date || null;
        const endDate = req.query.end_date || null;
        const limit = parseInt(req.query.limit) || 100;
        const offset = parseInt(req.query.offset) || 0;

        if (!usePostgreSQL || !db.getVendorScanData) {
            return res.status(503).json({
                success: false,
                error: 'This feature requires PostgreSQL database'
            });
        }

        const data = await db.getVendorScanData(startDate, endDate, limit, offset);
        res.json({
            success: true,
            data: data
        });
    } catch (error) {
        console.error('Error getting vendor scan:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Get Final Scan Data
app.get('/api/data/final-scan', async (req, res) => {
    try {
        const startDate = req.query.start_date || null;
        const endDate = req.query.end_date || null;
        const limit = parseInt(req.query.limit) || 100;
        const offset = parseInt(req.query.offset) || 0;

        if (!usePostgreSQL || !db.getFinalScanData) {
            return res.status(503).json({
                success: false,
                error: 'This feature requires PostgreSQL database'
            });
        }

        const data = await db.getFinalScanData(startDate, endDate, limit, offset);
        res.json({
            success: true,
            data: data
        });
    } catch (error) {
        console.error('Error getting final scan:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

app.get('/api/loss-tracking/mo-list/:date', async (req, res) => {
    try {
        const { date } = req.params;

        if (!usePostgreSQL || !db.getMOListByDate) {
            return res.status(503).json({
                success: false,
                error: 'Loss tracking features require PostgreSQL database'
            });
        }

        const moList = await db.getMOListByDate(date);
        res.json({
            success: true,
            data: moList,
            date: date
        });
    } catch (error) {
        console.error('Error getting MO list:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Warehouse MO API Endpoints
const warehouseMOService = new WarehouseMOService();

// Get MO List from Warehouse API
app.get('/api/warehouse/mo-list', async (req, res) => {
    try {
        const deliveryDate = req.query.date || null;
        
        const result = await warehouseMOService.getMOListByDate(deliveryDate);
        
        res.json(result);
    } catch (error) {
        console.error('Error getting MO list from warehouse:', error);
        res.status(500).json({
            success: false,
            error: error.message || 'Failed to get MO list from warehouse'
        });
    }
});

// Get All MO List (from Warehouse and/or Odoo)
app.get('/api/warehouse/mo-list-all', async (req, res) => {
    try {
        const { getAllMOList } = require('./scripts/get_mo_list');
        const date = req.query.date || null;
        const days = parseInt(req.query.days) || 30;
        const source = req.query.source || 'all'; // 'warehouse', 'odoo', 'all'
        
        const moList = await getAllMOList({
            date,
            days,
            source,
            outputFormat: 'json'
        });
        
        res.json({
            success: true,
            data: moList,
            total: moList.length,
            source: source
        });
    } catch (error) {
        console.error('Error getting all MO list:', error);
        res.status(500).json({
            success: false,
            error: error.message || 'Failed to get MO list'
        });
    }
});

// Get MO Details by MO Number
app.get('/api/warehouse/mo/:moNumber', async (req, res) => {
    try {
        const { moNumber } = req.params;
        
        if (!moNumber) {
            return res.status(400).json({
                success: false,
                error: 'MO number is required'
            });
        }
        
        const result = await warehouseMOService.getMOByNumber(moNumber);
        
        if (!result.success) {
            return res.status(404).json(result);
        }
        
        res.json(result);
    } catch (error) {
        console.error('Error getting MO from warehouse:', error);
        res.status(500).json({
            success: false,
            error: error.message || 'Failed to get MO from warehouse'
        });
    }
});

// Search MO by keyword
app.get('/api/warehouse/search-mo', async (req, res) => {
    try {
        const keyword = req.query.q || req.query.keyword || '';
        const limit = parseInt(req.query.limit) || 10;
        
        if (!keyword) {
            return res.status(400).json({
                success: false,
                error: 'Search keyword is required'
            });
        }
        
        const result = await warehouseMOService.searchMO(keyword, limit);
        
        res.json(result);
    } catch (error) {
        console.error('Error searching MO:', error);
        res.status(500).json({
            success: false,
            error: error.message || 'Failed to search MO'
        });
    }
});

// Get Transfer Numbers from Warehouse
app.get('/api/warehouse/transfer-numbers', async (req, res) => {
    try {
        const deliveryDate = req.query.date || null;
        
        const result = await warehouseMOService.getTransferNumbersByDate(deliveryDate);
        
        res.json(result);
    } catch (error) {
        console.error('Error getting transfer numbers:', error);
        res.status(500).json({
            success: false,
            error: error.message || 'Failed to get transfer numbers'
        });
    }
});

// Get SKU by MO Number
app.get('/api/warehouse/sku/:moNumber', async (req, res) => {
    try {
        const { moNumber } = req.params;
        
        if (!moNumber) {
            return res.status(400).json({
                success: false,
                error: 'MO number is required'
            });
        }
        
        const result = await warehouseMOService.getSKUByMO(moNumber);
        
        res.json(result);
    } catch (error) {
        console.error('Error getting SKU:', error);
        res.status(500).json({
            success: false,
            error: error.message || 'Failed to get SKU'
        });
    }
});

// Health Check
app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        status: 'healthy',
        database: db ? (usePostgreSQL ? 'postgresql' : 'sqlite') : 'disconnected',
        mqtt: mqttClient.isConnected() ? 'connected' : 'disconnected',
        timestamp: new Date().toISOString()
    });
});

// Serve index page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Handle favicon request
app.get('/favicon.ico', (req, res) => {
    res.status(204).end();
});

// Start server
const PORT = config.server.port;
const HOST = config.server.host;

initialize().then(() => {
    const server = app.listen(PORT, HOST, () => {
        console.log(`\n========================================`);
        console.log(`Production Relay Server Running`);
        console.log(`========================================`);
        console.log(`Server: http://${HOST}:${PORT}`);
        console.log(`Database: ${usePostgreSQL ? 'PostgreSQL' : 'SQLite'} connected`);
        console.log(`MQTT: ${mqttClient.isConnected() ? 'Connected' : 'Disconnected'}`);
        console.log(`========================================\n`);
    });

    server.on('error', (error) => {
        if (error.code === 'EADDRINUSE') {
            console.error(`\n❌ Error: Port ${PORT} is already in use!`);
            console.error(`\n💡 Solutions:`);
            console.error(`   1. Stop the process using port ${PORT}`);
            console.error(`   2. Use a different port: $env:PORT=3001 npm start`);
            console.error(`   3. Check what's using the port: npm run check-port`);
            console.error(`\n   Windows: netstat -ano | findstr :${PORT}`);
            console.error(`   Linux/Mac: lsof -i :${PORT}`);
        } else {
            console.error('Server error:', error);
        }
        process.exit(1);
    });
}).catch(error => {
    console.error('Failed to initialize:', error);
    process.exit(1);
});

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('\nShutting down gracefully...');
    mqttClient.disconnect();
    await database.close();
    process.exit(0);
});

process.on('SIGTERM', async () => {
    console.log('\nShutting down gracefully...');
    mqttClient.disconnect();
    await database.close();
    process.exit(0);
});

