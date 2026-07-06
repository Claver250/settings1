const speakeasy = require('speakeasy');
const qrcode = require('qrcode');

/**
 * Generates a fresh, unique base32 secret key.
 * @returns {string} The raw secret token.
 */
exports.generateSecret = () => {
    const secret = speakeasy.generateSecret({ 
        name: 'CampusSafe' // Used as the default issuer
    });
    
    // We return the base32 version of the secret, which is standard for authenticator apps
    return secret.base32; 
};

/**
 * Creates a standard OTP Auth URI and converts it into a Base64 QR code image string.
 */
exports.generateQRCode = async (email, secret) => {
    try {
        const otpauthURL = speakeasy.otpauthURL({
            secret: secret,
            label: email,
            issuer: 'CampusSafe',
            encoding: 'base32'
        });
        
        return await qrcode.toDataURL(otpauthURL);
    } catch (error) {
        console.error('Failed to generate TOTP QR Code:', error);
        throw new Error('QR Code generation system failure');
    }
};

/**
 * Validates an incoming 6-digit passcode against the user's secret string.
 */
exports.verifyToken = (token, secret) => {
    if (!token || !secret) return false;
    
    return speakeasy.totp.verify({
        secret: secret,
        encoding: 'base32',
        token: token,
        window: 1 // Allows a 30-second window before and after for network lag
    });
};