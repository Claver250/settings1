const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const { ALLOWED_WEBHOOK_EVENTS } = require('../constants/event');

const Webhook = sequelize.define('Webhook', {
    webhookID: {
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
    url: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
            isUrl: true // Ensures the dashboard admin inputs a valid target endpoint
        }
    },
    secret: {
        type: DataTypes.STRING,
        allowNull: false, // Used to sign the webhook payload signature (X-Hub-Signature)
    },
// Inside your Webhook model schema definition:
    events: {
        type: DataTypes.JSON,
        allowNull: false,
        validate: {
            isValidEventArray(value) {
                const arr = typeof value === 'string' ? JSON.parse(value) : value;
                const isValid = arr.every(event => ALLOWED_WEBHOOK_EVENTS.includes(event));
                if (!isValid) {
                    throw new Error('Contains unauthorized or invalid webhook event registration tags.');
                }
            }
        }
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true // Controls the green "• Live" indicator status badge on your UI
    }
}, {
    timestamps: true,
    tableName: 'Webhooks'
});

module.exports = Webhook;