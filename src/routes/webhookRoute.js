const express = require('express');
const router = express.Router();

const webhookController = require('../controllers/webhookController');
const authenticate = require('../middlewares/authMiddleware');

router.use(authenticate);

router.get('/', webhookController.getWebhooks);
router.post('/', webhookController.addWebhookEndpoint);
router.patch('/:webhookID', webhookController.updateWebhook);
router.delete('/:webhookID', webhookController.deleteWebhook);

module.exports = router;