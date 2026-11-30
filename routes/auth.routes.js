import { Router } from 'express';
import authController from '../controllers/auth.controller.js';
import { verifyJWT } from '../middleware/auth.middleware.js';
import { validateLogin, validateRegister } from '../middleware/validation.middleware.js';

const router = Router();

router.post('/login', validateLogin, (req, res, next) => authController.login(req, res, next));
router.post('/register', validateRegister, (req, res, next) => authController.register(req, res, next));
router.get('/me', verifyJWT, (req, res, next) => authController.me(req, res, next));

export default router;
