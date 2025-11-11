/**
 * Setup Warehouse API from Postman Collection
 * Script untuk setup konfigurasi warehouse API berdasarkan Postman collection
 */

const PostmanConfigLoader = require('./load_postman_config');
const fs = require('fs');
const path = require('path');

// Colors for console
const colors = {
    reset: '\x1b[0m',
    bright: '\x1b[1m',
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    cyan: '\x1b[36m',
    blue: '\x1b[34m'
};

function log(message, color = 'reset') {
    console.log(`${colors[color]}${message}${colors.reset}`);
}

function logSuccess(message) {
    log(`✅ ${message}`, 'green');
}

function logError(message) {
    log(`❌ ${message}`, 'red');
}

function logInfo(message) {
    log(`ℹ️  ${message}`, 'cyan');
}

function logWarning(message) {
    log(`⚠️  ${message}`, 'yellow');
}

async function setupFromPostman() {
    console.clear();
    log('='.repeat(60), 'bright');
    log('  Setup Warehouse API from Postman Collection', 'bright');
    log('='.repeat(60), 'bright');
    console.log('');

    try {
        // Load Postman collection
        logInfo('Loading Postman collection...');
        const loader = new PostmanConfigLoader();
        const config = loader.generateConfig();

        // Display configuration
        console.log('');
        log('Configuration from Postman Collection:', 'bright');
        console.log('');
        log(`  Collection: ${config.collectionName}`, 'cyan');
        log(`  Base URL: ${config.baseURL || '(not set - needs manual input)'}`, 
            config.baseURL ? 'green' : 'yellow');
        log(`  Username: ${config.username}`, 'cyan');
        log(`  Password: ${config.password.replace(/./g, '*')}`, 'cyan');
        log(`  Endpoints: ${config.endpoints.length} found`, 'cyan');
        console.log('');

        // If base URL not set, ask for it
        let baseURL = config.baseURL;
        if (!baseURL || baseURL.startsWith('{{')) {
            console.log('');
            logWarning('⚠️  Base URL not configured in Postman collection!');
            console.log('');
            logInfo('The variable "warehouse" in Postman collection is empty.');
            logInfo('You can either:');
            logInfo('  1. Edit Postman collection and set variable "warehouse"');
            logInfo('  2. Enter base URL manually now (recommended for quick setup)');
            logInfo('  3. Cancel and set environment variable manually');
            console.log('');
            logInfo('See CONFIGURE_POSTMAN_COLLECTION.md for detailed instructions.');
            console.log('');
            logInfo('Please enter the Warehouse API base URL:');
            
            const readline = require('readline');
            const rl = readline.createInterface({
                input: process.stdin,
                output: process.stdout
            });

            baseURL = await new Promise((resolve) => {
                rl.question('  Base URL: ', (answer) => {
                    rl.close();
                    resolve(answer.trim());
                });
            });

            if (!baseURL) {
                logError('Base URL is required!');
                process.exit(1);
            }
        }

        // Set environment variables
        logInfo('Setting environment variables...');
        process.env.WAREHOUSE_API_URL = baseURL;
        process.env.WAREHOUSE_USERNAME = config.username;
        process.env.WAREHOUSE_PASSWORD = config.password;

        logSuccess('Environment variables set for current session!');
        console.log('');
        log('Current configuration:', 'bright');
        log(`  WAREHOUSE_API_URL = ${baseURL}`, 'green');
        log(`  WAREHOUSE_USERNAME = ${config.username}`, 'green');
        log(`  WAREHOUSE_PASSWORD = ${config.password.replace(/./g, '*')}`, 'green');
        console.log('');

        // Update config.js
        logInfo('Updating config.js...');
        const configPath = path.join(__dirname, 'config.js');
        let configContent = fs.readFileSync(configPath, 'utf8');

        // Check if warehouse config already exists
        if (configContent.includes('warehouse:')) {
            logWarning('Warehouse config already exists in config.js');
            logInfo('Skipping config.js update (manual update may be needed)');
        } else {
            // Add warehouse config before the closing brace
            const warehouseConfig = `    warehouse: {
        baseURL: process.env.WAREHOUSE_API_URL || '${baseURL}',
        username: process.env.WAREHOUSE_USERNAME || '${config.username}',
        password: process.env.WAREHOUSE_PASSWORD || '${config.password}',
        timeout: parseInt(process.env.WAREHOUSE_TIMEOUT) || 30000
    }`;

            // Insert before the last closing brace
            configContent = configContent.replace(
                /(\s+)(\};?\s*)$/,
                `$1${warehouseConfig}\n$1$2`
            );

            fs.writeFileSync(configPath, configContent, 'utf8');
            logSuccess('config.js updated!');
        }

        // Create .env file
        logInfo('Creating .env file...');
        const envPath = path.join(__dirname, '.env');
        const envContent = `# Warehouse API Configuration (from Postman Collection)
WAREHOUSE_API_URL=${baseURL}
WAREHOUSE_USERNAME=${config.username}
WAREHOUSE_PASSWORD=${config.password}
WAREHOUSE_TIMEOUT=30000
`;

        fs.writeFileSync(envPath, envContent, 'utf8');
        logSuccess('.env file created!');

        // Display endpoints
        console.log('');
        log('Endpoints found in collection:', 'bright');
        config.endpoints.forEach((endpoint, index) => {
            console.log(`\n${index + 1}. ${endpoint.name}`);
            log(`   ${endpoint.method} ${endpoint.path}`, 'cyan');
            if (endpoint.requiresAuth) {
                log(`   🔒 Requires authentication`, 'yellow');
            }
            if (endpoint.queryParams && endpoint.queryParams.length > 0) {
                const params = endpoint.queryParams
                    .map(q => `${q.key}=${q.value || ''}`)
                    .join(', ');
                log(`   Query params: ${params}`, 'cyan');
            }
        });

        console.log('');
        log('='.repeat(60), 'bright');
        logSuccess('Setup completed successfully!');
        log('='.repeat(60), 'bright');
        console.log('');

        // Ask if want to test
        const readline = require('readline');
        const rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout
        });

        rl.question('Do you want to test the connection now? (y/n): ', (answer) => {
            rl.close();
            if (answer.toLowerCase() === 'y') {
                console.log('');
                logInfo('Running warehouse API test...');
                console.log('');
                
                // Run test
                const { runAllTests } = require('../tests/test_warehouse_api');
                runAllTests().catch(error => {
                    logError(`Test error: ${error.message}`);
                    process.exit(1);
                });
            } else {
                console.log('');
                logInfo('To test later, run: npm run test-warehouse');
                console.log('');
                process.exit(0);
            }
        });

    } catch (error) {
        logError(`Setup failed: ${error.message}`);
        console.error(error);
        process.exit(1);
    }
}

// Run setup
if (require.main === module) {
    setupFromPostman();
}

module.exports = { setupFromPostman };

