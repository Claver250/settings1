const express = require('express');
const router = express.Router();
const passport = require('passport');

// Controllers
const authController = require('../controllers/authController');

// Middlewares
const auditEvent = require('../middlewares/auditMiddleware');
const authenticate = require('../middlewares/authMiddleware');

// ==========================================
// 1. STANDARD LOCAL AUTHENTICATION
// ==========================================

/**
 * @route   POST /api/auth/signup
 * @desc    Register a new manual account
 */
router.post(
    '/signup', 
    authController.signUp
);

/**
 * @route   POST /api/auth/login
 * @desc    Log in via email/password credentials
 * @note    The auditEvent middleware handles both LOGIN_SUCCESS and LOGIN_FAILED tracking internally
 */
router.post(
    '/login', 
    auditEvent('LOGIN_SUCCESS'), 
    authController.login
);

// ==========================================
// 2. GOOGLE OAUTH FLOW
// ==========================================

/**
 * @route   GET /api/auth/google
 * @desc    Triggers the Google OAuth consent screen redirect
 */
router.get(
    '/google',
    passport.authenticate('google', { scope: ['profile', 'email'] })
);

/**
 * @route   GET /api/auth/google/callback
 * @desc    Google API redirection endpoint following successful authorization handshakes
 */
router.get(
    '/google/callback',
    passport.authenticate('google', { session: false, failureRedirect: '/login' }),
    async (req, res) => {
        try {
            // Passport passes user context and token together inside req.user via our strategy done() callback
            const { token, user } = req.user;

            // In production, it is best practice to pass this app token to the frontend client 
            // via safe HTTP-Only cookies or a temporary URL query string redirect:
            return res.redirect(`http://localhost:3000/auth-success?token=${token}&user=${encodeURIComponent(JSON.stringify(user))}`);
        } catch (error) {
            console.error('OAuth callback execution failure:', error);
            return res.status(500).json({ message: 'Internal Server Error' });
        }
    }
);

// ==========================================
// 3. SECURE SESSION / SANITY CHECKS
// ==========================================

/**
 * @route   GET /api/auth/me
 * @desc    Verify current validation token and return fresh profile snapshot
 */
router.get(
    '/me', 
    authenticate, 
    (req, res) => {
        return res.status(200).json({ valid: true, user: req.user });
});

module.exports = router;