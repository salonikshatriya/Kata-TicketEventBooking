import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDatabase } from './config/database.js';
import { User } from './models/User.js';
import { Event } from './models/Event.js';

function daysFromNow(days: number, hour = 19): Date {
  const d = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  d.setHours(hour, 0, 0, 0);
  return d;
}

async function seed(): Promise<void> {
  await connectDatabase();

  const adminPasswordHash = await bcrypt.hash('Admin@123', 10);
  const userPasswordHash = await bcrypt.hash('User@123', 10);

  await User.findOneAndUpdate(
    { email: 'admin@eventhub.com' },
    {
      name: 'EventHub Admin',
      email: 'admin@eventhub.com',
      passwordHash: adminPasswordHash,
      role: 'admin',
    },
    { upsert: true, new: true }
  );

  await User.findOneAndUpdate(
    { email: 'user@eventhub.com' },
    {
      name: 'Alex Rivera',
      email: 'user@eventhub.com',
      passwordHash: userPasswordHash,
      role: 'user',
    },
    { upsert: true, new: true }
  );

  const sampleEvents = [
    {
      eventCode: 'CON-2027-01',
      name: 'Aurora Symphony & Electronic Live',
      venue: 'Grand Civic Amphitheatre',
      category: 'concert',
      dateTime: daysFromNow(7, 20),
      ticketPrice: 79.0,
      seatsAvailable: 140,
      description: 'An immersive live orchestral and electronic fusion concert under open skies.',
    },
    {
      eventCode: 'CNF-2027-02',
      name: 'Global Cloud & AI Engineering Summit',
      venue: 'Metropolis Convention Center',
      category: 'conference',
      dateTime: daysFromNow(12, 9),
      ticketPrice: 199.0,
      seatsAvailable: 260,
      description: 'Two days of architecture keynotes, live coding workshops, and distributed systems talks.',
    },
    {
      eventCode: 'SPT-2027-03',
      name: 'Champions Derby Night Match',
      venue: 'National Olympic Stadium',
      category: 'sports',
      dateTime: daysFromNow(16, 18),
      ticketPrice: 55.0,
      seatsAvailable: 420,
      description: 'High-stakes evening derby clash with floodlit stadium atmosphere.',
    },
    {
      eventCode: 'THT-2027-04',
      name: 'The Glass Clockwork — Broadway Tour',
      venue: 'Royal Heritage Playhouse',
      category: 'theatre',
      dateTime: daysFromNow(21, 19),
      ticketPrice: 115.0,
      seatsAvailable: 64,
      description: 'Critically acclaimed modern drama with live chamber ensemble score.',
    },
    {
      eventCode: 'CON-2027-05',
      name: 'Midnight Jazz Quartet Sessions',
      venue: 'Velvet Note Lounge',
      category: 'concert',
      dateTime: daysFromNow(5, 21),
      ticketPrice: 45.0,
      seatsAvailable: 0,
      description: 'Intimate acoustic jazz showcase (currently sold out — admin can add seats).',
    },
    {
      eventCode: 'CNF-2027-06',
      name: 'Product Craft & Design Systems Forum',
      venue: 'Harborview Innovation Hub',
      category: 'conference',
      dateTime: daysFromNow(28, 10),
      ticketPrice: 129.0,
      seatsAvailable: 95,
      description: 'Practical sessions on accessibility, typography, and scalable UI engineering.',
    },
    {
      eventCode: 'SPT-2027-07',
      name: 'City Marathon & Twilight Expo',
      venue: 'Riverside Waterfront Park',
      category: 'sports',
      dateTime: daysFromNow(34, 7),
      ticketPrice: 35.0,
      seatsAvailable: 310,
      description: 'Community 10K & half-marathon entry pass with post-race festival access.',
    },
  ];

  for (const evt of sampleEvents) {
    await Event.findOneAndUpdate({ eventCode: evt.eventCode }, evt, { upsert: true, new: true });
  }

  console.log('Seeded demo admin (admin@eventhub.com / Admin@123), user (user@eventhub.com / User@123), and sample events.');
  await mongoose.disconnect();
}

seed().catch((error) => {
  console.error('Seed failed:', error);
  process.exit(1);
});
