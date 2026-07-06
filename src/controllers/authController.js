const passport = require('passport');
const bcrypt = require('bcrypt');
const User = require('../models/user');
const Organization = require('../models/organization');
const Session = require('../models/session');
const AuditLog = require('../models/auditLog');
const sequelize = require('../config/database');
const { generateToken } = require('../utils/token');
const { userSchema , loginSchema} = require('../validators/userSchema');
const geoipService = require('../services/geoipService');

// ==========================================
// 1. SIGN UP CONTROLLER
// ==========================================
exports.signUp = async (req, res) => {
    const { name, email, password, orgName } = req.body;

    const t = await sequelize.transaction();

    try {
        // Validate request body
        const { error } = userSchema.validate({ name, email, password });
        if (error) {
            return res.status(400).json({ message: error.details[0].message });
        }

        // Check if the user already exists
        const existingUser = await User.findOne({ where: { email }, transaction: t });
        if (existingUser) {
            await t.rollback();
            return res.status(400).json({ message: 'User already exists' });
        }

        // Hash password before saving it to the database
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        const newOrg = await Organization.create({
            name: orgName
        }, { transaction: t });

        // Create the new user record
        const newUser = await User.create({ 
            name, 
            email, 
            password: hashedPassword ,
            orgID: newOrg.orgID // Associate the user with the newly created organization
        }, { transaction: t });

        // Log the security event
        await AuditLog.create({
            userID: newUser.id,
            eventType: 'LOGIN_SUCCESS', // Or define an 'ACCOUNT_CREATED' enum if preferred
            ipAddress: req.ip || '0.0.0.0',
            browser: req.useragent?.browser || 'Unknown',
            device: req.useragent?.os || 'Unknown'
        },{ transaction: t });

        await t.commit();

        // Strip password out of the response payload for security
        const userResponse = newUser.toJSON();
        delete userResponse.password;

        return res.status(201).json({ 
            message: 'User created successfully', 
            user: userResponse 
        });
    } catch (error) {
        console.error('Error during sign-up:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

// ==========================================
// 2. LOCAL LOGIN CONTROLLER
// ==========================================
exports.login = (req, res, next) => {
    // Invoke Passport's local strategy dynamically
    passport.authenticate('local', { session: false }, async (err, user, info) => {
        const ipAddress = req.ip || '0.0.0.0';
        const browser = req.useragent?.browser || 'Unknown';
        const device = req.useragent?.os || 'Unknown';

        if (err) {
            return next(err);
        }

        // Handle failed credentials or missing accounts
        if (!user) {
            // Write to audit log for tracking brute-force dashboard metrics
            await AuditLog.create({
                userID: null, 
                eventType: 'LOGIN_FAILED',
                ipAddress,
                browser,
                device,
                metadata: { message: info?.message || 'Invalid credentials' }
            });
            return res.status(401).json({ message: info?.message || 'Invalid credentials' });
        }

        try {
            // Check if 2FA is active on this profile
            if (user.twoFactorEnabled) {
                // Return a partial status code requiring the frontend to show the OTP screen
                return res.status(200).json({
                    message: '2FA authentication required',
                    requires2FA: true,
                    userID: user.id // Provide reference identifier for step-2 verification
                });
            }

            // Standard Auth Path: Generate active application JWT
            const token = generateToken(user);

            // Dynamically lookup physical location using your service layer
            const locationString = geoipService.getLocationByIp(ipAddress);

            // Register this browser/IP combination into the active Session model
            const sessionRecord = await Session.create({
                userID: user.id,
                ipAddress,
                device,
                browser,
                location: locationString // Integrate geoip-lite service layer here later
            });

            // Commit a successful log entry
            await AuditLog.create({
                userID: user.id,
                eventType: 'LOGIN_SUCCESS',
                ipAddress,
                browser,
                device
            });

            // Filter sensitive info from response object
            const userResponse = user.toJSON();
            delete userResponse.password;
            delete userResponse.twoFactorSecret;

            return res.status(200).json({
                message: 'Login successful',
                token,
                sessionID: sessionRecord.sessionID, // Returned to track current device context
                user: userResponse
            });
        } catch (error) {
            console.error('Error during token generation:', error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    })(req, res, next); // Immediately invoke the Passport middleware with the request context
};

exports.googleLogin = passport.authenticate('google', {
    scope: ['profile', 'email'],
    session: false
});

// ==========================================
// 4. GOOGLE OAUTH CALLBACK CONTROLLER
// ==========================================
exports.googleCallback = (req, res, next) => {
    // Dynamic callback execution matching the local authentication pattern
    passport.authenticate('google', { session: false }, async (err, user, info) => {
        const ipAddress = req.ip || '0.0.0.0';
        const browser = req.useragent?.browser || 'Unknown';
        const device = req.useragent?.os || 'Unknown';

        if (err) {
            return next(err);
        }

        // Handle failed authentication rejections from Google
        if (!user) {
            await AuditLog.create({
                userID: null,
                eventType: 'LOGIN_FAILED',
                ipAddress,
                browser,
                device,
                metadata: { message: info?.message || 'Google authentication failed' }
            });
            return res.status(401).json({ message: info?.message || 'Google authentication failed' });
        }

        try {
            // Check if 2FA is active on this profile (Even Google users might require secondary local verification)
            if (user.twoFactorEnabled) {
                return res.status(200).json({
                    message: '2FA authentication required',
                    requires2FA: true,
                    userID: user.id
                });
            }

            // Generate active application JWT using your token utility tool
            const token = generateToken(user);

            // Dynamically lookup physical location using your service layer
            const locationString = geoipService.getLocationByIp(ipAddress);

            // Register this browser/IP combination into the active Session model
            const sessionRecord = await Session.create({
                userID: user.id,
                ipAddress,
                device,
                browser,
                location: locationString
            });

            // Commit a successful log entry tracking the social login variant
            await AuditLog.create({
                userID: user.id,
                eventType: 'LOGIN_SUCCESS',
                ipAddress,
                browser,
                device,
                metadata: { method: 'GOOGLE_OAUTH' }
            });

            // Filter sensitive info from response object
            const userResponse = user.toJSON();
            delete userResponse.password;
            delete userResponse.twoFactorSecret;

            // SPA Redirection Strategy: Delivers JWT safely to your decoupled frontend client context
            const frontendRedirectUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/callback?token=${token}&sessionID=${sessionRecord.sessionID}`;
            return res.redirect(frontendRedirectUrl);

        } catch (error) {
            console.error('Error during Google token generation callback workflows:', error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    })(req, res, next);
};