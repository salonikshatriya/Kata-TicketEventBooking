import mongoose, { type FilterQuery } from 'mongoose';
import { Event, type IEvent } from '../models/Event.js';
import { BadRequestError, ConflictError, NotFoundError } from '../errors/AppError.js';

export interface EventDTO {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  description: string;
}

export interface CreateEventInput {
  eventCode?: unknown;
  name?: unknown;
  venue?: unknown;
  category?: unknown;
  dateTime?: unknown;
  ticketPrice?: unknown;
  seatsAvailable?: unknown;
  description?: unknown;
}

export interface SearchEventFilters {
  q?: string;
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
  includePast?: string;
}

export function toEventDTO(event: IEvent): EventDTO {
  return {
    id: event._id.toString(),
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    dateTime: event.dateTime.toISOString(),
    ticketPrice: event.ticketPrice,
    seatsAvailable: event.seatsAvailable,
    description: event.description ?? '',
  };
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parsePositiveInteger(value: unknown, fieldName: string): number {
  const num = Number(value);
  if (!Number.isInteger(num) || num < 1) {
    throw new BadRequestError(`${fieldName} must be a whole number of at least 1`);
  }
  return num;
}

function parseNonNegativeInteger(value: unknown, fieldName: string): number {
  const num = Number(value);
  if (!Number.isInteger(num) || num < 0) {
    throw new BadRequestError(`${fieldName} must be a whole number of 0 or greater`);
  }
  return num;
}

function parseNonNegativeNumber(value: unknown, fieldName: string): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    throw new BadRequestError(`${fieldName} must be a non-negative number`);
  }
  return num;
}

function parseDate(value: unknown, fieldName: string): Date {
  if (typeof value !== 'string' && !(value instanceof Date)) {
    throw new BadRequestError(`${fieldName} must be a valid date and time`);
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new BadRequestError(`${fieldName} must be a valid date and time`);
  }
  return date;
}

function validateObjectId(id: string): void {
  if (!mongoose.isValidObjectId(id)) {
    throw new BadRequestError('Invalid event ID format');
  }
}

export class EventService {
  async createEvent(input: CreateEventInput): Promise<EventDTO> {
    const eventCode = typeof input.eventCode === 'string' ? input.eventCode.trim().toUpperCase() : '';
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    const venue = typeof input.venue === 'string' ? input.venue.trim() : '';
    const category = typeof input.category === 'string' ? input.category.trim().toLowerCase() : '';
    const description = typeof input.description === 'string' ? input.description.trim() : '';

    if (!eventCode || !name || !venue || !category) {
      throw new BadRequestError('eventCode, name, venue, and category are required');
    }

    const dateTime = parseDate(input.dateTime, 'dateTime');
    const ticketPrice = parseNonNegativeNumber(input.ticketPrice, 'ticketPrice');
    const seatsAvailable = parseNonNegativeInteger(input.seatsAvailable, 'seatsAvailable');

    const duplicate = await Event.findOne({ eventCode });
    if (duplicate) {
      throw new ConflictError(`An event with event code "${eventCode}" already exists`);
    }

    const created = await Event.create({
      eventCode,
      name,
      venue,
      category,
      dateTime,
      ticketPrice,
      seatsAvailable,
      description,
    });

    return toEventDTO(created);
  }

  async getUpcomingEvents(includePast = false): Promise<EventDTO[]> {
    const filter: FilterQuery<IEvent> = includePast ? {} : { dateTime: { $gt: new Date() } };
    const events = await Event.find(filter).sort({ dateTime: 1 });
    return events.map(toEventDTO);
  }

