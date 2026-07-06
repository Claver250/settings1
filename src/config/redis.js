const Redis = require('ioredis');

// Extract Redis connection params with secure fallbacks for local environments
const redisConfig = {
    host: process.env.REDIS_HOST || '127.0.0.1',
    port: parseInt(process.env.REDIS_PORT, 10) || 6379,
    password: process.env.REDIS_PASSWORD || null,
    tls: process.env.REDIS_USE_TLS === 'true' ? {} : undefined // Required for secure production Redis clouds
};

/**
 * Creates independent connections for Bull Queues.
 * Bull needs separate client, subscriber, and bpop connections to prevent blocking operations from locking the thread.
 */
const createClient = (type) => {
    switch (type) {
        case 'client':
            return new Redis(redisConfig);
        case 'subscriber':
            return new Redis(redisConfig);
        case 'bclient':
            return new Redis(redisConfig);
        default:
            return new Redis(redisConfig);
    }
};

// Initialize a default standalone connection instance for general caching / rate-limiting uses
const redisClient = new Redis(redisConfig);

redisClient.on('connect', () => {
    console.log('📦 Redis connection initialized successfully.');
});

redisClient.on('error', (err) => {
    console.error('❌ Redis connection critical pipeline failure:', err);
});

module.exports = {
    ...redisConfig,
    redisClient,
    createClient
};