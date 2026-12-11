import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventCard } from '../components/EventCard';
import { BookTicketModal } from '../components/BookTicketModal';
import { MyBookingsView } from '../components/MyBookingsView';
import type { BookingItem, EventItem } from '../types';

const futureIso = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const pastIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

const sampleEvent: EventItem = {
  id: 'evt-1',
  eventCode: 'CON-101',
  name: 'Neon Symphony Live',
  venue: 'City Arena',
  category: 'concert',
  dateTime: futureIso,
  ticketPrice: 50,
  seatsAvailable: 10,
  description: 'An evening of live orchestral music.',
};

describe('Frontend Event & Booking Components', () => {
  it('enables Book button for upcoming events with seats and calls onBook', async () => {
    const user = userEvent.setup();
    const onBook = vi.fn();
    render(<EventCard event={sampleEvent} onBook={onBook} />);

    const bookBtn = screen.getByRole('button', { name: /book tickets/i });
    expect(bookBtn).toBeEnabled();
    await user.click(bookBtn);
    expect(onBook).toHaveBeenCalledWith(sampleEvent);
  });

  it('disables Book button when event is sold out', () => {
    render(<EventCard event={{ ...sampleEvent, seatsAvailable: 0 }} onBook={vi.fn()} />);

    const soldOutBtn = screen.getByRole('button', { name: /sold out/i });
    expect(soldOutBtn).toBeDisabled();
  });

  it('disables Book button when event has already started', () => {
    render(<EventCard event={{ ...sampleEvent, dateTime: pastIso }} onBook={vi.fn()} />);

    const startedBtn = screen.getByRole('button', { name: /event started/i });
    expect(startedBtn).toBeDisabled();
  });

  it('calculates total price in BookTicketModal and submits selected quantity', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(<BookTicketModal event={sampleEvent} onClose={vi.fn()} onConfirm={onConfirm} />);

    expect(screen.getByText('$50.00')).toBeInTheDocument();

    const plusBtn = screen.getByRole('button', { name: /increase tickets/i });
    await user.click(plusBtn);
    await user.click(plusBtn);

    expect(screen.getByText('$150.00')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(onConfirm).toHaveBeenCalledWith('evt-1', 3);
  });

  it('shows Cancel Booking button only on confirmed upcoming bookings', () => {
    const bookings: BookingItem[] = [
      {
        id: 'b-1',
        user: 'u-1',
        event: sampleEvent,
        tickets: 2,
        totalPrice: 100,
        bookedAt: new Date().toISOString(),
        status: 'confirmed',
      },
      {
        id: 'b-2',
        user: 'u-1',
        event: { ...sampleEvent, id: 'evt-2', name: 'Old Concert', dateTime: pastIso },
        tickets: 1,
        totalPrice: 50,
        bookedAt: new Date().toISOString(),
        status: 'confirmed',
      },
      {
        id: 'b-3',
        user: 'u-1',
        event: { ...sampleEvent, id: 'evt-3', name: 'Cancelled Event' },
        tickets: 1,
        totalPrice: 50,
        bookedAt: new Date().toISOString(),
        status: 'cancelled',
      },
    ];

    render(
      <MyBookingsView
        bookings={bookings}
        loading={false}
        onCancelBooking={vi.fn()}
        onBrowseEvents={vi.fn()}
      />
    );

    const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);
    expect(screen.getByText(/event started/i)).toBeInTheDocument();
  });
});
