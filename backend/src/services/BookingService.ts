import mongoose from 'mongoose';
import { Booking, type BookingStatus } from '../models/Booking.js';
import { Event, type IEvent } from '../models/Event.js';
import { toEventDTO, type EventDTO } from './EventService.js';
import { BadRequestError, ForbiddenError, NotFoundError } from '../errors/AppError.js';
import { parsePositiveInteger, validateObjectId } from '../utils/validators.js';

export interface BookingDTO {
  id: string;
  user: string;
  event: EventDTO | null;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
}

interface BookingFields {
  _id: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  tickets: number;
  totalPrice: number;
  bookedAt: Date;
  status: BookingStatus;
}

function toBookingDTO(booking: BookingFields, eventDoc: IEvent | null): BookingDTO {
  return {
    id: booking._id.toString(),
    user: booking.user.toString(),
    event: eventDoc ? toEventDTO(eventDoc) : null,
    tickets: booking.tickets,
    totalPrice: booking.totalPrice,
    bookedAt: booking.bookedAt.toISOString(),
    status: booking.status,
  };
}

export class BookingService {
  async bookTickets(
    userId: string,
    eventId: string,
    ticketsInput: unknown
  ): Promise<BookingDTO> {
    validateObjectId(eventId, 'event');

    // Enforce whole number >= 1 before touching seats
    const tickets = parsePositiveInteger(ticketsInput, 'tickets');
    const now = new Date();

    // Atomic conditional update prevents race-condition overselling on standalone MongoDB
    const updatedEvent = await Event.findOneAndUpdate(
      {
        _id: eventId,
        dateTime: { $gt: now },
        seatsAvailable: { $gte: tickets },
      },
      { $inc: { seatsAvailable: -tickets } },
      { new: true }
    );

    if (!updatedEvent) {
      const existing = await Event.findById(eventId);
      if (!existing) {
        throw new NotFoundError('Event not found');
      }
      if (existing.dateTime <= now) {
        throw new BadRequestError('Cannot book tickets for an event that has already started or passed');
      }
      throw new BadRequestError(
        `Only ${existing.seatsAvailable} seat(s) available for this event`
      );
    }

    const totalPrice = Math.round(updatedEvent.ticketPrice * tickets * 100) / 100;

    try {
      const booking = await Booking.create({
        user: userId,
        event: updatedEvent._id,
        tickets,
        totalPrice,
        bookedAt: new Date(),
        status: 'confirmed',
      });

      return toBookingDTO(booking, updatedEvent);
    } catch (error) {
      // Roll back seat deduction if booking record persistence fails
      await Event.findByIdAndUpdate(eventId, { $inc: { seatsAvailable: tickets } });
      throw error;
    }
  }

  async getUserBookings(userId: string): Promise<BookingDTO[]> {
    const bookings = await Booking.find({ user: userId })
      .populate<{ event: IEvent | null }>('event')
      .sort({ bookedAt: -1 });

    return bookings.map((booking) => toBookingDTO(booking, booking.event));
  }

  async cancelBooking(userId: string, bookingId: string): Promise<BookingDTO> {
    validateObjectId(bookingId, 'booking');

    const existing = await Booking.findById(bookingId);
    if (!existing) {
      throw new NotFoundError('Booking not found');
    }

    if (existing.user.toString() !== userId) {
      throw new ForbiddenError('You can only cancel your own bookings');
    }

    if (existing.status === 'cancelled') {
      throw new BadRequestError('Booking is already cancelled');
    }

    const event = await Event.findById(existing.event);
    if (!event) {
      throw new NotFoundError('Associated event not found');
    }

    if (event.dateTime <= new Date()) {
      throw new BadRequestError('Cannot cancel a booking after the event has started');
    }

    // Atomic state transition prevents double-cancellation seat inflation under concurrency
    const cancelledBooking = await Booking.findOneAndUpdate(
      { _id: bookingId, user: userId, status: 'confirmed' },
      { $set: { status: 'cancelled' } },
      { new: true }
    );

    if (!cancelledBooking) {
      throw new BadRequestError('Booking is already cancelled');
    }

    const updatedEvent = await Event.findByIdAndUpdate(
      existing.event,
      { $inc: { seatsAvailable: cancelledBooking.tickets } },
      { new: true }
    );

    return toBookingDTO(cancelledBooking, updatedEvent);
  }
}

export const bookingService = new BookingService();
