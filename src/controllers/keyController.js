const ApiKey = require('../models/apiKeys');
const Organization = require('../models/Organization');
const cryptoService = require('../services/cryptoService');

// List keys belonging to the current organization context
exports.getApiKeys = async (req, res) => {
    const { orgID } = req.user;

    try {
        const keys = await ApiKey.findAll({
            where: { orgID, isActive: true },
            attributes: ['keyID', 'name', 'keyHint', 'createdAt', 'lastUsedAt'],
            order: [['createdAt', 'DESC']]
        });
        return res.status(200).json({ keys });
    } catch (error) {
        console.error('Error fetching API keys:', error);
        return res.status(500).json({ message: 'Internal server error.' });
    }
};

// Create a new secure API Key
exports.generateApiKey = async (req, res) => {
    // const { orgID } = req.user;

    try {
        const { name } = req.body;
        const org = await Organization.findByPk(req.user.orgID);

        if (!org) return res.status(404).json({ message: 'Organization workspace not found.' });
        // Generate a plain-text key (e.g. ts_live_abc123...) and its SHA-256 hash
        const { rawKey, keyHash, hint } = cryptoService.createNewTokenPair();

        const newKeyRecord = await ApiKey.create({
            orgID: req.user.orgID,
            name: name || 'Product Primary',
            keyHint: hint,
            keyHash: keyHash
        });

        // CRITICAL: Send back the rawKey inside the payload ONLY ONCE. 
        // It cannot be retrieved later from the database.
        return res.status(201).json({
            message: 'API Key generated successfully.',
            keyID: newKeyRecord.keyID,
            name: newKeyRecord.name,
            keyHint: newKeyRecord.keyHint,
            secretKey: rawKey 
        });
    } catch (error) {
        console.error('Error generating API key:', error);
        return res.status(500).json({ message: 'Internal server error.' });
    }
};

exports.refreshApiKey = async (req, res) => {
    try {
        const { keyID } = req.body; // The ID of the key to rotate

        // 1. Verify the key belongs to the current user's organization
        const oldKey = await ApiKey.findOne({ 
            where: { keyID, orgID: req.user.orgID } 
        });

        if (!oldKey) {
            return res.status(404).json({ message: 'API key not found.' });
        }

        // 2. Generate a new key pair
        const { rawKey, keyHash, hint } = cryptoService.createNewTokenPair();

        // 3. Update the existing record with the new credentials
        // (Alternatively, you could delete the old record and create a new one)
        await oldKey.update({
            keyHash: keyHash,
            keyHint: hint,
            // Keep the same name/metadata
        });

        return res.status(200).json({
            message: 'API Key refreshed successfully.',
            keyID: oldKey.keyID,
            keyHint: hint,
            secretKey: rawKey // Send the new key ONCE
        });
    } catch (error) {
        console.error('Error refreshing API key:', error);
        return res.status(500).json({ message: 'Internal server error.' });
    }
};

// Revoke/Delete an API key
exports.revokeApiKey = async (req, res) => {
    try {
        const { keyID } = req.params;
        const orgID = req.user.orgID;
        const apiKey = await ApiKey.findOne({ where: { keyID, orgID } });
        if (!apiKey) {
            return res.status(404).json({ message: 'API Key not found or already deleted.' });
        }

        await apiKey.destroy();
        return res.status(200).json({ message: 'API Key successfully revoked.' });
    } catch (error) {
        console.error('Error revoking API key:', error);
        return res.status(500).json({ message: 'Internal server error.' });
    }
};