/**
 * Test script untuk memeriksa endpoint dan data
 */

const http = require('http');

const testEndpoint = (path, description) => {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'localhost',
            port: 3000,
            path: path,
            method: 'GET'
        };

        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => {
                data += chunk;
            });
            res.on('end', () => {
                try {
                    const json = JSON.parse(data);
                    console.log(`\n${description}:`);
                    console.log(`  Status: ${res.statusCode}`);
                    console.log(`  Success: ${json.success}`);
                    if (json.success) {
                        console.log(`  Data count: ${Array.isArray(json.data) ? json.data.length : 'N/A'}`);
                        if (Array.isArray(json.data) && json.data.length > 0) {
                            console.log(`  Sample:`, JSON.stringify(json.data[0], null, 2));
                        }
                    } else {
                        console.log(`  Error: ${json.error}`);
                    }
                    resolve({ status: res.statusCode, data: json });
                } catch (e) {
                    console.error(`  Parse error: ${e.message}`);
                    console.log(`  Raw response: ${data.substring(0, 200)}`);
                    reject(e);
                }
            });
        });

        req.on('error', (e) => {
            console.error(`  Request error: ${e.message}`);
            reject(e);
        });

        req.end();
    });
};

async function runTests() {
    console.log('Testing API Endpoints...\n');
    console.log('='.repeat(60));

    try {
        // Test health endpoint
        await testEndpoint('/api/health', 'Health Check');
        
        // Test data endpoints
        await testEndpoint('/api/data/input-prod-auth?limit=5', 'Input Prod Auth');
        await testEndpoint('/api/data/master-vendor?limit=5', 'Master Vendor');
        await testEndpoint('/api/data/master-vendor-auth?limit=5', 'Master Vendor Auth');
        await testEndpoint('/api/data/vendor-scan?limit=5', 'Vendor Scan');
        await testEndpoint('/api/data/final-scan?limit=5', 'Final Scan');

        console.log('\n' + '='.repeat(60));
        console.log('Tests completed!');
    } catch (error) {
        console.error('\nTest failed:', error.message);
        process.exit(1);
    }
}

runTests();