  async searchEvents(filters: SearchEventFilters): Promise<EventDTO[]> {
    const query: FilterQuery<IEvent> = {};

    if (filters.includePast !== 'true') {
      query.dateTime = { $gt: new Date() };
    }

    if (filters.q && filters.q.trim()) {
      const regex = new RegExp(escapeRegex(filters.q.trim()), 'i');
      query.$or = [
        { name: regex },
        { venue: regex },
        { eventCode: regex },
        { category: regex },
      ];
    }

    if (filters.name && filters.name.trim()) {
      query.name = new RegExp(escapeRegex(filters.name.trim()), 'i');
    }
    if (filters.venue && filters.venue.trim()) {
      query.venue = new RegExp(escapeRegex(filters.venue.trim()), 'i');
    }
    if (filters.category && filters.category.trim()) {
      query.category = filters.category.trim().toLowerCase();
    }

    if (filters.startDate || filters.endDate) {
      const dateFilter: Record<string, Date> = (query.dateTime as Record<string, Date>) ?? {};
      if (filters.startDate) {
        const start = parseDate(filters.startDate, 'startDate');
        if (!dateFilter.$gt || start > dateFilter.$gt) {
          dateFilter.$gte = start;
          delete dateFilter.$gt;
        }
      }
      if (filters.endDate) {
        dateFilter.$lte = parseDate(filters.endDate, 'endDate');
      }
      query.dateTime = dateFilter;
    }

    if (filters.minPrice !== undefined && filters.minPrice !== '') {
      const min = parseNonNegativeNumber(filters.minPrice, 'minPrice');
      query.ticketPrice = { ...(query.ticketPrice as object), $gte: min };
    }
    if (filters.maxPrice !== undefined && filters.maxPrice !== '') {
      const max = parseNonNegativeNumber(filters.maxPrice, 'maxPrice');
      query.ticketPrice = { ...(query.ticketPrice as object), $lte: max };
    }

    const events = await Event.find(query).sort({ dateTime: 1 });
    return events.map(toEventDTO);
  }

  async updateEvent(id: string, input: CreateEventInput): Promise<EventDTO> {
    validateObjectId(id);

    const existing = await Event.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    const updates: Partial<IEvent> = {};

    if (input.eventCode !== undefined) {
      const normalizedCode = typeof input.eventCode === 'string' ? input.eventCode.trim().toUpperCase() : '';
      if (!normalizedCode) {
        throw new BadRequestError('eventCode cannot be empty');
      }
      const duplicate = await Event.findOne({ eventCode: normalizedCode, _id: { $ne: id } });
      if (duplicate) {
        throw new ConflictError(`An event with event code "${normalizedCode}" already exists`);
      }
      updates.eventCode = normalizedCode;
    }

    if (input.name !== undefined) {
      const name = typeof input.name === 'string' ? input.name.trim() : '';
      if (!name) throw new BadRequestError('name cannot be empty');
      updates.name = name;
    }

    if (input.venue !== undefined) {
      const venue = typeof input.venue === 'string' ? input.venue.trim() : '';
      if (!venue) throw new BadRequestError('venue cannot be empty');
      updates.venue = venue;
    }

    if (input.category !== undefined) {
      const category = typeof input.category === 'string' ? input.category.trim().toLowerCase() : '';
      if (!category) throw new BadRequestError('category cannot be empty');
      updates.category = category;
    }

    if (input.dateTime !== undefined) {
      updates.dateTime = parseDate(input.dateTime, 'dateTime');
    }

    if (input.ticketPrice !== undefined) {
      updates.ticketPrice = parseNonNegativeNumber(input.ticketPrice, 'ticketPrice');
    }

    if (input.seatsAvailable !== undefined) {
      updates.seatsAvailable = parseNonNegativeInteger(input.seatsAvailable, 'seatsAvailable');
    }

    if (input.description !== undefined) {
      updates.description = typeof input.description === 'string' ? input.description.trim() : '';
    }

    const updated = await Event.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return toEventDTO(updated);
  }

  async deleteEvent(id: string): Promise<void> {
    validateObjectId(id);
    const deleted = await Event.findByIdAndDelete(id);
    if (!deleted) {
      throw new NotFoundError('Event not found');
    }
  }

  async addSeats(id: string, seatsInput: unknown): Promise<EventDTO> {
    validateObjectId(id);
    const seats = parsePositiveInteger(seatsInput, 'seats');

    const updated = await Event.findByIdAndUpdate(
      id,
      { $inc: { seatsAvailable: seats } },
      { new: true }
    );
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return toEventDTO(updated);
  }
}

export const eventService = new EventService();
