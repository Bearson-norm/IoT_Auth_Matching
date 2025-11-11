const mqtt = require('mqtt');
const database = require('./database');
const config = require('./config');

class MQTTClient {
    constructor() {
        this.client = null;
        this.connected = false;
    }

    connect() {
        return new Promise((resolve, reject) => {
            const options = {
                host: config.mqtt.host,
                port: config.mqtt.port,
                clientId: config.mqtt.clientId || `production_client_${Date.now()}`,
                reconnectPeriod: 5000,
                connectTimeout: 10000,
                ...(config.mqtt.username && config.mqtt.password ? {
                    username: config.mqtt.username,
                    password: config.mqtt.password
                } : {})
            };

            const brokerUrl = `mqtt://${options.host}:${options.port}`;
            console.log(`Connecting to MQTT broker: ${brokerUrl}`);

            this.client = mqtt.connect(brokerUrl, options);

            this.client.on('connect', () => {
                this.connected = true;
                console.log('MQTT client connected');
                resolve();
            });

            this.client.on('error', (error) => {
                console.error('MQTT error:', error);
                this.connected = false;
                reject(error);
            });

            this.client.on('close', () => {
                console.log('MQTT connection closed');
                this.connected = false;
            });

            this.client.on('reconnect', () => {
                console.log('MQTT reconnecting...');
            });

            this.client.on('offline', () => {
                console.log('MQTT client offline');
                this.connected = false;
            });
        });
    }

    async publish(topic, message, processType) {
        return new Promise((resolve, reject) => {
            if (!this.connected) {
                const error = new Error('MQTT client not connected');
                database.insertMqttLog({
                    process_type: processType,
                    topic: topic,
                    message: JSON.stringify(message),
                    status: 'failed - not connected'
                }).catch(err => console.error('Error logging MQTT:', err));
                reject(error);
                return;
            }

            const messageStr = typeof message === 'string' ? message : JSON.stringify(message);
            const options = {
                qos: config.mqtt.qos || 1,
                retain: config.mqtt.retain || false
            };

            this.client.publish(topic, messageStr, options, async (error) => {
                const logData = {
                    process_type: processType,
                    topic: topic,
                    message: messageStr,
                    status: error ? 'failed' : 'success'
                };

                try {
                    await database.insertMqttLog(logData);
                } catch (err) {
                    console.error('Error logging MQTT:', err);
                }

                if (error) {
                    console.error('MQTT publish error:', error);
                    reject(error);
                } else {
                    console.log(`MQTT message published to ${topic}:`, messageStr);
                    resolve();
                }
            });
        });
    }

    async publishStartProduction(data) {
        const topic = config.mqtt.topics.start || 'production/start';
        const message = {
            type: 'production_start',
            production_leader: data.production_leader,
            mo_number: data.mo_number,
            sku_name: data.sku_name,
            authenticity_first: data.authenticity_first,
            roll_number: data.roll_number || 1,
            timestamp: new Date().toISOString()
        };
        return this.publish(topic, message, 'start');
    }

    async publishEndProduction(data) {
        const topic = config.mqtt.topics.end || 'production/end';
        const message = {
            type: 'production_end',
            production_leader: data.production_leader,
            mo_number: data.mo_number,
            sku_name: data.sku_name,
            authenticity_last: data.authenticity_last,
            roll_number: data.roll_number,
            timestamp: new Date().toISOString()
        };
        return this.publish(topic, message, 'end');
    }

    async publishChangeover(data) {
        const topic = config.mqtt.topics.changeover || 'production/changeover';
        const message = {
            type: 'production_changeover',
            mo_number: data.mo_number,
            sku_name: data.sku_name,
            authenticity_initial: data.authenticity_initial,
            roll_number: data.roll_number,
            timestamp: new Date().toISOString()
        };
        return this.publish(topic, message, 'changeover');
    }

    disconnect() {
        if (this.client) {
            this.client.end();
            this.connected = false;
            console.log('MQTT client disconnected');
        }
    }

    isConnected() {
        return this.connected;
    }
}

module.exports = new MQTTClient();






