export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

export function formatEventDate(iso: string): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatEventTime(iso: string): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function formatDateTimeFull(iso: string): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function toDateTimeLocalInput(iso?: string): string {
  const date = iso ? new Date(iso) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

const CATEGORY_STYLES: Record<string, { badge: string; accent: string }> = {
  concert: {
    badge: 'bg-violet-50 text-violet-700 border-violet-200',
    accent: 'from-violet-500 to-fuchsia-500',
  },
  conference: {
    badge: 'bg-sky-50 text-sky-700 border-sky-200',
    accent: 'from-sky-500 to-indigo-500',
  },
  sports: {
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    accent: 'from-emerald-500 to-teal-500',
  },
  theatre: {
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
    accent: 'from-amber-500 to-orange-500',
  },
};

export function getCategoryStyle(category: string) {
  const key = category.toLowerCase();
  return (
    CATEGORY_STYLES[key] ?? {
      badge: 'bg-slate-100 text-slate-700 border-slate-200',
      accent: 'from-indigo-500 to-slate-600',
    }
  );
}
