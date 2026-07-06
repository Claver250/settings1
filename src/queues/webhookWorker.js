const axios = require('axios');
const crypto = require('crypto');
const redisConfig = require('../config/redis');
const Queue = require('bull');
const Webhook = require('../models/Webhook');

const workerQueue = new Queue('webhook-delivery', {
    redis: {
        host: redisConfig.host || '127.0.0.1',
        port: redisConfig.port || 6379,
        password: redisConfig.password || undefined
    }
});

// Register the asynchronous worker consumer engine
workerQueue.process(async (job) => {
    const { orgID, eventType, payload } = job.data;

    try {
        // Find active endpoints within this organization subscribed to this specific event
        const matchingEndpoints = await Webhook.findAll({
            where: {
                orgID,
                isActive: true
            }
        });

        // Filter endpoints that are listening to this specific event type string
        const targetEndpoints = matchingEndpoints.filter(wh => 
            wh.events.includes(eventType)
        );

        if (targetEndpoints.length === 0) return;

        // Process dispatch calls concurrently
        const deliveryPromises = targetEndpoints.map(async (endpoint) => {
            const stringifiedPayload = JSON.stringify(payload);

            // Generate an asymmetric signature payload match (X-Hub-Signature-256 style)
            const signature = crypto
                .createHmac('sha256', endpoint.secret)
                .update(stringifiedPayload)
                .digest('hex');

            return axios.post(endpoint.url, stringifiedPayload, {
                headers: {
                    'Content-Type': 'application/json',
                    'User-Agent': 'CampusSafe-Webhook-Engine/1.0',
                    'X-CampusSafe-Signature-256': signature,
                    'X-CampusSafe-Event': eventType
                },
                timeout: 8000 // Terminate connection if endpoint hangs for more than 8 seconds
            });
        });

        // Wait for all HTTP endpoints to acknowledge delivery
        await Promise.all(deliveryPromises);

    } catch (error) {
        console.error(`Webhook Job Error [ID: ${job.id}] - Event: ${eventType}:`, error.message);
        // Throwing structural errors alerts Bull to initiate its exponential retry backoff routine
        throw error;
    }
});

console.log(' Webhook Background Worker Thread is active and listening for events.');

module.exports = workerQueue;