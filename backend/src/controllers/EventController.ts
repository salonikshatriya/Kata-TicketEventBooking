import type { NextFunction, Request, Response } from 'express';
import { eventService, type SearchEventFilters } from '../services/EventService.js';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.js';

export class EventController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const event = await eventService.createEvent(req.body);
      res.status(201).json({ event });
    } catch (error) {
      next(error);
    }
  }

  async list(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const includePast = req.query.includePast === 'true' && req.user?.role === 'admin';
      const events = await eventService.getUpcomingEvents(includePast);
      res.status(200).json({ events });
    } catch (error) {
      next(error);
    }
  }

  async search(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const filters: SearchEventFilters = {
        q: typeof req.query.q === 'string' ? req.query.q : undefined,
        name: typeof req.query.name === 'string' ? req.query.name : undefined,
        venue: typeof req.query.venue === 'string' ? req.query.venue : undefined,
        category: typeof req.query.category === 'string' ? req.query.category : undefined,
        startDate: typeof req.query.startDate === 'string' ? req.query.startDate : undefined,
        endDate: typeof req.query.endDate === 'string' ? req.query.endDate : undefined,
        minPrice: typeof req.query.minPrice === 'string' ? req.query.minPrice : undefined,
        maxPrice: typeof req.query.maxPrice === 'string' ? req.query.maxPrice : undefined,
        includePast:
          req.query.includePast === 'true' && req.user?.role === 'admin' ? 'true' : undefined,
      };
      const events = await eventService.searchEvents(filters);
      res.status(200).json({ events });
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const event = await eventService.updateEvent(String(req.params.id), req.body);
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await eventService.deleteEvent(String(req.params.id));
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  async addSeats(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const event = await eventService.addSeats(String(req.params.id), req.body?.seats);
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  }
}

export const eventController = new EventController();
