const express = require('express');
const router = express.Router();

const keyController = require('../controllers/keyController');
const authenticate = require('../middlewares/authMiddleware');

router.use(authenticate);

// --- API Key Management Subsystem (Advanced Tab) ---
router.get('/', keyController.getApiKeys);
router.post('/', keyController.generateApiKey);
router.post('/refresh', keyController.refreshApiKey);
router.delete('/keys/:keyID', keyController.revokeApiKey);

module.exports = router;