/**
 * Warehouse API Service
 * Service layer untuk integrasi dengan API Warehouse/WMS
 */

const https = require('https');
const http = require('http');
const config = require('../config');

class WarehouseService {
    constructor(baseURL = null, username = null, password = null) {
        this.baseURL = baseURL || process.env.WAREHOUSE_API_URL || config.warehouse?.baseURL || '';
        this.username = username || process.env.WAREHOUSE_USERNAME || config.warehouse?.username || 'foom';
        this.password = password || process.env.WAREHOUSE_PASSWORD || config.warehouse?.password || 'foom';
        this.token = null;
        this.tokenExpiry = null;
        this.timeout = config.warehouse?.timeout || 30000;
    }

    /**
     * Helper method untuk membuat HTTP request
     */
    _makeRequest(method, path, data = null, headers = {}) {
        return new Promise((resolve, reject) => {
            const url = new URL(path, this.baseURL);
            const isHttps = url.protocol === 'https:';
            const client = isHttps ? https : http;

            const options = {
                hostname: url.hostname,
                port: url.port || (isHttps ? 443 : 80),
                path: url.pathname + url.search,
                method: method,
                headers: {
                    'Content-Type': 'application/json',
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
                            // For 404, return as resolved with error info (don't reject)
                            if (res.statusCode === 404) {
                                resolve({
                                    status: res.statusCode,
                                    data: {
                                        success: false,
                                        error: json.detail || json.error || json.message || 'Not Found',
                                        message: json.detail || json.error || json.message || 'Resource not found'
                                    },
                                    headers: res.headers
                                });
                            } else {
                                reject({
                                    status: res.statusCode,
                                    error: json.detail || json.error || json.message || 'Request failed',
                                    data: json
                                });
                            }
                        }
                    } catch (e) {
                        // If JSON parse fails but status is 404, still return as resolved
                        if (res.statusCode === 404) {
                            resolve({
                                status: res.statusCode,
                                data: {
                                    success: false,
                                    error: 'Not Found',
                                    message: responseData || 'Resource not found'
                                },
                                headers: res.headers
                            });
                        } else {
                            reject({
                                status: res.statusCode,
                                error: 'Invalid JSON response',
                                raw: responseData
                            });
                        }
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
     * Mendapatkan authentication token
     */
    async getToken(username = null, password = null) {
        try {
            const user = username || this.username;
            const pass = password || this.password;

            const response = await this._makeRequest('POST', '/get-token', {
                username: user,
                password: pass
            });

            // Handle berbagai format response
            if (response.data.token) {
                this.token = response.data.token;
                // Set expiry jika ada
                if (response.data.expires_in) {
                    this.tokenExpiry = Date.now() + (response.data.expires_in * 1000);
                } else if (response.data.expires_at) {
                    this.tokenExpiry = new Date(response.data.expires_at).getTime();
                }
                return this.token;
            } else if (response.data.success && response.data.token) {
                this.token = response.data.token;
                return this.token;
            } else {
                throw new Error('Token not found in response');
            }
        } catch (error) {
            console.error('[WarehouseService] Error getting token:', error);
            throw error;
        }
    }

    /**
     * Cek apakah token masih valid
     */
    _isTokenValid() {
        if (!this.token) return false;
        if (this.tokenExpiry && Date.now() >= this.tokenExpiry) {
            this.token = null;
            return false;
        }
        return true;
    }

    /**
     * Mendapatkan token (auto-refresh jika perlu)
     */
    async _ensureToken() {
        if (!this._isTokenValid()) {
            await this.getToken();
        }
        return this.token;
    }

    /**
     * Query vendor berdasarkan marketing ID
     */
    async getVendorByMarketingId(marketingId, limit = 1, page = 1, source = 'WMS') {
        try {
            if (!marketingId) {
                throw new Error('marketing_id is required');
            }

            const params = new URLSearchParams({
                marketing_id: marketingId,
                limit: limit.toString(),
                page: page.toString(),
                source: source
            });

            console.log(`[WarehouseService] Requesting vendor by marketing_id: ${marketingId}`);
            const response = await this._makeRequest('GET', `/authenticity/vendor?${params.toString()}`);
            
            // Check if response has data
            if (response.data && response.data.success === false) {
                console.warn(`[WarehouseService] Warehouse API returned error:`, response.data);
                return {
                    success: false,
                    error: response.data.error || response.data.message || 'Request failed',
                    data: []
                };
            }
            
            return response.data;
        } catch (error) {
            console.error('[WarehouseService] Error getting vendor by marketing ID:', error);
            // Return error response instead of throwing
            return {
                success: false,
                error: error.error || error.message || 'Request failed',
                data: [],
                status: error.status
            };
        }
    }

    /**
     * Query vendor berdasarkan serial number
     */
    async getVendorBySerial(serial, limit = 1, page = 1) {
        try {
            if (!serial) {
                throw new Error('serial is required');
            }

            const params = new URLSearchParams({
                serial: serial.toString(),
                limit: limit.toString(),
                page: page.toString()
            });

            console.log(`[WarehouseService] Requesting vendor by serial: ${serial}`);
            const response = await this._makeRequest('GET', `/authenticity/vendor?${params.toString()}`);
            
            // Check if response has data
            if (response.data && response.data.success === false) {
                console.warn(`[WarehouseService] Warehouse API returned error:`, response.data);
                return {
                    success: false,
                    error: response.data.error || response.data.message || 'Request failed',
                    data: []
                };
            }
            
            return response.data;
        } catch (error) {
            console.error('[WarehouseService] Error getting vendor by serial:', error);
            // Return error response instead of throwing
            return {
                success: false,
                error: error.error || error.message || 'Request failed',
                data: [],
                status: error.status
            };
        }
    }

    /**
     * Query vendor berdasarkan delivery date
     */
    async getVendorByDeliveryDate(deliveryDate, limit = 1, page = 1) {
        try {
            if (!deliveryDate) {
                throw new Error('delivery_date is required');
            }

            // Validasi format tanggal (YYYY-MM-DD)
            const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
            if (!dateRegex.test(deliveryDate)) {
                throw new Error('delivery_date must be in format YYYY-MM-DD');
            }

            const params = new URLSearchParams({
                delivery_date: deliveryDate,
                limit: limit.toString(),
                page: page.toString()
            });

            console.log(`[WarehouseService] Requesting vendor by delivery_date: ${deliveryDate}`);
            const response = await this._makeRequest('GET', `/authenticity/vendor?${params.toString()}`);
            
            // Check if response has data
            if (response.data && response.data.success === false) {
                console.warn(`[WarehouseService] Warehouse API returned error:`, response.data);
                return {
                    success: false,
                    error: response.data.error || response.data.message || 'Request failed',
                    data: []
                };
            }
            
            return response.data;
        } catch (error) {
            console.error('[WarehouseService] Error getting vendor by delivery date:', error);
            // Return error response instead of throwing
            return {
                success: false,
                error: error.error || error.message || 'Request failed',
                data: [],
                status: error.status
            };
        }
    }

    /**
     * Query repacking berdasarkan authenticity ID
     */
    async getRepackingByAuthenticityId(authenticityId, source = 'CRM') {
        try {
            if (!authenticityId) {
                throw new Error('authenticity_id is required');
            }

            // Pastikan token tersedia
            const token = await this._ensureToken();

            const params = new URLSearchParams({
                authenticity_id: authenticityId.toString(),
                source: source
            });

            const response = await this._makeRequest(
                'GET',
                `/authenticity/repacking?${params.toString()}`,
                null,
                { 'Authorization': `Bearer ${token}` }
            );
            return response.data;
        } catch (error) {
            console.error('[WarehouseService] Error getting repacking:', error);
            throw error;
        }
    }

    /**
     * Test koneksi ke API warehouse
     */
    async testConnection() {
        try {
            // Coba get token sebagai test
            await this.getToken();
            return {
                success: true,
                message: 'Connection successful',
                baseURL: this.baseURL
            };
        } catch (error) {
            return {
                success: false,
                message: error.error || error.message || 'Connection failed',
                baseURL: this.baseURL,
                error: error
            };
        }
    }
}

module.exports = WarehouseService;



