/**
 * Global Webhook and Audit Log Event Types Dictionary
 * Enforces unified naming conventions across Controllers, Workers, and Database Schemas.
 */
const WEBHOOK_EVENTS = {
    // Communication Channel Events
    CALL_COMPLETE: 'call.complete',
    CALL_FAILED: 'call.failed',
    
    // Financial / Account Metrics Events
    BALANCE_LOW: 'balance.low',
    INVOICE_PAID: 'invoice.paid',
    
    // Security & Platform Auditing Events
    API_KEY_ROTATED: 'api_key.rotated',
    INTEGRATION_DISABLED: 'integration.disabled'
};

/**
 * Array representation of valid webhook keys.
 * Used for Sequelize validation hooks and frontend selection cards.
 */
const ALLOWED_WEBHOOK_EVENTS = Object.values(WEBHOOK_EVENTS);

module.exports = {
    WEBHOOK_EVENTS,
    ALLOWED_WEBHOOK_EVENTS
};