import { describe, it, expect, beforeAll, afterEach, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { Event } from '../src/models/Event.js';
import { connectTestDb, clearTestDb, disconnectTestDb } from './helpers/db.js';
import { createTestUser } from './helpers/authHelper.js';

const app = createApp();

function futureDate(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

function pastDate(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

describe('Events API (/api/events)', () => {
  beforeAll(async () => {
    await connectTestDb();
  });

  afterEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await disconnectTestDb();
  });

  describe('Authentication & Authorization', () => {
    it('rejects unauthenticated access to GET /api/events with 401', async () => {
      const res = await request(app).get('/api/events');
      expect(res.status).toBe(401);
    });

    it('forbids non-admin users from creating, updating, deleting, or adding seats to events', async () => {
      const { token: userToken } = await createTestUser({ role: 'user' });
      const { token: adminToken } = await createTestUser({ role: 'admin' });

      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'CON-001',
          name: 'Rock Night',
          venue: 'Arena',
          category: 'concert',
          dateTime: futureDate(5),
          ticketPrice: 50,
          seatsAvailable: 100,
        });
      expect(createRes.status).toBe(403);

      const adminCreate = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CON-001',
          name: 'Rock Night',
          venue: 'Arena',
          category: 'concert',
          dateTime: futureDate(5),
          ticketPrice: 50,
          seatsAvailable: 100,
        });
      const eventId = adminCreate.body.event.id;

      const updateRes = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hacked' });
      expect(updateRes.status).toBe(403);

      const addSeatsRes = await request(app)
        .post(`/api/events/${eventId}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 10 });
      expect(addSeatsRes.status).toBe(403);

      const deleteRes = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(deleteRes.status).toBe(403);
    });
  });

  describe('POST /api/events (Admin)', () => {
    it('creates an event with all required fields', async () => {
      const { token: adminToken } = await createTestUser({ role: 'admin' });

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-101',
          name: 'Indie Music Fest',
          venue: 'Central Park',
          category: 'concert',
          dateTime: futureDate(10),
          ticketPrice: 75.5,
          seatsAvailable: 200,
          description: 'Live outdoor indie showcase',
        });

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        eventCode: 'EVT-101',
        name: 'Indie Music Fest',
        venue: 'Central Park',
        category: 'concert',
        ticketPrice: 75.5,
        seatsAvailable: 200,
        description: 'Live outdoor indie showcase',
      });
      expect(res.body.event.id).toBeDefined();
    });

    it('rejects duplicate event codes with 409 Conflict and clear message', async () => {
      const { token: adminToken } = await createTestUser({ role: 'admin' });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-DUP',
          name: 'First Event',
          venue: 'Hall A',
          category: 'conference',
          dateTime: futureDate(4),
          ticketPrice: 120,
          seatsAvailable: 50,
        });

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'evt-dup',
          name: 'Second Event',
          venue: 'Hall B',
          category: 'conference',
          dateTime: futureDate(6),
          ticketPrice: 99,
          seatsAvailable: 80,
        });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/event code/i);
    });

    it('rejects negative ticket price or fractional/negative seats', async () => {
      const { token: adminToken } = await createTestUser({ role: 'admin' });

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-BAD',
          name: 'Bad Event',
          venue: 'Hall A',
          category: 'theatre',
          dateTime: futureDate(3),
          ticketPrice: -10,
          seatsAvailable: 5.5,
        });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/events & GET /api/events/search', () => {
    it('lists only upcoming events sorted by dateTime ascending', async () => {
      const { token: userToken } = await createTestUser({ role: 'user' });

      await Event.create([
        {
          eventCode: 'PAST-1',
          name: 'Old Concert',
          venue: 'Old Hall',
          category: 'concert',
          dateTime: new Date(pastDate(2)),
          ticketPrice: 40,
          seatsAvailable: 10,
        },
        {
          eventCode: 'FUT-2',
          name: 'Later Tech Conf',
          venue: 'Convention Center',
          category: 'conference',
          dateTime: new Date(futureDate(12)),
          ticketPrice: 150,
          seatsAvailable: 300,
        },
        {
          eventCode: 'FUT-1',
          name: 'Sooner Match',
          venue: 'National Stadium',
          category: 'sports',
          dateTime: new Date(futureDate(3)),
          ticketPrice: 60,
          seatsAvailable: 500,
        },
      ]);

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(2);
      expect(res.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'FUT-1',
        'FUT-2',
      ]);
    });

    it('searches upcoming events by name, venue, category, date range, and price range', async () => {
      const { token: userToken } = await createTestUser({ role: 'user' });

      await Event.create([
        {
          eventCode: 'SRCH-1',
          name: 'Symphony Under Stars',
          venue: 'Grand Opera House',
          category: 'concert',
          dateTime: new Date(futureDate(5)),
          ticketPrice: 90,
          seatsAvailable: 120,
        },
        {
          eventCode: 'SRCH-2',
          name: 'Hamlet Live',
          venue: 'Royal Theatre',
          category: 'theatre',
          dateTime: new Date(futureDate(10)),
          ticketPrice: 45,
          seatsAvailable: 80,
        },
        {
          eventCode: 'SRCH-3',
          name: 'AI Summit 2027',
          venue: 'Tech Hub',
          category: 'conference',
          dateTime: new Date(futureDate(20)),
          ticketPrice: 250,
          seatsAvailable: 400,
        },
      ]);

      const byCategory = await request(app)
        .get('/api/events/search?category=theatre')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCategory.status).toBe(200);
      expect(byCategory.body.events).toHaveLength(1);
      expect(byCategory.body.events[0].eventCode).toBe('SRCH-2');

      const byPrice = await request(app)
        .get('/api/events/search?minPrice=40&maxPrice=100')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPrice.status).toBe(200);
      expect(byPrice.body.events).toHaveLength(2);

      const byVenueAndName = await request(app)
        .get('/api/events/search?name=symphony&venue=opera')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenueAndName.status).toBe(200);
      expect(byVenueAndName.body.events).toHaveLength(1);
      expect(byVenueAndName.body.events[0].eventCode).toBe('SRCH-1');

      const byDateRange = await request(app)
        .get(`/api/events/search?startDate=${encodeURIComponent(futureDate(8))}&endDate=${encodeURIComponent(futureDate(15))}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDateRange.status).toBe(200);
      expect(byDateRange.body.events).toHaveLength(1);
      expect(byDateRange.body.events[0].eventCode).toBe('SRCH-2');
    });
  });

  describe('PUT /api/events/:id, DELETE /api/events/:id, POST /api/events/:id/add-seats', () => {
    it('updates event details and rejects duplicate eventCode belonging to another event', async () => {
      const { token: adminToken } = await createTestUser({ role: 'admin' });

      const first = await Event.create({
        eventCode: 'EVT-A',
        name: 'Event A',
        venue: 'Venue A',
        category: 'concert',
        dateTime: new Date(futureDate(5)),
        ticketPrice: 50,
        seatsAvailable: 100,
      });
      const second = await Event.create({
        eventCode: 'EVT-B',
        name: 'Event B',
        venue: 'Venue B',
        category: 'sports',
        dateTime: new Date(futureDate(7)),
        ticketPrice: 80,
        seatsAvailable: 100,
      });

      // Updating own event keeping same code succeeds
      const okUpdate = await request(app)
        .put(`/api/events/${first._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EVT-A', name: 'Event A Updated', ticketPrice: 55 });
      expect(okUpdate.status).toBe(200);
      expect(okUpdate.body.event.name).toBe('Event A Updated');
      expect(okUpdate.body.event.ticketPrice).toBe(55);

      // Updating with another event's code fails with 409
      const dupUpdate = await request(app)
        .put(`/api/events/${second._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EVT-A' });
      expect(dupUpdate.status).toBe(409);
      expect(dupUpdate.body.error).toMatch(/event code/i);
    });

    it('adds seats when valid whole number >= 1 and rejects invalid seat counts', async () => {
      const { token: adminToken } = await createTestUser({ role: 'admin' });

      const evt = await Event.create({
        eventCode: 'SEAT-1',
        name: 'Seat Event',
        venue: 'Hall',
        category: 'theatre',
        dateTime: new Date(futureDate(6)),
        ticketPrice: 30,
        seatsAvailable: 20,
      });

      const badRes = await request(app)
        .post(`/api/events/${evt._id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 0 });
      expect(badRes.status).toBe(400);

      const okRes = await request(app)
        .post(`/api/events/${evt._id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });
      expect(okRes.status).toBe(200);
      expect(okRes.body.event.seatsAvailable).toBe(70);
    });

    it('deletes an event (Admin)', async () => {
      const { token: adminToken } = await createTestUser({ role: 'admin' });

      const evt = await Event.create({
        eventCode: 'DEL-1',
        name: 'Temp Event',
        venue: 'Hall',
        category: 'conference',
        dateTime: new Date(futureDate(6)),
        ticketPrice: 30,
        seatsAvailable: 20,
      });

      const delRes = await request(app)
        .delete(`/api/events/${evt._id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delRes.status).toBe(200);

      const found = await Event.findById(evt._id);
      expect(found).toBeNull();
    });
  });
});
