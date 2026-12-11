import { Router } from 'express';
import { bookingController } from '../controllers/BookingController.js';
import { authenticate } from '../middleware/authMiddleware.js';

export const bookingRouter = Router();

bookingRouter.use(authenticate);

bookingRouter.get('/me', (req, res, next) => bookingController.myBookings(req, res, next));
bookingRouter.post('/:id/cancel', (req, res, next) => bookingController.cancel(req, res, next));
