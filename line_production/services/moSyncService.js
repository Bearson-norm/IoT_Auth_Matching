/**
 * MO Sync Service
 * Service untuk query MO dari Warehouse/Odoo API dan menyimpan ke cache
 */

const WarehouseMOService = require('./warehouseMOService');
const OdooService = require('./odooService');
const database = require('../database');
const config = require('../config');

class MOSyncService {
    constructor() {
        this.warehouseMOService = new WarehouseMOService();
        this.odooService = new OdooService();
        this.isRunning = false;
    }

    /**
     * Sync MOs from all sources
     */
    async syncMOs() {
        if (this.isRunning) {
            console.log('[MOSyncService] Sync already running, skipping...');
            return;
        }

        this.isRunning = true;
        console.log('[MOSyncService] Starting MO sync...');

        try {
            // Get dates for 3 days window (yesterday, today, tomorrow)
            const today = new Date();
            const yesterday = new Date(today);
            yesterday.setDate(yesterday.getDate() - 1);
            const tomorrow = new Date(today);
            tomorrow.setDate(tomorrow.getDate() + 1);

            const dates = [
                yesterday.toISOString().split('T')[0],
                today.toISOString().split('T')[0],
                tomorrow.toISOString().split('T')[0]
            ];

            let totalSynced = 0;

            // Sync from Warehouse API
            try {
                const warehouseMOs = await this.syncFromWarehouse(dates);
                totalSynced += warehouseMOs;
                console.log(`[MOSyncService] Synced ${warehouseMOs} MOs from Warehouse`);
            } catch (error) {
                console.error('[MOSyncService] Error syncing from Warehouse:', error.message);
            }

            // Sync from Odoo API
            try {
                const odooMOs = await this.syncFromOdoo();
                totalSynced += odooMOs;
                console.log(`[MOSyncService] Synced ${odooMOs} MOs from Odoo`);
            } catch (error) {
                console.error('[MOSyncService] Error syncing from Odoo:', error.message);
            }

            // Delete old MOs (older than 5 days)
            try {
                const deleteResult = await database.deleteOldMOs();
                console.log(`[MOSyncService] Deleted ${deleteResult.deleted} old MOs`);
            } catch (error) {
                console.error('[MOSyncService] Error deleting old MOs:', error.message);
            }

            // Update MO statuses based on production instances
            await this.updateMOStatuses();

            console.log(`[MOSyncService] Sync completed. Total: ${totalSynced} MOs`);
            return { success: true, total: totalSynced };
        } catch (error) {
            console.error('[MOSyncService] Sync error:', error);
            return { success: false, error: error.message };
        } finally {
            this.isRunning = false;
        }
    }

    /**
     * Sync MOs from Warehouse API
     */
    async syncFromWarehouse(dates) {
        let total = 0;
        const seenMOs = new Set();

        for (const date of dates) {
            try {
                const result = await this.warehouseMOService.getMOListByDate(date);
                
                if (result.success && result.data && result.data.length > 0) {
                    for (const mo of result.data) {
                        if (seenMOs.has(mo.mo_number)) continue;
                        seenMOs.add(mo.mo_number);

                        // Determine production line (default to Liquid Production 01)
                        const productionLine = this.determineProductionLine(mo);

                        // Determine status (default to idle)
                        const status = await this.determineMOStatus(mo.mo_number);

                        const moData = {
                            mo_number: mo.mo_number,
                            sku_name: mo.sku_name || mo.marketing_code,
                            quantity_target: mo.quantity_target || null,
                            production_line: productionLine,
                            status: status,
                            delivery_date: mo.delivery_date || date,
                            vendor_name: mo.vendor_name,
                            authenticity_start: mo.authenticity_start,
                            authenticity_end: mo.authenticity_end,
                            source: 'warehouse'
                        };

                        await database.upsertMOCache(moData);
                        total++;
                    }
                }
            } catch (error) {
                console.error(`[MOSyncService] Error syncing warehouse MOs for date ${date}:`, error.message);
            }
        }

        return total;
    }

