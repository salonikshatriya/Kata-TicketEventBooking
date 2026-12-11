import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, Sparkles, Ticket, X } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { api, ApiError } from './api/client';
import type { BookingItem, EventFormPayload, EventItem, EventSearchParams } from './types';
import { Navbar, type ActiveTab } from './components/Navbar';
import { AuthPage } from './components/AuthPage';
import { SearchFilters } from './components/SearchFilters';
import { EventCard } from './components/EventCard';
import { BookTicketModal } from './components/BookTicketModal';
import { MyBookingsView } from './components/MyBookingsView';
import { AdminConsoleView } from './components/AdminConsoleView';

function Dashboard() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<ActiveTab>('events');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [bookingsLoading, setBookingsLoading] = useState(true);
  const [bookingModalEvent, setBookingModalEvent] = useState<EventItem | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    window.setTimeout(() => setToast(null), 4500);
  };

  const loadEvents = useCallback(async () => {
    setEventsLoading(true);
    try {
      const res = await api.events.list(user?.role === 'admin' && activeTab === 'admin');
      setEvents(res.events);
    } catch (err) {
      showToast('error', err instanceof ApiError ? err.message : 'Failed to load events');
    } finally {
      setEventsLoading(false);
    }
  }, [user?.role, activeTab]);

  const loadBookings = useCallback(async () => {
    setBookingsLoading(true);
    try {
      const res = await api.bookings.myBookings();
      setBookings(res.bookings);
    } catch (err) {
      showToast('error', err instanceof ApiError ? err.message : 'Failed to load bookings');
    } finally {
      setBookingsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
    loadBookings();
  }, [loadEvents, loadBookings]);

  const handleSearch = async (params: EventSearchParams) => {
    setEventsLoading(true);
    try {
      const res = await api.events.search(params);
      setEvents(res.events);
    } catch (err) {
      showToast('error', err instanceof ApiError ? err.message : 'Search failed');
    } finally {
      setEventsLoading(false);
    }
  };

  const handleConfirmBook = async (eventId: string, tickets: number) => {
    const res = await api.events.book(eventId, tickets);
    setBookingModalEvent(null);
    showToast(
      'success',
      `Booked ${res.booking.tickets} ticket(s) for ${res.booking.event?.name ?? 'event'}!`
    );
    await Promise.all([loadEvents(), loadBookings()]);
  };

  const handleCancelBooking = async (bookingId: string) => {
    try {
      await api.bookings.cancel(bookingId);
      showToast('success', 'Booking cancelled and seats returned to event availability.');
      await Promise.all([loadEvents(), loadBookings()]);
    } catch (err) {
      showToast('error', err instanceof ApiError ? err.message : 'Could not cancel booking');
    }
  };

  const handleCreateEvent = async (payload: EventFormPayload) => {
    const res = await api.events.create(payload);
    showToast('success', `Created event ${res.event.eventCode}: ${res.event.name}`);
    await loadEvents();
  };

  const handleUpdateEvent = async (id: string, payload: Partial<EventFormPayload>) => {
    const res = await api.events.update(id, payload);
    showToast('success', `Updated event ${res.event.eventCode}`);
    await loadEvents();
  };

  const handleDeleteEvent = async (id: string) => {
    try {
      await api.events.remove(id);
      showToast('success', 'Event deleted successfully.');
      await loadEvents();
    } catch (err) {
      showToast('error', err instanceof ApiError ? err.message : 'Failed to delete event');
    }
  };

  const handleAddSeats = async (id: string, seats: number) => {
    const res = await api.events.addSeats(id, seats);
    showToast('success', `Added ${seats} seats to ${res.event.name}.`);
    await loadEvents();
  };

  if (!user) return null;

  const activeBookingsCount = bookings.filter((b) => b.status === 'confirmed').length;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar
        user={user}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onLogout={logout}
        bookingCount={activeBookingsCount}
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm">
          <div
            role="status"
            className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-medium shadow-lg ${
              toast.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-rose-200 bg-rose-50 text-rose-800'
            }`}
          >
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="rounded-lg p-1 opacity-70 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {activeTab === 'events' && (
          <div className="space-y-6">
            {/* Hero Banner */}
            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-700 px-6 py-8 text-white shadow-lg shadow-indigo-200/60 sm:px-10">
              <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-indigo-100">
                    <Sparkles className="h-3.5 w-3.5" />
                    Upcoming Live Experiences
                  </div>
                  <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
                    Discover &amp; Book Upcoming Events
                  </h1>
                  <p className="mt-1.5 max-w-xl text-sm text-indigo-100/90">
                    Filter by category, venue, date range, or ticket price and reserve seats
                    instantly.
                  </p>
                </div>

                <div className="flex gap-3">
                  <div className="rounded-2xl bg-white/10 px-5 py-3 backdrop-blur-xs">
                    <div className="flex items-center gap-2 text-xs font-medium text-indigo-100">
                      <CalendarDays className="h-4 w-4" />
                      Upcoming
                    </div>
                    <div className="mt-1 text-2xl font-extrabold">{events.length}</div>
                  </div>
                  <div className="rounded-2xl bg-white/10 px-5 py-3 backdrop-blur-xs">
                    <div className="flex items-center gap-2 text-xs font-medium text-indigo-100">
                      <Ticket className="h-4 w-4" />
                      My Active
                    </div>
                    <div className="mt-1 text-2xl font-extrabold">{activeBookingsCount}</div>
                  </div>
                </div>
              </div>
            </section>

            <SearchFilters onSearch={handleSearch} onReset={loadEvents} />

            {eventsLoading ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div
                    key={n}
                    className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white"
                  />
                ))}
              </div>
            ) : events.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                <h3 className="text-lg font-bold text-slate-900">No matching events found</h3>
                <p className="mt-1 text-sm text-slate-500">
                  Try clearing or adjusting your search filters to see all upcoming events.
                </p>
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {events.map((evt) => (
                  <EventCard
                    key={evt.id}
                    event={evt}
                    onBook={(selected) => setBookingModalEvent(selected)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'bookings' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
                My Bookings
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Review your confirmed tickets and cancel upcoming reservations anytime before the
                event begins.
              </p>
            </div>
            <MyBookingsView
              bookings={bookings}
              loading={bookingsLoading}
              onCancelBooking={handleCancelBooking}
              onBrowseEvents={() => setActiveTab('events')}
            />
          </div>
        )}

        {activeTab === 'admin' && user.role === 'admin' && (
          <AdminConsoleView
            events={events}
            onCreateEvent={handleCreateEvent}
            onUpdateEvent={handleUpdateEvent}
            onDeleteEvent={handleDeleteEvent}
            onAddSeats={handleAddSeats}
          />
        )}
      </main>

      {bookingModalEvent && (
        <BookTicketModal
          event={bookingModalEvent}
          onClose={() => setBookingModalEvent(null)}
          onConfirm={handleConfirmBook}
        />
      )}
    </div>
  );
}

function AppContent() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
      </div>
    );
  }

  return user ? <Dashboard /> : <AuthPage />;
}

export function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
