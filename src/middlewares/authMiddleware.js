const jwt = require('jsonwebtoken');
const SECRET_KEY = process.env.JWT_SECRET;

const authenticate = (req, res, next) => {
    const authHeader = req.headers.authorization;

    // Fixed the typo from 'startWith' to 'startsWith'
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Access denied. No token provided.' });
    }

    const token = authHeader.split(' ')[1];

    try {
        const decoded = jwt.verify(token, SECRET_KEY);
        
        // Attach the fully decoded payload data to req.user for general access
        req.user = decoded; 
        
        // Critical hook: Extract and assign session contexts for session tracking
        // This makes req.currentSessionID instantly accessible to your controllers
        req.currentSessionID = decoded.sessionID || null; 

        next();
    } catch (err) {
        // Return 401 Unauthorized for expired keys instead of 400 Bad Request
        return res.status(401).json({ error: 'Invalid or expired token.' });
    }
};

module.exports = authenticate;