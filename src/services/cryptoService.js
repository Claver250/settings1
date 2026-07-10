const crypto = require('crypto');

/**
 * Generates an opaque, secure REST token pair.
 * Returns the plain-text key (shown only once) and its corresponding hash (stored in DB).
 * @returns {Object} { rawKey, keyHash, hint }
 */
exports.createNewTokenPair = () => {
    // Generate high-entropy string tokens
    const segment = crypto.randomBytes(24).toString('hex'); // 48 character security block
    const rawKey = `ts_live_${segment}`;

    // Compute a one-way secure cryptographic hash
    const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex');

    // Extract visual boundary tokens for tracking lists (e.g. "ts_live_...4a8b")
    const hint = `ts_live_...${rawKey.slice(-4)}`;

    return {
        rawKey,
        keyHash,
        hint
    };
};