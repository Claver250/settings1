const { enqueueWebhook } = require('../queues/webhook.queue');
const { ALLOWED_WEBHOOK_EVENTS } = require('../constants/events');

/**
 * Schedules a background webhook event transmission task.
 * @param {string} orgID - Scope boundary tenant key.
 * @param {string} eventType - The target validation type string.
 * @param {Object} data - Contextual JSON object data footprint.
 */
exports.triggerEvent = async (orgID, eventType, data) => {
    // Defend against arbitrary event registrations runtime anomalies
    if (!ALLOWED_WEBHOOK_EVENTS.includes(eventType)) {
        console.error(`Rejected unauthorized system event signature execution: ${eventType}`);
        return false;
    }

    try {
        // Drop straight into the asynchronous multi-process Bull queue pipeline
        await enqueueWebhook(orgID, eventType, data);
        return true;
    } catch (error) {
        console.error(`Failed to execute webhook dispatch abstraction for Org: ${orgID}`, error);
        return false;
    }
};