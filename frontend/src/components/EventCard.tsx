import { Calendar, Clock, MapPin, Ticket, Users } from 'lucide-react';
import type { EventItem } from '../types';
import {
  formatCurrency,
  formatEventDate,
  formatEventTime,
  getCategoryStyle,
} from '../utils/formatters';

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

export function EventCard({ event, onBook }: EventCardProps) {
  const isSoldOut = event.seatsAvailable <= 0;
  const hasStarted = new Date(event.dateTime) <= new Date();
  const isDisabled = isSoldOut || hasStarted;
  const style = getCategoryStyle(event.category);

  let buttonLabel = 'Book Tickets';
  if (hasStarted) buttonLabel = 'Event Started';
  else if (isSoldOut) buttonLabel = 'Sold Out';

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-200/60">
      <div className={`h-2 w-full bg-gradient-to-r ${style.accent}`} />

      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${style.badge}`}
          >
            {event.category}
          </span>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-600">
            {event.eventCode}
          </span>
        </div>

        <h3 className="mt-3.5 text-lg font-bold leading-snug text-slate-900 group-hover:text-indigo-600 transition-colors">
          {event.name}
        </h3>

        {event.description && (
          <p className="mt-2 line-clamp-2 text-sm text-slate-500">{event.description}</p>
        )}

        <dl className="mt-4 space-y-2 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-indigo-500" />
            <span>{formatEventDate(event.dateTime)}</span>
            <Clock className="ml-2 h-4 w-4 shrink-0 text-indigo-500" />
            <span>{formatEventTime(event.dateTime)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-indigo-500" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-indigo-500" />
            <span>
              {isSoldOut ? (
                <span className="font-semibold text-rose-600">0 seats left</span>
              ) : event.seatsAvailable <= 15 ? (
                <span className="font-semibold text-amber-600">
                  Only {event.seatsAvailable} seats left!
                </span>
              ) : (
                <span>{event.seatsAvailable} seats available</span>
              )}
            </span>
          </div>
        </dl>

        <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
          <div>
            <span className="block text-xs font-medium text-slate-400">Price per ticket</span>
            <span className="text-xl font-extrabold text-slate-900">
              {formatCurrency(event.ticketPrice)}
            </span>
          </div>

          <button
            type="button"
            disabled={isDisabled}
            onClick={() => onBook(event)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition focus:outline-none focus:ring-4 focus:ring-indigo-500/20 ${
              isDisabled
                ? 'cursor-not-allowed bg-slate-100 text-slate-400'
                : 'bg-indigo-600 text-white shadow-sm shadow-indigo-200 hover:bg-indigo-700'
            }`}
          >
            <Ticket className="h-4 w-4" />
            {buttonLabel}
          </button>
        </div>
      </div>
    </article>
  );
}
