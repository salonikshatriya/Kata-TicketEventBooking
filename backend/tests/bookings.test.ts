import { describe, it, expect, beforeAll, afterEach, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { Event } from '../src/models/Event.js';
import { Booking } from '../src/models/Booking.js';
import { connectTestDb, clearTestDb, disconnectTestDb } from './helpers/db.js';
import { createTestUser } from './helpers/authHelper.js';

const app = createApp();

function futureDate(daysFromNow: number): Date {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
}

function pastDate(daysAgo: number): Date {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
}

describe('Bookings API (/api/events/:id/book & /api/bookings/*)', () => {
  beforeAll(async () => {
    await connectTestDb();
  });

  afterEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await disconnectTestDb();
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets, deducts seatsAvailable, and locks totalPrice at booking time', async () => {
      const { user, token } = await createTestUser({ role: 'user' });
      const event = await Event.create({
        eventCode: 'BOOK-1',
        name: 'Jazz Evening',
        venue: 'Blue Note',
        category: 'concert',
        dateTime: futureDate(5),
        ticketPrice: 45.5,
        seatsAvailable: 10,
      });

      const res = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body.booking).toMatchObject({
        user: user._id.toString(),
        tickets: 3,
        totalPrice: 136.5,
        status: 'confirmed',
      });
      expect(res.body.booking.bookedAt).toBeDefined();
      expect(res.body.booking.event.id).toBe(event._id.toString());

      // Seats available must decrease by 3
      const updatedEvent = await Event.findById(event._id);
      expect(updatedEvent!.seatsAvailable).toBe(7);

      // Updating event ticketPrice later must NOT mutate historical booking totalPrice
      await Event.findByIdAndUpdate(event._id, { ticketPrice: 99 });
      const persistedBooking = await Booking.findById(res.body.booking.id);
      expect(persistedBooking!.totalPrice).toBe(136.5);
    });

    it('rejects non-integer, zero, or negative ticket counts without changing seats', async () => {
      const { token } = await createTestUser({ role: 'user' });
      const event = await Event.create({
        eventCode: 'BOOK-VAL',
        name: 'Comedy Night',
        venue: 'Club',
        category: 'theatre',
        dateTime: futureDate(5),
        ticketPrice: 25,
        seatsAvailable: 10,
      });

      for (const invalidTickets of [0, -2, 1.5, 'two', null]) {
        const res = await request(app)
          .post(`/api/events/${event._id}/book`)
          .set('Authorization', `Bearer ${token}`)
          .send({ tickets: invalidTickets });

        expect(res.status).toBe(400);
        expect(res.body.error).toBeDefined();
      }

      const unchanged = await Event.findById(event._id);
      expect(unchanged!.seatsAvailable).toBe(10);
    });

    it('rejects booking more tickets than seats available without changing seats', async () => {
      const { token } = await createTestUser({ role: 'user' });
      const event = await Event.create({
        eventCode: 'BOOK-CAP',
        name: 'Small Show',
        venue: 'Studio',
        category: 'theatre',
        dateTime: futureDate(4),
        ticketPrice: 30,
        seatsAvailable: 4,
      });

      const res = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 5 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/seat|available/i);

      const unchanged = await Event.findById(event._id);
      expect(unchanged!.seatsAvailable).toBe(4);
    });

    it('rejects booking an event whose dateTime has already passed', async () => {
      const { token } = await createTestUser({ role: 'user' });
      const pastEvent = await Event.create({
        eventCode: 'BOOK-PAST',
        name: 'Yesterday Concert',
        venue: 'Old Arena',
        category: 'concert',
        dateTime: pastDate(1),
        ticketPrice: 50,
        seatsAvailable: 50,
      });

      const res = await request(app)
        .post(`/api/events/${pastEvent._id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/past|started/i);

      const unchanged = await Event.findById(pastEvent._id);
      expect(unchanged!.seatsAvailable).toBe(50);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('returns only the logged-in user bookings with populated event info', async () => {
      const { token: aliceToken } = await createTestUser({ name: 'Alice', role: 'user' });
      const { token: bobToken } = await createTestUser({ name: 'Bob', role: 'user' });

      const event = await Event.create({
        eventCode: 'MY-1',
        name: 'Tech Conference',
        venue: 'Expo Hall',
        category: 'conference',
        dateTime: futureDate(8),
        ticketPrice: 100,
        seatsAvailable: 50,
      });

      await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${bobToken}`)
        .send({ tickets: 1 });

      const aliceRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(aliceRes.status).toBe(200);
      expect(aliceRes.body.bookings).toHaveLength(1);
      expect(aliceRes.body.bookings[0]).toMatchObject({
        tickets: 2,
        totalPrice: 200,
        status: 'confirmed',
      });
      expect(aliceRes.body.bookings[0].event.name).toBe('Tech Conference');
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('cancels a booking, restores seatsAvailable, and rejects cancelling twice', async () => {
      const { token } = await createTestUser({ role: 'user' });
      const event = await Event.create({
        eventCode: 'CAN-1',
        name: 'Championship Final',
        venue: 'Main Stadium',
        category: 'sports',
        dateTime: futureDate(6),
        ticketPrice: 80,
        seatsAvailable: 20,
      });

      const bookRes = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 4 });

      const bookingId = bookRes.body.booking.id;
      expect((await Event.findById(event._id))!.seatsAvailable).toBe(16);

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${token}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('cancelled');
      expect((await Event.findById(event._id))!.seatsAvailable).toBe(20);

      // Cannot cancel twice
      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${token}`);
      expect(secondCancel.status).toBe(400);
      expect(secondCancel.body.error).toMatch(/already cancelled/i);
      expect((await Event.findById(event._id))!.seatsAvailable).toBe(20);
    });

    it('forbids another user from cancelling someone else booking', async () => {
      const { token: ownerToken } = await createTestUser({ role: 'user' });
      const { token: intruderToken } = await createTestUser({ role: 'user' });

      const event = await Event.create({
        eventCode: 'CAN-OWN',
        name: 'Opera Gala',
        venue: 'Grand Hall',
        category: 'concert',
        dateTime: futureDate(5),
        ticketPrice: 120,
        seatsAvailable: 30,
      });

      const bookRes = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ tickets: 2 });

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookRes.body.booking.id}/cancel`)
        .set('Authorization', `Bearer ${intruderToken}`);

      expect(cancelRes.status).toBe(403);
      expect((await Event.findById(event._id))!.seatsAvailable).toBe(28);
    });

    it('rejects cancelling a booking after the event has already started', async () => {
      const { user, token } = await createTestUser({ role: 'user' });
      const pastEvent = await Event.create({
        eventCode: 'CAN-PAST',
        name: 'Started Event',
        venue: 'Hall',
        category: 'conference',
        dateTime: pastDate(1),
        ticketPrice: 40,
        seatsAvailable: 10,
      });

      const booking = await Booking.create({
        user: user._id,
        event: pastEvent._id,
        tickets: 2,
        totalPrice: 80,
        status: 'confirmed',
      });

      const cancelRes = await request(app)
        .post(`/api/bookings/${booking._id}/cancel`)
        .set('Authorization', `Bearer ${token}`);

      expect(cancelRes.status).toBe(400);
      expect(cancelRes.body.error).toMatch(/started|past/i);
      expect((await Event.findById(pastEvent._id))!.seatsAvailable).toBe(10);
    });
  });
});
