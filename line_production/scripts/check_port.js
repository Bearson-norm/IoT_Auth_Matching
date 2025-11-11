/**
 * Script untuk mengecek port yang sedang digunakan
 */

const net = require('net');

function checkPort(port, host = 'localhost') {
    return new Promise((resolve) => {
        const server = net.createServer();
        
        server.listen(port, host, () => {
            server.once('close', () => {
                resolve({ available: true, port, host });
            });
            server.close();
        });
        
        server.on('error', (err) => {
            if (err.code === 'EADDRINUSE') {
                resolve({ available: false, port, host, error: 'Port already in use' });
            } else {
                resolve({ available: false, port, host, error: err.message });
            }
        });
    });
}

async function findAvailablePort(startPort = 3000, maxPort = 3010) {
    for (let port = startPort; port <= maxPort; port++) {
        const result = await checkPort(port);
        if (result.available) {
            return result;
        }
    }
    return null;
}

async function main() {
    const args = process.argv.slice(2);
    const port = args[0] ? parseInt(args[0]) : 3000;
    
    console.log(`Checking port ${port}...`);
    const result = await checkPort(port);
    
    if (result.available) {
        console.log(`✅ Port ${port} is available`);
        process.exit(0);
    } else {
        console.log(`❌ Port ${port} is already in use`);
        console.log(`\nSearching for available port...`);
        
        const available = await findAvailablePort(port + 1, port + 10);
        if (available) {
            console.log(`✅ Port ${available.port} is available`);
            console.log(`\n💡 You can use this port by setting:`);
            console.log(`   $env:PORT=${available.port}  # PowerShell`);
            console.log(`   export PORT=${available.port}  # Linux/Mac`);
        } else {
            console.log(`❌ No available port found in range ${port + 1}-${port + 10}`);
        }
        process.exit(1);
    }
}

if (require.main === module) {
    main();
}

module.exports = { checkPort, findAvailablePort };



