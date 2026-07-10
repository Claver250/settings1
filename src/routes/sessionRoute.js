const express = require('express');
const router = express.Router();

// Controllers
const sessionController = require('../controllers/sessionController');

// Middlewares
const authenticate = require('../middlewares/authMiddleware');
const auditEvent = require('../middlewares/auditMiddleware');

// Apply the token authentication bouncer to all session management paths
router.use(authenticate);

/**
 * @route   GET /api/sessions
 * @desc    Get all active devices/sessions for the authenticated user
 */
router.get(
    '/', 
    sessionController.getActiveSessions
);

/**
 * @route   DELETE /api/sessions/:sessionID
 * @desc    Remote logout: Terminate a specific device session by its ID
 */
router.delete(
    '/:sessionID', 
    auditEvent('LOG_EXPORTED'), // Tracks the revocation event in the background
    sessionController.revokeSession
);

/**
 * @route   DELETE /api/sessions/purge/others
 * @desc    Global logout: Terminate all active device sessions except the current one
 */
router.delete(
    '/purge/others', 
    auditEvent('LOG_EXPORTED'), 
    sessionController.revokeAllOtherSessions
);

module.exports = router;