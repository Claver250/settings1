const { Op } = require('sequelize');
const Session = require('../models/session');
const AuditLog = require('../models/auditLog');

// ==========================================
// 1. GET ALL ACTIVE SESSIONS
// ==========================================
exports.getActiveSessions = async (req, res) => {
    const userID = req.user.id; 
    // The current active session context can be passed from your token validation middleware 
    // (e.g., req.sessionID or decoded from your JWT payload)
    const currentSessionID = req.currentSessionID || null; 

    try {
        const sessions = await Session.findAll({
            where: { userID },
            order: [['lastActive', 'DESC']]
        });

        // Map through sessions to format them and inject the "isCurrent" flag for the UI badge
        const sessionList = sessions.map(session => {
            const sessionData = session.toJSON();
            
            // Strip out sensitive token hashes before sending to the client
            delete sessionData.tokenHash; 

            return {
                ...sessionData,
                isCurrent: sessionData.sessionID === currentSessionID
            };
        });

        return res.status(200).json({
            message: 'Active sessions retrieved successfully',
            sessions: sessionList
        });
    } catch (error) {
        console.error('Error fetching active sessions:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

// ==========================================
// 2. REVOKE A SPECIFIC SESSION (Logout Target Device)
// ==========================================
exports.revokeSession = async (req, res) => {
    const { sessionID } = req.params; // The ID of the session to terminate passed in the URL
    const userID = req.user.id;

    try {
        const session = await Session.findOne({ where: { sessionID, userID } });
        
        if (!session) {
            return res.status(404).json({ message: 'Session not found or already expired' });
        }

        // Delete the session record to invalidate it
        await session.destroy();

        // Log the security event
        await AuditLog.create({
            userID,
            eventType: '2FA_DISABLED', // You can map this to a custom 'SESSION_REVOKED' event type if expanded
            ipAddress: req.ip || '0.0.0.0',
            browser: req.useragent?.browser || 'Unknown',
            device: req.useragent?.os || 'Unknown',
            metadata: { revokedDevice: `${session.device} (${session.browser})` }
        });

        return res.status(200).json({ message: 'Device session revoked successfully' });
    } catch (error) {
        console.error('Error revoking session:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

// ==========================================
// 3. REVOKE ALL OTHER SESSIONS (Global Sign-out Except Current)
// ==========================================
exports.revokeAllOtherSessions = async (req, res) => {
    const userID = req.user.id;
    const currentSessionID = req.currentSessionID;

    if (!currentSessionID) {
        return res.status(400).json({ message: 'Current session context missing' });
    }

    try {
        // Delete all records matching this user except the one they are currently using
        const deletedCount = await Session.destroy({
            where: {
                userID,
                sessionID: {
                    [Op.ne]: currentSessionID // Sequelize Not Equal operator
                }
            }
        });

        // Log the global sign-out action
        await AuditLog.create({
            userID,
            eventType: 'LOG_EXPORTED', // Map to an appropriate tracking enum or custom event
            ipAddress: req.ip || '0.0.0.0',
            browser: req.useragent?.browser || 'Unknown',
            device: req.useragent?.os || 'Unknown',
            metadata: { terminatedSessionsCount: deletedCount }
        });

        return res.status(200).json({ 
            message: `Successfully signed out of ${deletedCount} other device(s)` 
        });
    } catch (error) {
        console.error('Error revoking other sessions:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};