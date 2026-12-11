import type {
  AuthResponse,
  BookingItem,
  EventFormPayload,
  EventItem,
  EventSearchParams,
  User,
} from '../types';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function getToken(): string | null {
  return localStorage.getItem('eventhub_token');
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data.error || 'Something went wrong', res.status);
  }

  return data as T;
}

export const api = {
  auth: {
    register: (payload: { name: string; email: string; password: string }) =>
      request<AuthResponse>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    login: (payload: { email: string; password: string }) =>
      request<AuthResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    me: () => request<{ user: User }>('/auth/me'),
  },

  events: {
    list: (includePast = false) =>
      request<{ events: EventItem[] }>(`/events${includePast ? '?includePast=true' : ''}`),

    search: (params: EventSearchParams) => {
      const query = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== '' && value !== false) {
          query.set(key, String(value));
        }
      });
      const qs = query.toString();
      return request<{ events: EventItem[] }>(`/events/search${qs ? `?${qs}` : ''}`);
    },

    create: (payload: EventFormPayload) =>
      request<{ event: EventItem }>('/events', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    update: (id: string, payload: Partial<EventFormPayload>) =>
      request<{ event: EventItem }>(`/events/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),

    remove: (id: string) =>
      request<{ message: string }>(`/events/${id}`, {
        method: 'DELETE',
      }),

    addSeats: (id: string, seats: number) =>
      request<{ event: EventItem }>(`/events/${id}/add-seats`, {
        method: 'POST',
        body: JSON.stringify({ seats }),
      }),

    book: (id: string, tickets: number) =>
      request<{ booking: BookingItem }>(`/events/${id}/book`, {
        method: 'POST',
        body: JSON.stringify({ tickets }),
      }),
  },

  bookings: {
    myBookings: () => request<{ bookings: BookingItem[] }>('/bookings/me'),
    cancel: (bookingId: string) =>
      request<{ booking: BookingItem }>(`/bookings/${bookingId}/cancel`, {
        method: 'POST',
      }),
  },
};
