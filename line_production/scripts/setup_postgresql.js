/**
 * Setup Script untuk PostgreSQL Database
 * Script ini membantu setup database PostgreSQL untuk IoT Auth Matching System
 */

const { Pool } = require('pg');
const readline = require('readline');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function question(query) {
    return new Promise(resolve => rl.question(query, resolve));
}

async function setupPostgreSQL() {
    console.log('========================================');
    console.log('PostgreSQL Setup for IoT Auth Matching');
    console.log('========================================\n');

    // Get PostgreSQL admin credentials
    console.log('Masukkan kredensial PostgreSQL Admin (biasanya user "postgres"):');
    const adminHost = await question('Host [localhost]: ') || 'localhost';
    const adminPort = await question('Port [5432]: ') || '5432';
    const adminUser = await question('Admin User [postgres]: ') || 'postgres';
    const adminPassword = await question('Admin Password: ');

    if (!adminPassword) {
        console.error('\n❌ Error: Admin password diperlukan!');
        rl.close();
        process.exit(1);
    }

    // Connect as admin
    const adminPool = new Pool({
        host: adminHost,
        port: parseInt(adminPort),
        user: adminUser,
        password: adminPassword,
        database: 'postgres' // Connect to default database first
    });

    try {
        console.log('\n📡 Menghubungkan ke PostgreSQL...');
        await adminPool.query('SELECT NOW()');
        console.log('✅ Terhubung ke PostgreSQL\n');

        // Get database name
        const dbName = await question('Database Name [iot_auth_matching]: ') || 'iot_auth_matching';
        const appUser = await question('Application User [iot_app_user]: ') || 'iot_app_user';
        const appPassword = await question('Application Password: ');

        if (!appPassword) {
            console.error('\n❌ Error: Application password diperlukan!');
            rl.close();
            process.exit(1);
        }

        // Create database
        console.log(`\n📦 Membuat database "${dbName}"...`);
        try {
            await adminPool.query(`CREATE DATABASE ${dbName}`);
            console.log(`✅ Database "${dbName}" berhasil dibuat`);
        } catch (err) {
            if (err.code === '42P04') {
                console.log(`ℹ️  Database "${dbName}" sudah ada, melewati...`);
            } else {
                throw err;
            }
        }

        // Create user
        console.log(`\n👤 Membuat user "${appUser}"...`);
        try {
            await adminPool.query(`CREATE USER ${appUser} WITH PASSWORD '${appPassword}'`);
            console.log(`✅ User "${appUser}" berhasil dibuat`);
        } catch (err) {
            if (err.code === '42710') {
                console.log(`ℹ️  User "${appUser}" sudah ada, melewati...`);
                // Update password
                await adminPool.query(`ALTER USER ${appUser} WITH PASSWORD '${appPassword}'`);
                console.log(`✅ Password untuk user "${appUser}" telah diupdate`);
            } else {
                throw err;
            }
        }

        // Grant privileges
        console.log(`\n🔐 Memberikan permission...`);
        await adminPool.query(`GRANT ALL PRIVILEGES ON DATABASE ${dbName} TO ${appUser}`);
        console.log(`✅ Permission diberikan ke user "${appUser}"`);

        // Connect to new database to grant schema privileges
        adminPool.end();
        const dbPool = new Pool({
            host: adminHost,
            port: parseInt(adminPort),
            user: adminUser,
            password: adminPassword,
            database: dbName
        });

        await dbPool.query(`GRANT ALL ON SCHEMA public TO ${appUser}`);
        await dbPool.query(`ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO ${appUser}`);
        await dbPool.query(`ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO ${appUser}`);
        console.log(`✅ Schema permissions diberikan`);

        dbPool.end();

        // Update config
        console.log(`\n📝 Update konfigurasi...`);
        const fs = require('fs');
        const configPath = require('path').join(__dirname, 'config.js');
        let configContent = fs.readFileSync(configPath, 'utf8');

        // Update PostgreSQL config
        const pgConfig = {
            host: adminHost,
            port: parseInt(adminPort),
            database: dbName,
            user: appUser,
            password: appPassword
        };

        // Replace or add PostgreSQL config
        if (configContent.includes('postgresql:')) {
            // Update existing config
            configContent = configContent.replace(
                /postgresql:\s*\{[^}]*\}/s,
                `postgresql: ${JSON.stringify(pgConfig, null, 12).replace(/\n/g, '\n            ')}`
            );
        } else {
            // Add new config
            const insertPos = configContent.indexOf('database: {');
            if (insertPos > -1) {
                const before = configContent.substring(0, insertPos + 11);
                const after = configContent.substring(insertPos + 11);
                configContent = before + `\n        primary: 'postgresql',\n        postgresql: ${JSON.stringify(pgConfig, null, 12).replace(/\n/g, '\n        ')},\n        sqlite: ` + after.substring(after.indexOf('sqlite:'));
            }
        }

        fs.writeFileSync(configPath, configContent);
        console.log(`✅ Konfigurasi telah diupdate di ${configPath}`);

        console.log('\n========================================');
        console.log('✅ Setup PostgreSQL Selesai!');
        console.log('========================================');
        console.log(`\nDatabase: ${dbName}`);
        console.log(`User: ${appUser}`);
        console.log(`Host: ${adminHost}:${adminPort}`);
        console.log('\n💡 Tips:');
        console.log('   - Restart server untuk menggunakan PostgreSQL');
        console.log('   - Atau set environment variables:');
        console.log(`     DB_PRIMARY=postgresql`);
        console.log(`     PG_HOST=${adminHost}`);
        console.log(`     PG_PORT=${adminPort}`);
        console.log(`     PG_DATABASE=${dbName}`);
        console.log(`     PG_USER=${appUser}`);
        console.log(`     PG_PASSWORD=${appPassword}`);
        console.log('\n');

    } catch (error) {
        console.error('\n❌ Error:', error.message);
        if (error.code === '28P01') {
            console.error('   Password salah untuk admin user!');
        } else if (error.code === 'ECONNREFUSED') {
            console.error('   Tidak dapat terhubung ke PostgreSQL server!');
            console.error('   Pastikan PostgreSQL service berjalan.');
        } else {
            console.error('   Code:', error.code);
        }
        process.exit(1);
    } finally {
        rl.close();
    }
}

// Run setup
setupPostgreSQL().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
});



