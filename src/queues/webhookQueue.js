const Queue = require('bull');
const { createClient } = require('../config/redis'); // Import our multiplexer function

// Instantiate the distinct message queue bucket using our Redis factory
const webhookQueue = new Queue('webhook-delivery', {
    // Pass the factory function so Bull sets up isolated connections for client, subscriber, and bclient
    createClient: (type) => createClient(type),
    defaultJobOptions: {
        attempts: 5, // Retry up to 5 times if the receiver's server is down
        backoff: {
            type: 'exponential',
            delay: 1000 // Wait 1s, then 2s, 4s, 8s, 16s before failing completely
        },
        removeOnComplete: true, // Auto-purge jobs from Redis cache upon success to save RAM
        removeOnFail: false     // Keep failed payloads for dashboard visibility/manual retry triggers
    }
});

/**
 * Dispatches an event payload to the worker pool.
 * @param {string} orgID - The tenant scope identifier.
 * @param {string} eventType - e.g., 'call.complete' or 'balance.low'
 * @param {Object} data - The core payload body JSON object.
 */
const enqueueWebhook = async (orgID, eventType, data) => {
    try {
        await webhookQueue.add({
            orgID,
            eventType,
            payload: {
                event: eventType,
                created: Math.floor(Date.now() / 1000),
                data: data
            }
        });
    } catch (error) {
        console.error('Failed to stage job inside Redis Webhook Queue:', error);
    }
};

module.exports = {
    webhookQueue,
    enqueueWebhook
};