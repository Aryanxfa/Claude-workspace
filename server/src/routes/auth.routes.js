const { Router } = require('express');
const authController = require('../controllers/auth.controller');
const { requireAuth } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { loginRateLimiter } = require('../middleware/rateLimit');
const { loginSchema, registerSchema } = require('../validators/auth.validator');

const router = Router();

router.post('/login', loginRateLimiter, validateBody(loginSchema), authController.login);
router.post('/register', validateBody(registerSchema), authController.register);
router.post('/refresh', authController.refresh);
router.post('/logout', requireAuth, authController.logout);
router.get('/me', requireAuth, authController.me);

module.exports = router;
