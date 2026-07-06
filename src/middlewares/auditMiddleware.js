const AuditLog = require('../models/auditLog');

/**
 * Higher-order middleware to handle security audit tracking dynamically.
 * @param {string} eventType - The core enum value (e.g., 'PASSWORD_CHANGED', '2FA_ENABLED')
 */
const auditEvent = (eventType) => {
    return async (req, res, next) => {
        // Capture device metadata before proceeding down the middleware chain
        const ipAddress = req.ip || '0.0.0.0';
        const browser = req.useragent?.browser || 'Unknown';
        const device = req.useragent?.os || 'Unknown';

        // Listen for the 'finish' event which triggers once the response has been sent to the user
        res.on('finish', async () => {
            try {
                // Determine if the operation was successful based on the HTTP status code
                const isSuccess = res.statusCode >= 200 && res.statusCode < 300;
                
                let finalEventType = eventType;
                let userID = req.user?.id || null;
                let metadata = {};

                // Adjust logging behaviors based on specific edge-case scenarios
                if (eventType === 'PASSWORD_CHANGED') {
                    if (!isSuccess) {
                        metadata.reason = 'Failed password change attempt';
                    }
                }

                if (eventType === 'LOGIN_SUCCESS' && !isSuccess) {
                    // Automatically flip status to LOGIN_FAILED if the auth endpoint returned an error
                    finalEventType = 'LOGIN_FAILED';
                    metadata.attemptedEmail = req.body?.email;
                    metadata.reason = 'Invalid credentials or failed 2FA verification';
                }

                // Append the entry to the database
                await AuditLog.create({
                    userID,
                    eventType: finalEventType,
                    ipAddress,
                    browser,
                    device,
                    metadata: Object.keys(metadata).length ? metadata : null
                });

            } catch (error) {
                // Log the logging error quietly so it doesn't interrupt or crash the live server thread
                console.error('Audit Logging Middleware System Failure:', error);
            }
        });

        next();
    };
};

module.exports = auditEvent;