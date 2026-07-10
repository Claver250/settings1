const { Sequelize, DataTypes } = require('sequelize');
const sequelize = require("../config/database");

const User = sequelize.define('User', {
    id: {
        type: DataTypes.UUID,
        primaryKey: true,
        allowNull: false,
        defaultValue: DataTypes.UUIDV4
    },
    orgID: {
        type: DataTypes.UUID,
        allowNull: false, // Every user must belong to an organization workspace
        references: { model: 'Organizations', key: 'orgID' }
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false
    },
    email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        validate: {
            isEmail: true
        }
    },
    password: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    // --- 2FA Settings ---
    twoFactorEnabled: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        allowNull: false
    },
    twoFactorSecret: {
        type: DataTypes.STRING,
        allowNull: true // Only populated once they start 2FA setup
    },
    backupCodes: {
        type: DataTypes.JSON, // Stores an array of hashed backup strings
        allowNull: true
    },
    // --- Security Health Profile ---
    recoveryEmail: {
        type: DataTypes.STRING,
        allowNull: true,
        validate: { isEmail: true }
    },
    recoveryPhone: {
        type: DataTypes.STRING,
        allowNull: true
    },
    role: {
        type: DataTypes.STRING,
        defaultValue: 'user',
        allowNull: false
    }
}, {
    timestamps: true, 
});

module.exports = User;