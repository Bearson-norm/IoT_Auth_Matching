/**
 * Load Configuration from Postman Collection
 * Script untuk membaca konfigurasi dari Postman collection dan setup warehouse API
 */

const fs = require('fs');
const path = require('path');

class PostmanConfigLoader {
    constructor(collectionPath = null) {
        this.collectionPath = collectionPath || path.join(__dirname, '../docs/API Authenticity.postman_collection.json');
        this.collection = null;
    }

    /**
     * Load Postman collection file
     */
    loadCollection() {
        try {
            if (!fs.existsSync(this.collectionPath)) {
                throw new Error(`Postman collection not found: ${this.collectionPath}`);
            }

            const fileContent = fs.readFileSync(this.collectionPath, 'utf8');
            this.collection = JSON.parse(fileContent);
            return this.collection;
        } catch (error) {
            console.error('Error loading Postman collection:', error.message);
            throw error;
        }
    }

    /**
     * Extract base URL from collection variables
     */
    getBaseURL() {
        if (!this.collection) {
            this.loadCollection();
        }

        const variables = this.collection.variable || [];
        const warehouseVar = variables.find(v => v.key === 'warehouse');
        
        if (warehouseVar && warehouseVar.value) {
            return warehouseVar.value;
        }

        return null;
    }

    /**
     * Extract all endpoints from collection
     */
    getEndpoints() {
        if (!this.collection) {
            this.loadCollection();
        }

        const endpoints = [];
        const items = this.collection.item || [];

        items.forEach(item => {
            const request = item.request || {};
            const url = request.url || {};
            
            // Build full URL
            const rawUrl = url.raw || '';
            const host = url.host || [];
            const pathSegments = url.path || [];
            const queryParams = url.query || [];

            // Extract base URL from variable
            let baseURL = '';
            if (host.length > 0 && host[0].startsWith('{{')) {
                const varName = host[0].replace(/[{}]/g, '');
                baseURL = this.getBaseURL() || `{{${varName}}}`;
            } else if (host.length > 0) {
                baseURL = host[0];
            }

            // Build path
            const endpointPath = '/' + pathSegments.join('/');

            // Build query string
            const queryString = queryParams
                .map(q => `${q.key}=${q.value || ''}`)
                .join('&');
            const fullPath = queryString ? `${endpointPath}?${queryString}` : endpointPath;

            // Extract authentication
            const auth = request.auth || {};
            const requiresAuth = auth.type === 'bearer';

            endpoints.push({
                name: item.name,
                method: request.method || 'GET',
                baseURL: baseURL,
                path: endpointPath,
                fullPath: fullPath,
                rawUrl: rawUrl,
                queryParams: queryParams,
                requiresAuth: requiresAuth,
                authType: auth.type,
                body: request.body || null
            });
        });

        return endpoints;
    }

    /**
     * Extract authentication info from Get Token endpoint
     */
    getAuthConfig() {
        if (!this.collection) {
            this.loadCollection();
        }

        const items = this.collection.item || [];
        const tokenEndpoint = items.find(item => 
            item.name && item.name.toLowerCase().includes('token')
        );

        if (tokenEndpoint && tokenEndpoint.request && tokenEndpoint.request.body) {
            const body = tokenEndpoint.request.body;
            if (body.raw) {
                try {
                    const bodyData = JSON.parse(body.raw);
                    return {
                        username: bodyData.username || 'foom',
                        password: bodyData.password || 'foom'
                    };
                } catch (e) {
                    // If not JSON, try to extract from string
                    const usernameMatch = body.raw.match(/"username"\s*:\s*"([^"]+)"/);
                    const passwordMatch = body.raw.match(/"password"\s*:\s*"([^"]+)"/);
                    
                    return {
                        username: usernameMatch ? usernameMatch[1] : 'foom',
                        password: passwordMatch ? passwordMatch[1] : 'foom'
                    };
                }
            }
        }

        return {
            username: 'foom',
            password: 'foom'
        };
    }

    /**
     * Generate configuration object
     */
    generateConfig() {
        if (!this.collection) {
            this.loadCollection();
        }

        const baseURL = this.getBaseURL();
        const authConfig = this.getAuthConfig();
        const endpoints = this.getEndpoints();

        return {
            baseURL: baseURL || '',
            username: authConfig.username,
            password: authConfig.password,
            endpoints: endpoints,
            collectionName: this.collection.info?.name || 'API Authenticity',
            collectionId: this.collection.info?._postman_id || null
        };
    }

    /**
     * Export configuration to environment variables format
     */
    exportToEnvFormat() {
        const config = this.generateConfig();
        
        const envVars = [];
        if (config.baseURL) {
            envVars.push(`WAREHOUSE_API_URL=${config.baseURL}`);
        }
        envVars.push(`WAREHOUSE_USERNAME=${config.username}`);
        envVars.push(`WAREHOUSE_PASSWORD=${config.password}`);
        
        return envVars.join('\n');
    }

    /**
     * Export configuration to config.js format
     */
    exportToConfigFormat() {
        const config = this.generateConfig();
        
        return `warehouse: {
    baseURL: process.env.WAREHOUSE_API_URL || '${config.baseURL || ''}',
    username: process.env.WAREHOUSE_USERNAME || '${config.username}',
    password: process.env.WAREHOUSE_PASSWORD || '${config.password}',
    timeout: parseInt(process.env.WAREHOUSE_TIMEOUT) || 30000
}`;
    }

    /**
     * Print configuration summary
     */
    printSummary() {
        const config = this.generateConfig();
        
        console.log('\n========================================');
        console.log('  Postman Collection Configuration');
        console.log('========================================\n');
        console.log(`Collection: ${config.collectionName}`);
        console.log(`Base URL: ${config.baseURL || '(not set in collection)'}`);
        console.log(`Username: ${config.username}`);
        console.log(`Password: ${config.password}`);
        console.log(`\nEndpoints found: ${config.endpoints.length}\n`);
        
        config.endpoints.forEach((endpoint, index) => {
            console.log(`${index + 1}. ${endpoint.name}`);
            console.log(`   Method: ${endpoint.method}`);
            console.log(`   Path: ${endpoint.path}`);
            if (endpoint.requiresAuth) {
                console.log(`   Auth: Required (${endpoint.authType})`);
            }
            console.log('');
        });
        
        console.log('========================================\n');
    }
}

// CLI usage
if (require.main === module) {
    const loader = new PostmanConfigLoader();
    
    try {
        loader.loadCollection();
        loader.printSummary();
        
        console.log('Environment Variables:');
        console.log(loader.exportToEnvFormat());
        console.log('\nConfig.js format:');
        console.log(loader.exportToConfigFormat());
        console.log('\n');
        
        // Ask if want to set environment variables
        const readline = require('readline');
        const rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout
        });
        
        rl.question('\nDo you want to set these as environment variables? (y/n): ', (answer) => {
            if (answer.toLowerCase() === 'y') {
                const config = loader.generateConfig();
                if (config.baseURL) {
                    process.env.WAREHOUSE_API_URL = config.baseURL;
                }
                process.env.WAREHOUSE_USERNAME = config.username;
                process.env.WAREHOUSE_PASSWORD = config.password;
                
                console.log('\n✅ Environment variables set for current session!');
                console.log('   Note: These will be lost when you close the terminal.');
                console.log('   To make permanent, add to System Environment Variables.\n');
            }
            rl.close();
        });
    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    }
}

module.exports = PostmanConfigLoader;


