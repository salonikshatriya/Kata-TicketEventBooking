import type { NextFunction, Response } from 'express';
import { bookingService } from '../services/BookingService.js';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.js';

export class BookingController {
  async book(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const booking = await bookingService.bookTickets(
        req.user!.userId,
        String(req.params.id),
        req.body?.tickets
      );
      res.status(201).json({ booking });
    } catch (error) {
      next(error);
    }
  }

  async myBookings(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const bookings = await bookingService.getUserBookings(req.user!.userId);
      res.status(200).json({ bookings });
    } catch (error) {
      next(error);
    }
  }

  async cancel(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const booking = await bookingService.cancelBooking(req.user!.userId, String(req.params.id));
      res.status(200).json({ booking });
    } catch (error) {
      next(error);
    }
  }
}

export const bookingController = new BookingController();
