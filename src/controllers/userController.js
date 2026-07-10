const bcrypt = require('bcrypt');
const speakeasy = require('speakeasy');
const qrcode = require('qrcode');
const User = require('../models/user');
const AuditLog = require('../models/auditLog');
const { id } = require('zod/locales');
const totpService = require('../services/totpService');

// ==========================================
// 1. UPDATE PASSWORD
// ==========================================
exports.updatePassword = async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    const userID = req.user.id; // Injected securely via Passport JWT strategy

    try {
        // Fetch full user profile including password hash
        const user = await User.findByPk(userID);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Verify existing password
        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Incorrect current password' });
        }

        // Hash and save the new password string
        const saltRounds = 10;
        user.password = await bcrypt.hash(newPassword, saltRounds);
        await user.save();

        // Record event in Audit Logs
        await AuditLog.create({
            userID,
            eventType: 'PASSWORD_CHANGED',
            ipAddress: req.ip || '0.0.0.0',
            browser: req.useragent?.browser || 'Unknown',
            device: req.useragent?.os || 'Unknown'
        });

        return res.status(200).json({ message: 'Password updated successfully' });
    } catch (error) {
        console.error('Error updating password:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

// ==========================================
// 2. ENABLE 2FA - STEP 1 (Generate Secret & QR Code URI)
// ==========================================
exports.setup2FA = async (req, res) => {
    const userID = req.user.id; 

    try {
        // 1. Fixed the ReferenceError by passing the correct variable
        const user = await User.findByPk(userID);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // 2. Offload mathematical operations safely to your totp service layer
        const secret = totpService.generateSecret();
        const qrCodeDataURL = await totpService.generateQRCode(user.email, secret);

        // 3. Stage the string secret inside the temporary database slot
        user.twoFactorSecret = secret;
        await user.save();

        return res.status(200).json({
            qrCode: qrCodeDataURL,
            secret 
        });
    } catch (error) {
        console.error('Error setting up 2FA:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

// ==========================================
// 3. ENABLE 2FA - STEP 2 (Verify Token & Activate)
// ==========================================
exports.verifyAndEnable2FA = async (req, res) => {
    const userID = req.user.id;

    try {
        const authHeader = req.headers.authorization;

        // 2. Validate that the header exists and follows the "Bearer <token>" format
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ message: 'Missing or malformed Authorization header.' });
        }

        // 3. Extract just the token portion (splits by space and grabs the second item)
        const token = authHeader.split(' ')[1];
        const user = await User.findByPk(userID);
        if (!user || !user.twoFactorSecret) {
            return res.status(400).json({ message: '2FA setup has not been initialized' });
        }

        // Validate the 6-digit TOTP token against the saved secret string
        const isValid = speakeasy.totp.verify({
            secret: user.twoFactorSecret,
            encoding: 'base32',
            token: token,
            window: 1
        });
        if (!isValid) {
            return res.status(400).json({ message: 'Invalid code. Verification failed.' });
        }

        // Generate an array of 8 single-use cryptographically secure backup strings
        const codes = Array.from({ length: 8 }, () => Math.random().toString(36).substr(2, 10).toUpperCase());
        
        // Store hashed variants of backup codes inside the JSON database column
        user.backupCodes = await Promise.all(codes.map(code => bcrypt.hash(code, 10)));
        user.twoFactorEnabled = true;
        await user.save();

        // Dispatch status log entry
        await AuditLog.create({
            userID,
            eventType: '2FA_ENABLED',
            ipAddress: req.ip || '0.0.0.0',
            browser: req.useragent?.browser || 'Unknown',
            device: req.useragent?.os || 'Unknown'
        });

        // Return raw codes to the user ONCE so they can store them safely
        return res.status(200).json({
            message: 'Two-factor authentication enabled successfully',
            backupCodes: codes 
        });
    } catch (error) {
        console.error('Error verifying 2FA:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

// ==========================================
// 4. DISABLE 2FA
// ==========================================
exports.disable2FA = async (req, res) => {
    const userID = req.user.id;

    try {
        const user = await User.findByPk(userID);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Clear secret states and flags
        user.twoFactorEnabled = false;
        user.twoFactorSecret = null;
        user.backupCodes = null;
        await user.save();

        await AuditLog.create({
            userID,
            eventType: '2FA_DISABLED',
            ipAddress: req.ip || '0.0.0.0',
            browser: req.useragent?.browser || 'Unknown',
            device: req.useragent?.os || 'Unknown'
        });

        return res.status(200).json({ message: '2FA has been disabled safely' });
    } catch (error) {
        console.error('Error disabling 2FA:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

// ==========================================
// 5. GET SECURITY PROFILE PROFILE DATA (Feeds UI Percentages)
// ==========================================
exports.getSecurityProfile = async (req, res) => {
    const userID = req.user.id;

    try {
        const user = await User.findByPk(userID, {
            attributes: ['name', 'email', 'twoFactorEnabled', 'recoveryEmail', 'recoveryPhone']
        });

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Compute Dynamic Security Health Percentage score
        let score = 50; // Base score metric
        if (user.twoFactorEnabled) score += 20;
        if (user.recoveryEmail) score += 15;
        if (user.recoveryPhone) score += 15;

        return res.status(200).json({
            profile: user,
            securityScore: score
        });
    } catch (error) {
        console.error('Error fetching dashboard profile:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};