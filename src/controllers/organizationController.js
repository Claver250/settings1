const Organization = require('../models/Organization');
const User = require('../models/User');
const storageService = require('../services/storageService');

// Get current organization settings
exports.getOrganizationProfile = async (req, res) => {
    try {
        // 1. Guard: Ensure the user object was attached by Passport/Auth middleware
        if (!req.user) {
            return res.status(401).json({ message: 'Access Denied. Missing authentication context.' });
        }
        
        // 2. Extract the ID securely (adding a fallback just in case your token mapping varies)
        const targetOrgID = req.user.orgID || req.user.organizationId;
        
        // 3. Guard: Prevent passing 'undefined' to the database
        if (!targetOrgID) {
            return res.status(400).json({ message: 'Invalid request. No organization ID bound to this user.' });
        }
        
        // 4. Safe Database Query
        const org = await Organization.findByPk(targetOrgID);
        
        if (!org) {
            return res.status(404).json({ message: 'Organization workspace not found.' });
        }

        // 5. Successful Response
        return res.status(200).json({ org });

    } catch (error) {
        console.error('Error fetching org profile:', error);
        return res.status(500).json({ message: 'Internal server error.' });
    }
};

// Update profile metadata and notification toggles
exports.updateOrganizationProfile = async (req, res) => {
    try {
        const { name, deploymentRegion, systemEmail } = req.body;
        const org = await Organization.findByPk(req.user.orgID);

        if (!org) return res.status(404).json({ message: 'Organization workspace not found.' });

        // Handle Branding/Logo upload
        if (req.file) {
            if (org.logoUrl) await storageService.deleteFile(org.logoUrl);
            org.logoUrl = await storageService.uploadFile(req.file);
        }

        if (name) org.name = name;
        if (deploymentRegion) org.deploymentRegion = deploymentRegion;
        if (systemEmail) org.systemEmail = systemEmail;

        await org.save();
        return res.status(200).json({ message: 'Profile updated successfully.', org });
    } catch (error) {
        console.error('Error updating metadata:', error);
        return res.status(500).json({ message: 'Internal server error.' });
    }
};

exports.updateNotificationSettings = async (req, res) => {
    try {
        const { notifySystemOutages, notifyUsageCaps, notifyWeeklyAnalytics } = req.body;
        const org = await Organization.findByPk(req.user.orgID);

        if (!org) return res.status(404).json({ message: 'Organization workspace not found.' });

        // Update toggles only if provided in the body
        if (typeof notifySystemOutages !== 'undefined') org.notifySystemOutages = notifySystemOutages;
        if (typeof notifyUsageCaps !== 'undefined') org.notifyUsageCaps = notifyUsageCaps;
        if (typeof notifyWeeklyAnalytics !== 'undefined') org.notifyWeeklyAnalytics = notifyWeeklyAnalytics;

        await org.save();
        return res.status(200).json({ message: 'Notification settings updated.', org });
    } catch (error) {
        console.error('Error updating notifications:', error);
        return res.status(500).json({ message: 'Internal server error.' });
    }
};