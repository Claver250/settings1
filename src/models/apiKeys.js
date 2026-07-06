const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const ApiKey = sequelize.define('ApiKey', {
    keyID: {
        type: DataTypes.UUID,
        primaryKey: true,
        defaultValue: DataTypes.UUIDV4
    },
    orgID: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'Organizations', key: 'orgID' },
        onDelete: 'CASCADE'
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: 'Product Primary', // Matches the placeholder in your UI mockup
        trim: true
    },
    keyHint: {
        type: DataTypes.STRING,
        allowNull: false, // e.g., "ts_live_...4a8b" to show safely on the dashboard list
    },
    keyHash: {
        type: DataTypes.STRING,
        allowNull: false, // SHA-256 hash of the raw key used for incoming request verification
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
    },
    lastUsedAt: {
        type: DataTypes.DATE,
        allowNull: true
    }
}, {
    timestamps: true,
    tableName: 'ApiKeys'
});

module.exports = ApiKey;