const { Sequelize, DataTypes } = require('sequelize');
const sequelize = require("../config/database");

const AuditLog = sequelize.define('AuditLog', {
    id: {
        type: DataTypes.UUID,
        primaryKey: true,
        allowNull: false,
        defaultValue: DataTypes.UUIDV4
    },
    userID: {
        type: DataTypes.UUID,
        allowNull: true, // Allow null for events like failed logins where the user couldn't be authenticated
        references: {
            model: 'Users',
            key: 'id'
        },
        onDelete: 'SET NULL' // Keep logs for security analysis even if a user account is deleted
    },
    eventType: {
        type: DataTypes.ENUM(
            'LOGIN_SUCCESS', 
            'LOGIN_FAILED', 
            '2FA_ENABLED', 
            '2FA_DISABLED', 
            'PASSWORD_CHANGED', 
            'LOG_EXPORTED'
        ),
        allowNull: false
    },
    ipAddress: {
        type: DataTypes.STRING,
        allowNull: false
    },
    browser: {
        type: DataTypes.STRING,
        allowNull: true
    },
    device: {
        type: DataTypes.STRING,
        allowNull: true
    },
    metadata: {
        type: DataTypes.JSON, // Stores optional structural data (e.g., reason for failure or targeting admin IDs)
        allowNull: true
    }
}, {
    timestamps: true,
    updatedAt: false // Audit logs are append-only and immutable; they should never be updated
});

module.exports = AuditLog;