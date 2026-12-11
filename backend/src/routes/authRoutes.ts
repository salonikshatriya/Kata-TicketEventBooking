import { Router } from 'express';
import { authController } from '../controllers/AuthController.js';
import { authenticate } from '../middleware/authMiddleware.js';

export const authRouter = Router();

authRouter.post('/register', (req, res, next) => authController.register(req, res, next));
authRouter.post('/login', (req, res, next) => authController.login(req, res, next));
authRouter.get('/me', authenticate, (req, res, next) => authController.me(req, res, next));
