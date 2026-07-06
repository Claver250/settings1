const crypto = require('crypto');
const ApiKey = require('../models/ApiKey');

const apiKeyAuth = async (req, res, next) => {
    // Look for the token inside custom security headers
    const rawKey = req.headers['x-api-key'];

    if (!rawKey) {
        return res.status(401).json({ error: 'Access denied. No API Key provided via X-API-Key header.' });
    }

    try {
        // Hash the incoming raw token to safely match it against database storage
        const hashedKey = crypto.createHash('sha256').update(rawKey).digest('hex');

        // Look up the active key record
        const apiKeyRecord = await ApiKey.findOne({
            where: {
                keyHash: hashedKey,
                isActive: true
            }
        });

        if (!apiKeyRecord) {
            return res.status(401).json({ error: 'Invalid or revoked API key.' });
        }

        // Inject organization context directly into the request lifecycle
        req.user = {
            orgID: apiKeyRecord.orgID,
            isApiKeySession: true
        };

        // Asynchronously update the usage timestamp without blocking the request thread
        apiKeyRecord.lastUsedAt = new Date();
        await apiKeyRecord.save().catch(err => console.error('Failed to save key usage timestamp:', err));

        return next();
    } catch (error) {
        console.error('API Key Authentication Pipeline Failure:', error);
        return res.status(500).json({ error: 'Internal server error during credential verification.' });
    }
};

module.exports = apiKeyAuth;