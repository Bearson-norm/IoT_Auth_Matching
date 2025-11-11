/**
 * API Integration Service
 * Service untuk mengirim data ke external API berdasarkan openapi.json
 */

const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');
const config = require('../config');

class APIIntegrationService {
    constructor() {
        this.openAPISpec = null;
        this.baseURL = process.env.EXTERNAL_API_URL || config.externalAPI?.baseURL || '';
        this.loadOpenAPISpec();
    }

    /**
     * Load OpenAPI specification
     */
    loadOpenAPISpec() {
        try {
            const specPath = path.join(__dirname, '../docs/openapi.json');
            if (fs.existsSync(specPath)) {
                const specContent = fs.readFileSync(specPath, 'utf8');
                this.openAPISpec = JSON.parse(specContent);
                console.log('[APIIntegrationService] OpenAPI spec loaded');
            } else {
                console.warn('[APIIntegrationService] OpenAPI spec not found at:', specPath);
            }
        } catch (error) {
            console.error('[APIIntegrationService] Error loading OpenAPI spec:', error.message);
        }
    }

    /**
     * Make HTTP request
     */
    _makeRequest(method, path, data = null, headers = {}) {
        return new Promise((resolve, reject) => {
            if (!this.baseURL) {
                reject(new Error('External API URL not configured'));
                return;
            }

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
                timeout: 30000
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
                                data: json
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
     * Send start production data
     */
    async sendStartProduction(data) {
        try {
            // Map to OpenAPI format if available
            // Based on openapi.json, we might need to use /v0/orders/create or similar
            const payload = {
                mo_number: data.mo_number,
                sku_name: data.sku_name,
                production_leader: data.production_leader,
                authenticity_first: data.authenticity_first,
                roll_number: data.roll_number,
                quantity_target: data.quantity_target,
                production_line: data.production_line,
                timestamp: new Date().toISOString()
            };

            // Try to use OpenAPI endpoint if available
            // For now, use a generic endpoint
            const endpoint = '/api/production/start';
            
            const response = await this._makeRequest('POST', endpoint, payload);
            return { success: true, response };
        } catch (error) {
            console.error('[APIIntegrationService] Error sending start production:', error);
            return { success: false, error: error.error || error.message };
        }
    }

    /**
     * Send changeover data
     */
    async sendChangeover(data) {
        try {
            const payload = {
                previous_mo_number: data.previous_mo_number,
                new_mo_number: data.new_mo_number,
                previous_sku_name: data.previous_sku_name,
                new_sku_name: data.new_sku_name,
                authenticity_initial: data.authenticity_initial,
                roll_number: data.roll_number,
                production_leader: data.production_leader,
                timestamp: new Date().toISOString()
            };

            const endpoint = '/api/production/changeover';
            const response = await this._makeRequest('POST', endpoint, payload);
            return { success: true, response };
        } catch (error) {
            console.error('[APIIntegrationService] Error sending changeover:', error);
            return { success: false, error: error.error || error.message };
        }
    }

    /**
     * Send end production data
     */
    async sendEndProduction(data) {
        try {
            const payload = {
                mo_number: data.mo_number,
                sku_name: data.sku_name,
                production_leader: data.production_leader,
                authenticity_last: data.authenticity_last,
                roll_number: data.roll_number,
                timestamp: new Date().toISOString()
            };

            const endpoint = '/api/production/end';
            const response = await this._makeRequest('POST', endpoint, payload);
            return { success: true, response };
        } catch (error) {
            console.error('[APIIntegrationService] Error sending end production:', error);
            return { success: false, error: error.error || error.message };
        }
    }

    /**
     * Test connection to external API
     */
    async testConnection() {
        try {
            if (!this.baseURL) {
                return {
                    success: false,
                    message: 'External API URL not configured'
                };
            }

            // Try a simple GET request
            const response = await this._makeRequest('GET', '/api/health');
            return {
                success: true,
                message: 'Connection successful',
                baseURL: this.baseURL
            };
        } catch (error) {
            return {
                success: false,
                message: error.error || error.message || 'Connection failed',
                baseURL: this.baseURL
            };
        }
    }
}

module.exports = APIIntegrationService;