    /**
     * Sync MOs from Odoo API
     */
    async syncFromOdoo() {
        try {
            // Test connection first
            const connResult = await this.odooService.testConnection();
            if (!connResult.success) {
                console.log('[MOSyncService] Odoo API not available, skipping...');
                return 0;
            }

            // Search for production pickings
            const domain = [["picking_type_id", "=", 347]]; // Production picking type
            const pickings = await this.odooService.searchStockPicking(domain, null, 100, 0);

            if (!pickings || pickings.length === 0) {
                return 0;
            }

            let total = 0;
            const seenMOs = new Set();

            for (const picking of pickings) {
                // Extract MO number from origin
                const moNumber = picking.origin || picking.name;
                if (!moNumber || seenMOs.has(moNumber)) continue;
                seenMOs.add(moNumber);

                // Get moves to extract SKU and quantity
                let skuName = null;
                let quantityTarget = null;

                if (picking.move_ids_without_package && picking.move_ids_without_package.length > 0) {
                    try {
                        const moves = await this.odooService.searchStockMove(picking.move_ids_without_package);
                        if (moves && moves.length > 0) {
                            // Use first move for SKU and quantity
                            const move = moves[0];
                            if (move.product_id && Array.isArray(move.product_id)) {
                                skuName = move.product_id[1]; // Product name
                            }
                            quantityTarget = move.product_uom_qty || null;
                        }
                    } catch (error) {
                        console.warn(`[MOSyncService] Error getting moves for picking ${picking.id}:`, error.message);
                    }
                }

                // Determine production line
                const productionLine = this.determineProductionLine({ mo_number: moNumber });

                // Determine status
                const status = await this.determineMOStatus(moNumber);

                // Map Odoo state to our status
                let moStatus = status;
                if (picking.state === 'done') {
                    moStatus = 'finished';
                } else if (picking.state === 'assigned' || picking.state === 'confirmed') {
                    moStatus = 'on-going';
                }

                const moData = {
                    mo_number: moNumber,
                    sku_name: skuName,
                    quantity_target: quantityTarget,
                    production_line: productionLine,
                    status: moStatus,
                    delivery_date: picking.scheduled_date ? picking.scheduled_date.split('T')[0] : null,
                    vendor_name: picking.partner_id ? (Array.isArray(picking.partner_id) ? picking.partner_id[1] : picking.partner_id) : null,
                    source: 'odoo'
                };

                await database.upsertMOCache(moData);
                total++;
            }

            return total;
        } catch (error) {
            console.error('[MOSyncService] Error syncing from Odoo:', error);
            return 0;
        }
    }

    /**
     * Determine production line based on MO data
     */
    determineProductionLine(mo) {
        // Default logic: can be enhanced based on business rules
        // For now, default to Liquid Production 01
        if (mo.production_line) {
            return mo.production_line;
        }
        // You can add logic here to determine based on MO number pattern, etc.
        return 'Liquid Production 01';
    }

    /**
     * Determine MO status based on production instances
     */
    async determineMOStatus(moNumber) {
        try {
            // Check if there's a start production instance
            const instances = await database.getProductionInstancesByMO(moNumber);
            
            if (!instances || instances.length === 0) {
                return 'idle';
            }

            // Check for end production
            const hasEnd = instances.some(inst => inst.instance_type === 'end');
            if (hasEnd) {
                return 'finished';
            }

            // Check for start or changeover
            const hasStart = instances.some(inst => inst.instance_type === 'start' || inst.instance_type === 'changeover');
            if (hasStart) {
                return 'on-going';
            }

            return 'idle';
        } catch (error) {
            console.error(`[MOSyncService] Error determining status for MO ${moNumber}:`, error.message);
            return 'idle';
        }
    }

    /**
     * Update MO statuses based on current production instances
     */
    async updateMOStatuses() {
        try {
            const moList = await database.getMOList3Days();
            
            for (const mo of moList) {
                const newStatus = await this.determineMOStatus(mo.mo_number);
                if (newStatus !== mo.status) {
                    await database.updateMOStatus(mo.mo_number, newStatus);
                }
            }
        } catch (error) {
            console.error('[MOSyncService] Error updating MO statuses:', error.message);
        }
    }
}

module.exports = MOSyncService;

