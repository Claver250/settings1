const Webhook = require('../models/Webhook');
const crypto = require('crypto');

// Get all endpoints configured for this organization workspace
exports.getWebhooks = async (req, res) => {
    try {
        const webhooks = await Webhook.findAll({
            where: { orgID },
            order: [['createdAt', 'DESC']]
        });
        return res.status(200).json({ webhooks });
    } catch (error) {
        console.error('Error fetching webhooks:', error);
        return res.status(500).json({ message: 'Internal server error.' });
    }
};

// Add a brand new endpoint
exports.addWebhookEndpoint = async (req, res) => {
    const { orgID } = req.user;
    const { url, events } = req.body;

    if (!url) {
        return res.status(400).json({ message: 'Target destination URL is required.' });
    }

    try {
        // Generate a random high-entropy secret hook signature string (whsec_...)
        const signingSecret = 'whsec_' + crypto.randomBytes(24).toString('hex');

        const newWebhook = await Webhook.create({
            orgID,
            url,
            secret: signingSecret,
            events: events || ['call.complete'], // Default fallback event matching mockup
            isActive: true
        });

        return res.status(201).json({
            message: 'Webhook endpoint added successfully.',
            webhook: newWebhook
        });
    } catch (error) {
        console.error('Error adding webhook:', error);
        return res.status(500).json({ message: 'Internal server error.' });
    }
};

// Toggle webhook status (Active/Live vs Paused) or change event subscriptions
exports.updateWebhook = async (req, res) => {
    const { orgID } = req.user;
    const { webhookID } = req.params;
    const { url, events, isActive } = req.body;

    try {
        const webhook = await Webhook.findOne({ where: { webhookID, orgID } });
        if (!webhook) {
            return res.status(404).json({ message: 'Webhook endpoint not found.' });
        }

        if (url) webhook.url = url;
        if (events) webhook.events = events;
        if (typeof isActive !== 'undefined') webhook.isActive = isActive;

        await webhook.save();
        return res.status(200).json({ message: 'Webhook updated successfully.', webhook });
    } catch (error) {
        console.error('Error updating webhook:', error);
        return res.status(500).json({ message: 'Internal server error.' });
    }
};

// Remove a webhook endpoint
exports.deleteWebhook = async (req, res) => {
    const { orgID } = req.user;
    const { webhookID } = req.params;

    try {
        const webhook = await Webhook.findOne({ where: { webhookID, orgID } });
        if (!webhook) {
            return res.status(404).json({ message: 'Webhook configuration not found.' });
        }

        await webhook.destroy();
        return res.status(200).json({ message: 'Webhook endpoint removed.' });
    } catch (error) {
        console.error('Error deleting webhook:', error);
        return res.status(500).json({ message: 'Internal server error.' });
    }
};