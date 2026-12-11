import { useState, type FormEvent } from 'react';
import { Pencil, Plus, PlusCircle, Trash2, Users, X } from 'lucide-react';
import type { EventFormPayload, EventItem } from '../types';
import {
  formatCurrency,
  formatDateTimeFull,
  toDateTimeLocalInput,
} from '../utils/formatters';
import { ApiError } from '../api/client';

interface AdminConsoleViewProps {
  events: EventItem[];
  onCreateEvent: (payload: EventFormPayload) => Promise<void>;
  onUpdateEvent: (id: string, payload: Partial<EventFormPayload>) => Promise<void>;
  onDeleteEvent: (id: string) => Promise<void>;
  onAddSeats: (id: string, seats: number) => Promise<void>;
}

const DEFAULT_FORM = (): EventFormPayload => ({
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  dateTime: toDateTimeLocalInput(),
  ticketPrice: 50,
  seatsAvailable: 100,
  description: '',
});

export function AdminConsoleView({
  events,
  onCreateEvent,
  onUpdateEvent,
  onDeleteEvent,
  onAddSeats,
}: AdminConsoleViewProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [form, setForm] = useState<EventFormPayload>(DEFAULT_FORM());
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [seatModalEvent, setSeatModalEvent] = useState<EventItem | null>(null);
  const [seatsToAdd, setSeatsToAdd] = useState(50);
  const [seatError, setSeatError] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const openCreate = () => {
    setEditingEvent(null);
    setForm(DEFAULT_FORM());
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (evt: EventItem) => {
    setEditingEvent(evt);
    setForm({
      eventCode: evt.eventCode,
      name: evt.name,
      venue: evt.venue,
      category: evt.category,
      dateTime: toDateTimeLocalInput(evt.dateTime),
      ticketPrice: evt.ticketPrice,
      seatsAvailable: evt.seatsAvailable,
      description: evt.description ?? '',
    });
    setFormError('');
    setFormOpen(true);
  };

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      const payload: EventFormPayload = {
        ...form,
        dateTime: new Date(form.dateTime).toISOString(),
        ticketPrice: Number(form.ticketPrice),
        seatsAvailable: Number(form.seatsAvailable),
      };
      if (editingEvent) {
        await onUpdateEvent(editingEvent.id, payload);
      } else {
        await onCreateEvent(payload);
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Failed to save event');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddSeatsSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!seatModalEvent) return;
    setSeatError('');
    setSubmitting(true);
    try {
      await onAddSeats(seatModalEvent.id, Number(seatsToAdd));
      setSeatModalEvent(null);
    } catch (err) {
      setSeatError(err instanceof ApiError ? err.message : 'Failed to add seats');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Event Management Console</h2>
          <p className="mt-1 text-sm text-slate-500">
            Create new events, update schedules or pricing, allocate additional seats, or remove
            cancelled events.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-200 transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Add New Event
        </button>
      </div>

      {/* Events Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Code</th>
                <th className="px-5 py-3.5">Event & Venue</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Date & Time</th>
                <th className="px-5 py-3.5">Price</th>
                <th className="px-5 py-3.5">Seats</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {events.map((evt) => (
                <tr key={evt.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-5 py-4 font-mono text-xs font-semibold text-indigo-700">
                    {evt.eventCode}
                  </td>
                  <td className="px-5 py-4">
                    <div className="font-semibold text-slate-900">{evt.name}</div>
                    <div className="text-xs text-slate-500">{evt.venue}</div>
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 capitalize text-slate-600">
                    {evt.category}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                    {formatDateTimeFull(evt.dateTime)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-900">
                    {formatCurrency(evt.ticketPrice)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        evt.seatsAvailable === 0
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      <Users className="h-3 w-3" />
                      {evt.seatsAvailable}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSeatModalEvent(evt);
                          setSeatsToAdd(50);
                          setSeatError('');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                        title="Add seats"
                      >
                        <PlusCircle className="h-3.5 w-3.5" />
                        Seats
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(evt)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                        title="Edit event"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      {deleteConfirmId === evt.id ? (
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteEvent(evt.id);
                            setDeleteConfirmId(null);
                          }}
                          className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                        >
                          Confirm?
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmId(evt.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                          title="Delete event"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {events.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-slate-500">
                    No events created yet. Click &ldquo;Add New Event&rdquo; to create your first
                    event.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Event Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h3 className="text-lg font-bold text-slate-900">
                {editingEvent ? `Edit ${editingEvent.eventCode}` : 'Create New Event'}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4 p-6">
              {formError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
                >
                  {formError}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="evt-code" className="block text-sm font-medium text-slate-700">
                    Event Code
                  </label>
                  <input
                    id="evt-code"
                    type="text"
                    required
                    value={form.eventCode}
                    onChange={(e) => setForm({ ...form, eventCode: e.target.value })}
                    placeholder="CON-2027-08"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm uppercase focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="evt-cat" className="block text-sm font-medium text-slate-700">
                    Category
                  </label>
                  <select
                    id="evt-cat"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm capitalize focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="concert">Concert</option>
                    <option value="conference">Conference</option>
                    <option value="sports">Sports</option>
                    <option value="theatre">Theatre</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="evt-name" className="block text-sm font-medium text-slate-700">
                  Event Name
                </label>
                <input
                  id="evt-name"
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Summer Indie Gala"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="evt-venue" className="block text-sm font-medium text-slate-700">
                  Venue
                </label>
                <input
                  id="evt-venue"
                  type="text"
                  required
                  value={form.venue}
                  onChange={(e) => setForm({ ...form, venue: e.target.value })}
                  placeholder="Grand Civic Hall"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="sm:col-span-1">
                  <label htmlFor="evt-price" className="block text-sm font-medium text-slate-700">
                    Price ($)
                  </label>
                  <input
                    id="evt-price"
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    value={form.ticketPrice}
                    onChange={(e) => setForm({ ...form, ticketPrice: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label htmlFor="evt-seats" className="block text-sm font-medium text-slate-700">
                    Seats
                  </label>
                  <input
                    id="evt-seats"
                    type="number"
                    min={0}
                    step={1}
                    required
                    value={form.seatsAvailable}
                    onChange={(e) => setForm({ ...form, seatsAvailable: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label htmlFor="evt-date" className="block text-sm font-medium text-slate-700">
                    Date & Time
                  </label>
                  <input
                    id="evt-date"
                    type="datetime-local"
                    required
                    value={form.dateTime}
                    onChange={(e) => setForm({ ...form, dateTime: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="evt-desc" className="block text-sm font-medium text-slate-700">
                  Description (optional)
                </label>
                <textarea
                  id="evt-desc"
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Short event summary for attendees..."
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
                >
                  {submitting ? 'Saving...' : editingEvent ? 'Save Changes' : 'Create Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Seats Modal */}
      {seatModalEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Add Seats</h3>
              <button
                type="button"
                onClick={() => setSeatModalEvent(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-sm text-slate-500">
              {seatModalEvent.name} (currently {seatModalEvent.seatsAvailable} seats)
            </p>

            {seatError && (
              <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {seatError}
              </div>
            )}

            <form onSubmit={handleAddSeatsSubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="add-seats-input" className="block text-sm font-medium text-slate-700">
                  Additional Seats
                </label>
                <input
                  id="add-seats-input"
                  type="number"
                  min={1}
                  step={1}
                  required
                  value={seatsToAdd}
                  onChange={(e) => setSeatsToAdd(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSeatModalEvent(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {submitting ? 'Adding...' : 'Add Seats'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
