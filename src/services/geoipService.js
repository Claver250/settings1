const geoip = require('geoip-lite');

/**
 * Resolves an IP address into a human-readable city and country string.
 * @param {string} ip - The incoming request IPv4 or IPv6 string.
 * @returns {string} - Combined location string (e.g., 'Lagos, Nigeria').
 */
exports.getLocationByIp = (ip) => {
    // Handle local development anomalies
    if (ip === '::1' || ip === '127.0.0.1' || ip.startsWith('192.168.')) {
        return 'Localhost Development';
    }

    try {
        // Look up IP location metrics
        const geo = geoip.lookup(ip);

        if (!geo) {
            return 'Unknown Location';
        }

        const city = geo.city ? geo.city : 'Unknown City';
        const country = geo.country ? geo.country : 'Unknown Country';

        // Returns a clean localized string for the database table
        return `${city}, ${country}`;
    } catch (error) {
        console.error('GeoIP service resolution failure:', error);
        return 'Unknown Location';
    }
};