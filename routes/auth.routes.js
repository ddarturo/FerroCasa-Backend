import { Router } from 'express';
import authController from '../controllers/auth.controller.js';
import { verifyJWT } from '../middleware/auth.middleware.js';
import { validateLogin, validateRegister } from '../middleware/validation.middleware.js';
import { createRateLimiter } from '../middleware/rateLimit.middleware.js';

const router = Router();
const authRateLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 30 });

router.post('/login', authRateLimiter, validateLogin, (req, res, next) => authController.login(req, res, next));
router.post('/register', authRateLimiter, validateRegister, (req, res, next) => authController.register(req, res, next));
router.get('/me', verifyJWT, (req, res, next) => authController.me(req, res, next));

export default router;
