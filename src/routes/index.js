const express = require('express');
const router = express.Router();

const authRoutes = require('./authRoute');
const orgRoutes = require('./orgRoute');
const userRoutes = require('./userRoute');
const keyRoutes = require('./keyRoute');
const sessionRoutes = require('./sessionRoute');
const webhookRoutes = require('./webhookRoute');

// Mount Authentication paths
router.use('/auth', authRoutes);

// Mount Workspace/Organization Profile paths (Profile Tab)
router.use('/org', orgRoutes);

router.use('/user', userRoutes);

// Mount API Key paths (Advanced Tab)
router.use('/keys', keyRoutes);

// Mount Security Device Session paths (Security Tab)
router.use('/sessions', sessionRoutes);

// Mount Webhook hooks paths (Integrations Tab)
router.use('/webhooks', webhookRoutes);

module.exports = router;