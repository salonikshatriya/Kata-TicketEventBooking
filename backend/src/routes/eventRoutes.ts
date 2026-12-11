import { Router } from 'express';
import { eventController } from '../controllers/EventController.js';
import { bookingController } from '../controllers/BookingController.js';
import { authenticate, requireAdmin } from '../middleware/authMiddleware.js';

export const eventRouter = Router();

// All event endpoints require authentication
eventRouter.use(authenticate);

// Static routes before parameterized /:id routes
eventRouter.get('/search', (req, res, next) => eventController.search(req, res, next));
eventRouter.get('/', (req, res, next) => eventController.list(req, res, next));

// Authenticated user booking endpoint
eventRouter.post('/:id/book', (req, res, next) => bookingController.book(req, res, next));

// Admin-only event management
eventRouter.post('/', requireAdmin, (req, res, next) => eventController.create(req, res, next));
eventRouter.put('/:id', requireAdmin, (req, res, next) => eventController.update(req, res, next));
eventRouter.delete('/:id', requireAdmin, (req, res, next) => eventController.remove(req, res, next));
eventRouter.post('/:id/add-seats', requireAdmin, (req, res, next) =>
  eventController.addSeats(req, res, next)
);
