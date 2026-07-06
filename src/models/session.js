const { Sequelize, DataTypes } = require('sequelize');
const sequelize = require("../config/database");

const Session = sequelize.define('Session', {
    id: {
        type: DataTypes.UUID,
        primaryKey: true,
        allowNull: false,
        defaultValue: DataTypes.UUIDV4
    },
    userID: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
            model: 'Users', // Links to the table name of your User model
            key: 'id'
        },
        onDelete: 'CASCADE' // If a user account is deleted, clear their active sessions
    },
    tokenHash: {
        type: DataTypes.STRING,
        allowNull: true // Stores a hash of the refresh token if using JWTs, or null if using standard session IDs
    },
    ipAddress: {
        type: DataTypes.STRING,
        allowNull: false
    },
    device: {
        type: DataTypes.STRING,
        allowNull: false, // Stored string representation (e.g., 'MacBook Pro 16"')
        defaultValue: 'Unknown Device'
    },
    browser: {
        type: DataTypes.STRING,
        allowNull: false, // Stored string representation (e.g., 'Chrome')
        defaultValue: 'Unknown Browser'
    },
    location: {
        type: DataTypes.STRING,
        allowNull: false, // Combined string from your GeoIP service (e.g., 'Lagos, Nigeria')
        defaultValue: 'Unknown Location'
    },
    lastActive: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
    }
}, {
    timestamps: true, // Automatically provides createdAt (login time) and updatedAt
});

module.exports = Session;