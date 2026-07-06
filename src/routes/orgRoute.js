const express = require('express');
const router = express.Router();

const orgController = require('../controllers/organizationController');
const keyController = require('../controllers/keyController');
const authenticate = require('../middlewares/authMiddleware');
const upload = require('../middlewares/multer');

// Apply human JWT authentication globally to all downstream workspace operations
router.use(authenticate);

// --- Profile Management Subsystem ---
// ✅ FIX: Cleaned up duplicate inline authenticate interceptor
router.get('/', orgController.getOrganizationProfile);
router.patch('/', upload.single('logo'), orgController.updateOrganizationProfile);
router.patch('/notifications', orgController.updateNotificationSettings);

module.exports = router;