const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Organization = sequelize.define('Organization', {
    orgID: {
        type: DataTypes.UUID,
        primaryKey: true,
        allowNull: false,
        defaultValue: DataTypes.UUIDV4
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false,
        trim: true
    },
    logoUrl: {
        type: DataTypes.STRING,
        allowNull: true, // Stores the cloud storage URL from your storage.service.js
    },
    deploymentRegion: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: 'null' // e.g., 'eu-west-1', or custom identifiers like 'TsemaVox-Region'
    },
    systemEmail: {
        type: DataTypes.STRING,
        allowNull: true,
        validate: {
            isEmail: true
        }
    },
    // ==========================================
    // NOTIFICATION TOGGLES (Maps directly to UI switches)
    // ==========================================
    notifySystemOutages: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
    },
    notifyUsageCaps: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
    },
    notifyWeeklyAnalytics: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
    },
    // ==========================================
    // MULTI-TENANCY STATUS
    // ==========================================
    isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
    }
}, {
    timestamps: true, // Automatically provides createdAt and updatedAt for workspace age metrics
    tableName: 'Organizations'
});

module.exports = Organization;