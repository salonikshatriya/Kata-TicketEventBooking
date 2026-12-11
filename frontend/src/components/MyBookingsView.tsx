import { useState } from 'react';
import { Calendar, CheckCircle2, Clock, MapPin, Ticket, XCircle } from 'lucide-react';
import type { BookingItem } from '../types';
import { formatCurrency, formatDateTimeFull } from '../utils/formatters';

interface MyBookingsViewProps {
  bookings: BookingItem[];
  loading: boolean;
  onCancelBooking: (bookingId: string) => Promise<void>;
  onBrowseEvents: () => void;
}

export function MyBookingsView({
  bookings,
  loading,
  onCancelBooking,
  onBrowseEvents,
}: MyBookingsViewProps) {
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const handleConfirmCancel = async (bookingId: string) => {
    setCancellingId(bookingId);
    try {
      await onCancelBooking(bookingId);
      setConfirmingId(null);
    } finally {
      setCancellingId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
          />
        ))}
      </div>
    );
  }

  if (bookings.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
          <Ticket className="h-7 w-7" />
        </div>
        <h3 className="mt-4 text-lg font-bold text-slate-900">No bookings yet</h3>
        <p className="mx-auto mt-1.5 max-w-sm text-sm text-slate-500">
          You haven&apos;t booked any event tickets yet. Explore upcoming events to reserve your
          seats.
        </p>
        <button
          type="button"
          onClick={onBrowseEvents}
          className="mt-6 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-200 transition hover:bg-indigo-700"
        >
          Explore Events
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {bookings.map((booking) => {
        const event = booking.event;
        const canCancel =
          booking.status === 'confirmed' &&
          event !== null &&
          new Date(event.dateTime) > new Date();
        const isConfirmed = booking.status === 'confirmed';

        return (
          <article
            key={booking.id}
            className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:flex-row sm:items-center"
          >
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                    isConfirmed
                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                      : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'
                  }`}
                >
                  {isConfirmed ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5" />
                  )}
                  {isConfirmed ? 'Confirmed' : 'Cancelled'}
                </span>

                {event && (
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-600">
                    {event.eventCode}
                  </span>
                )}
                <span className="text-xs text-slate-400">
                  Booked {formatDateTimeFull(booking.bookedAt)}
                </span>
              </div>

              <h3 className="text-lg font-bold text-slate-900">
                {event ? event.name : 'Event Removed'}
              </h3>

              {event && (
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-indigo-500" />
                    {formatDateTimeFull(event.dateTime)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-indigo-500" />
                    {event.venue}
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 sm:border-t-0 sm:pt-0">
              <div className="text-left sm:text-right">
                <div className="text-xs font-medium text-slate-400">
                  {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                </div>
                <div className="text-xl font-extrabold text-slate-900">
                  {formatCurrency(booking.totalPrice)}
                </div>
              </div>

              {canCancel ? (
                confirmingId === booking.id ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleConfirmCancel(booking.id)}
                      className="rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-60"
                    >
                      {cancellingId === booking.id ? 'Cancelling...' : 'Confirm Cancel'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmingId(null)}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      Keep
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmingId(booking.id)}
                    className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-100"
                  >
                    Cancel Booking
                  </button>
                )
              ) : (
                isConfirmed &&
                event && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
                    <Clock className="h-3.5 w-3.5" />
                    Event started
                  </span>
                )
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
