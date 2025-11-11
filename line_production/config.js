module.exports = {
    server: {
        port: process.env.PORT || 3000,
        host: process.env.HOST || 'localhost'
    },
    database: {
        // Use PostgreSQL as primary, SQLite as fallback
        primary: process.env.DB_PRIMARY || 'postgresql', // 'postgresql' or 'sqlite'
        sqlite: {
            path: process.env.SQLITE_PATH || './data/production.db'
        },
        postgresql: {
            host: process.env.PG_HOST || 'localhost',
            port: process.env.PG_PORT || 5432,
            database: process.env.PG_DATABASE || 'iot_auth_matching',
            user: process.env.PG_USER || 'iot_app_user',
            password: process.env.PG_PASSWORD || 'secure_password_here'
        }
    },
    mqtt: {
        host: process.env.MQTT_HOST || 'localhost',
        port: process.env.MQTT_PORT || 1883,
        clientId: process.env.MQTT_CLIENT_ID || 'production_relay_client',
        username: process.env.MQTT_USERNAME || null,
        password: process.env.MQTT_PASSWORD || null,
        qos: parseInt(process.env.MQTT_QOS) || 1,
        retain: process.env.MQTT_RETAIN === 'true' || false,
        topics: {
            start: process.env.MQTT_TOPIC_START || 'production/oee/start',
            end: process.env.MQTT_TOPIC_END || 'production/oee/end',
            changeover: process.env.MQTT_TOPIC_CHANGEOVER || 'production/oee/changeover'
        }
    },
    warehouse: {
        baseURL: process.env.WAREHOUSE_API_URL || '',
        username: process.env.WAREHOUSE_USERNAME || 'foom',
        password: process.env.WAREHOUSE_PASSWORD || 'foom',
        timeout: parseInt(process.env.WAREHOUSE_TIMEOUT) || 30000
    },
    odoo: {
        baseURL: process.env.ODOO_API_URL || 'https://foomx.odoo.com',
        sessionId: process.env.ODOO_SESSION_ID || null,
        timeout: parseInt(process.env.ODOO_TIMEOUT) || 30000
    },
    externalAPI: {
        baseURL: process.env.EXTERNAL_API_URL || ''
    }
};




