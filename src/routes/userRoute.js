const express = require('express');
const router = express.Router();

const userController = require('../controllers/userController');
const authenticate = require('../middlewares/authMiddleware');

router.use(authenticate);

router.patch('/update', userController.updatePassword);
router.post('/2fa/setup', userController.setup2FA);
router.post('/2fa/verify', userController.verifyAndEnable2FA);
router.delete('/2fa/disable', userController.disable2FA);

module.exports = router;