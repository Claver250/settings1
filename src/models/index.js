const Organization = require('./Organization');
const User = require('./User');
const Session = require('./Session');
const AuditLog = require('./AuditLog');
const ApiKey = require('./ApiKey');
const Webhook = require('./Webhook');

// ==========================================
// 1. WORKSPACE MULTI-TENANCY RELATIONSHIPS
// ==========================================

// Users belong to a specific workspace
Organization.hasMany(User, { foreignKey: 'orgID', onDelete: 'CASCADE' });
User.belongsTo(Organization, { foreignKey: 'orgID' });

// API Keys are owned by an organization
Organization.hasMany(ApiKey, { foreignKey: 'orgID', onDelete: 'CASCADE' });
ApiKey.belongsTo(Organization, { foreignKey: 'orgID' });

// Webhook subscriptions belong to an organization
Organization.hasMany(Webhook, { foreignKey: 'orgID', onDelete: 'CASCADE' });
Webhook.belongsTo(Organization, { foreignKey: 'orgID' });

// ==========================================
// 2. USER SECURITY TRACKING RELATIONSHIPS
// ==========================================

// Active tracking devices/sessions linked to individual users
User.hasMany(Session, { foreignKey: 'userID', onDelete: 'CASCADE' });
Session.belongsTo(User, { foreignKey: 'userID' });

// Audit logs are anchored to users (or null if an unauthenticated brute-force login fails)
User.hasMany(AuditLog, { foreignKey: 'userID', onDelete: 'SET NULL' });
AuditLog.belongsTo(User, { foreignKey: 'userID' });

module.exports = {
    Organization,
    User,
    Session,
    AuditLog,
    ApiKey,
    Webhook
};