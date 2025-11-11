/**
 * Odoo API Service
 * Service layer untuk integrasi dengan API Odoo ERP
 */

const https = require('https');
const http = require('http');
const config = require('../config');

class OdooService {
    constructor(baseURL = null, sessionId = null) {
        this.baseURL = baseURL || process.env.ODOO_API_URL || config.odoo?.baseURL || 'https://foomx.odoo.com';
        this.sessionId = sessionId || process.env.ODOO_SESSION_ID || config.odoo?.sessionId || null;
        this.timeout = config.odoo?.timeout || 30000;
    }

    /**
     * Helper method untuk membuat HTTP request ke Odoo
     */
    _makeRequest(method, path, data = null, headers = {}) {
        return new Promise((resolve, reject) => {
            const url = new URL(path, this.baseURL);
            const isHttps = url.protocol === 'https:';
            const client = isHttps ? https : http;

            // Build cookie header
            const cookieHeader = this.sessionId 
                ? `session_id=${this.sessionId}; session_id=${this.sessionId}` 
                : '';

            const options = {
                hostname: url.hostname,
                port: url.port || (isHttps ? 443 : 80),
                path: url.pathname + url.search,
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                    ...(cookieHeader && { 'Cookie': cookieHeader }),
                    ...headers
                },
                timeout: this.timeout
            };

            const req = client.request(options, (res) => {
                let responseData = '';

                res.on('data', (chunk) => {
                    responseData += chunk;
                });

                res.on('end', () => {
                    try {
                        const json = responseData ? JSON.parse(responseData) : {};
                        
                        if (res.statusCode >= 200 && res.statusCode < 300) {
                            resolve({
                                status: res.statusCode,
                                data: json,
                                headers: res.headers
                            });
                        } else {
                            reject({
                                status: res.statusCode,
                                error: json.error || json.message || 'Request failed',
                                data: json
                            });
                        }
                    } catch (e) {
                        reject({
                            status: res.statusCode,
                            error: 'Invalid JSON response',
                            raw: responseData
                        });
                    }
                });
            });

            req.on('error', (error) => {
                reject({
                    status: 0,
                    error: error.message,
                    code: error.code
                });
            });

            req.on('timeout', () => {
                req.destroy();
                reject({
                    status: 0,
                    error: 'Request timeout',
                    code: 'ETIMEDOUT'
                });
            });

            if (data) {
                req.write(JSON.stringify(data));
            }

            req.end();
        });
    }

    /**
     * Generic method untuk call Odoo JSON-RPC API
     */
    async callKW(model, method, args = [], kwargs = {}) {
        try {
            const requestBody = {
                jsonrpc: "2.0",
                method: "call",
                params: {
                    model: model,
                    method: method,
                    args: args,
                    kwargs: kwargs
                }
            };

            const response = await this._makeRequest(
                'POST',
                '/web/dataset/call_kw',
                requestBody
            );

            if (response.data.error) {
                throw {
                    status: response.status,
                    error: response.data.error.message || 'Odoo API error',
                    code: response.data.error.code,
                    data: response.data.error.data
                };
            }

            return response.data.result || null;
        } catch (error) {
            console.error(`[OdooService] Error calling ${model}.${method}:`, error);
            throw error;
        }
    }

    /**
     * Search stock.picking dengan filter
     * 
     * @param {Array} domain - Filter domain (contoh: [["picking_type_id", "=", 347]])
     * @param {Array} fields - Fields yang ingin diambil
     * @param {Number} limit - Limit hasil
     * @param {Number} offset - Offset untuk pagination
     * @returns {Promise<Array>} Array of stock.picking records
     */
    async searchStockPicking(domain = [], fields = null, limit = 10, offset = 0) {
        try {
            const defaultFields = [
                "id",
                "name",
                "origin",
                "partner_id",
                "scheduled_date",
                "date_done",
                "picking_type_id",
                "location_id",
                "location_dest_id",
                "state",
                "create_date",
                "move_ids_without_package"
            ];

            const kwargs = {
                domain: domain,
                fields: fields || defaultFields,
                limit: limit,
                offset: offset
            };

            const result = await this.callKW('stock.picking', 'search_read', [], kwargs);
            return result || [];
        } catch (error) {
            console.error('[OdooService] Error searching stock.picking:', error);
            throw error;
        }
    }

    /**
     * Search stock.picking berdasarkan picking_type_id
     * 
     * @param {Number} pickingTypeId - ID dari picking type
     * @param {Array} fields - Fields yang ingin diambil
     * @param {Number} limit - Limit hasil
     * @param {Number} offset - Offset untuk pagination
     * @returns {Promise<Array>} Array of stock.picking records
     */
    async getStockPickingByType(pickingTypeId, fields = null, limit = 10, offset = 0) {
        try {
            const domain = [["picking_type_id", "=", pickingTypeId]];
            return await this.searchStockPicking(domain, fields, limit, offset);
        } catch (error) {
            console.error('[OdooService] Error getting stock.picking by type:', error);
            throw error;
        }
    }

    /**
     * Search stock.move berdasarkan IDs
     * 
     * @param {Array} moveIds - Array of move IDs
     * @param {Array} fields - Fields yang ingin diambil
     * @returns {Promise<Array>} Array of stock.move records
     */
    async searchStockMove(moveIds = [], fields = null) {
        try {
            if (!Array.isArray(moveIds) || moveIds.length === 0) {
                throw new Error('moveIds must be a non-empty array');
            }

            const defaultFields = [
                "id",
                "product_id",
                "product_uom_qty",
                "quantity_done",
                "product_uom",
                "picking_id",
                "state"
            ];

            const args = [[["id", "in", moveIds]]];
            const kwargs = {
                fields: fields || defaultFields
            };

            const result = await this.callKW('stock.move', 'search_read', args, kwargs);
            return result || [];
        } catch (error) {
            console.error('[OdooService] Error searching stock.move:', error);
            throw error;
        }
    }

    /**
     * Get stock.move berdasarkan move_ids_without_package dari stock.picking
     * 
     * @param {Array} pickingRecords - Array of stock.picking records
     * @param {Array} fields - Fields yang ingin diambil untuk stock.move
     * @returns {Promise<Object>} Object dengan picking data dan move data
     */
    async getStockMoveFromPicking(pickingRecords, fields = null) {
        try {
            // Extract semua move_ids_without_package
            const allMoveIds = [];
            pickingRecords.forEach(picking => {
                if (picking.move_ids_without_package && Array.isArray(picking.move_ids_without_package)) {
                    allMoveIds.push(...picking.move_ids_without_package);
                }
            });

            if (allMoveIds.length === 0) {
                return {
                    pickings: pickingRecords,
                    moves: []
                };
            }

            // Get unique move IDs
            const uniqueMoveIds = [...new Set(allMoveIds)];

            // Fetch stock.move data
            const moves = await this.searchStockMove(uniqueMoveIds, fields);

            // Map moves back to pickings
            const movesMap = {};
            moves.forEach(move => {
                movesMap[move.id] = move;
            });

            const pickingsWithMoves = pickingRecords.map(picking => {
                const pickingMoves = [];
                if (picking.move_ids_without_package && Array.isArray(picking.move_ids_without_package)) {
                    picking.move_ids_without_package.forEach(moveId => {
                        if (movesMap[moveId]) {
                            pickingMoves.push(movesMap[moveId]);
                        }
                    });
                }
                return {
                    ...picking,
                    moves: pickingMoves
                };
            });

            return {
                pickings: pickingsWithMoves,
                moves: moves
            };
        } catch (error) {
            console.error('[OdooService] Error getting stock.move from picking:', error);
            throw error;
        }
    }

    /**
     * Get stock.picking dengan stock.move dalam satu call
     * 
     * @param {Array} domain - Filter domain untuk stock.picking
     * @param {Number} limit - Limit hasil
     * @param {Number} offset - Offset untuk pagination
     * @returns {Promise<Object>} Object dengan picking data dan move data
     */
    async getStockPickingWithMoves(domain = [], limit = 10, offset = 0) {
        try {
            // Get stock.picking first
            const pickings = await this.searchStockPicking(domain, null, limit, offset);
            
            // Get stock.move for those pickings
            const result = await this.getStockMoveFromPicking(pickings);
            
            return result;
        } catch (error) {
            console.error('[OdooService] Error getting stock.picking with moves:', error);
            throw error;
        }
    }

    /**
     * Set session ID untuk authentication
     */
    setSessionId(sessionId) {
        this.sessionId = sessionId;
    }

    /**
     * Test koneksi ke API Odoo
     */
    async testConnection() {
        try {
            // Try a simple call to check connection
            const result = await this.searchStockPicking([], null, 1, 0);
            return {
                success: true,
                message: 'Connection successful',
                baseURL: this.baseURL,
                hasSession: !!this.sessionId
            };
        } catch (error) {
            return {
                success: false,
                message: error.error || error.message || 'Connection failed',
                baseURL: this.baseURL,
                hasSession: !!this.sessionId,
                error: error
            };
        }
    }
}

module.exports = OdooService;


