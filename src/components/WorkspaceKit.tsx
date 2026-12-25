import { useEffect, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';

const ICON_PATHS: Record<string, string> = {
  pulse: 'M2 12h5l3-7 4 14 3-7h5',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  users:
    'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-4M16 3a4 4 0 0 1 0 8M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  shield: 'M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Zm-3-10 2 2 4-4',
  building: 'M3 21h18M5 21V7h4V3h10v18M9 11h1m4 0h1m-6 4h1m4 0h1m-3 6v-3',
  calendar:
    'M7 3v4m10-4v4M3 10h18M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z',
  wallet: 'M20 8V5H5a2 2 0 0 0 0 4h15a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7m19 6h-6v4h6',
  chart: 'M3 3v18h18M8 16v-4m5 4V8m5 8v-6',
  file: 'M6 3h8l4 4v14H6zM14 3v5h4M9 13h6m-6 4h6',
  settings: 'M4 7h16M4 17h16M8 4v6m8 4v6',
  swap: 'M3 7h17l-4-4m5 14H4l4 4',
  down: 'm6 9 6 6 6-6',
  right: 'm9 18 6-6-6-6',
  left: 'm15 18-6-6 6-6',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  plus: 'M12 5v14M5 12h14',
  search: 'M21 21l-4.4-4.4M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z',
  menu: 'M4 6h16M4 12h16M4 18h16',
  close: 'm6 6 12 12M18 6 6 18',
  edit: 'm14 5 5 5M4 20l4-1 12-12-4-4L4 15z',
  trash: 'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  info: 'M12 11v5m0-8h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',
  check: 'm5 12 4 4L19 6',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14 5-5-5-5m5 5H9',
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  video: 'm22 8-6 4 6 4V8ZM3 6h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z',
  download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4m4-5 5 5 5-5m-5 5V3',
  message: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
};

export function WsIcon({ name, size = 19 }: { name: string; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      <path d={ICON_PATHS[name] ?? ICON_PATHS.info} />
    </svg>
  );
}

export const wsFocus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
export const wsButton = `inline-flex min-h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-line bg-white px-3.5 text-sm font-bold text-ink transition-colors hover:bg-canvas ${wsFocus}`;
export const wsPrimary = `inline-flex min-h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-brand px-4 text-sm font-bold text-white transition-colors hover:bg-[#066468] ${wsFocus}`;
export const wsDanger = `inline-flex min-h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#f2c8cb] bg-[#fbe7e8] px-3.5 text-sm font-bold text-[#9c3543] transition-colors hover:bg-[#f7d7d9] ${wsFocus}`;
export const wsInput = `min-h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink placeholder:text-muted ${wsFocus}`;
export const wsPanel = 'rounded-xl border border-line bg-white shadow-[0_2px_4px_#133c3f05]';

export const STATUS_COLORS: Record<string, string> = {
  Confirmed: 'bg-[#e3f2fc] text-[#205886]',
  Upcoming: 'bg-[#e3f2fc] text-[#205886]',
  'In Consultation': 'bg-[#fff1d8] text-[#835116]',
  Completed: 'bg-[#daf3eb] text-[#11644e]',
  Verified: 'bg-[#daf3eb] text-[#11644e]',
  Approved: 'bg-[#daf3eb] text-[#11644e]',
  Resolved: 'bg-[#daf3eb] text-[#11644e]',
  Paid: 'bg-[#daf3eb] text-[#11644e]',
  Active: 'bg-[#daf3eb] text-[#11644e]',
  Available: 'bg-[#daf3eb] text-[#11644e]',
  Pending: 'bg-[#fff1d8] text-[#835116]',
  Open: 'bg-[#fff1d8] text-[#835116]',
  Unpaid: 'bg-[#fff1d8] text-[#835116]',
  Booked: 'bg-[#fff1d8] text-[#835116]',
  Cancelled: 'bg-[#fbe7e8] text-[#9c3543]',
  Suspended: 'bg-[#fbe7e8] text-[#9c3543]',
  Rejected: 'bg-[#fbe7e8] text-[#9c3543]',
  Missed: 'bg-[#fbe7e8] text-[#9c3543]',
  Inactive: 'bg-[#fbe7e8] text-[#9c3543]',
  Refunded: 'bg-[#e9f3f4] text-[#28636a]',
  'Partial Refund': 'bg-[#e9f3f4] text-[#28636a]',
  Failed: 'bg-[#fbe7e8] text-[#9c3543]',
};

export function dateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;
}

export function localDate(dayOffset = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  return dateKey(d);
}

/**
 * Safely convert MediNova human dates ("21 Dec 2026", "Today", "Tomorrow", ISO timestamps)
 * into a local YYYY-MM-DD key so AnalyticsCalendar never crashes on Invalid Date.
 */
export function toIsoDateKey(raw?: string, fallbackIso?: string): string {
  const val = (raw ?? '').trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(val)) return val.slice(0, 10);
  if (/^today$/i.test(val)) return localDate(0);
  if (/^tomorrow$/i.test(val)) return localDate(1);
  if (/^yesterday$/i.test(val)) return localDate(-1);
  if (val) {
    const parsed = new Date(val);
    if (!Number.isNaN(parsed.getTime())) return dateKey(parsed);
  }
  if (fallbackIso) {
    const parsed = new Date(fallbackIso);
    if (!Number.isNaN(parsed.getTime())) return dateKey(parsed);
  }
  return localDate(0);
}

export function safeDateLabel(
  isoOrHuman: string,
  options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' }
): string {
  const key = toIsoDateKey(isoOrHuman);
  const parsed = new Date(`${key}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoOrHuman || '—';
  return parsed.toLocaleDateString('en-US', options);
}

export function money(value: number): string {
  return `৳${Number(value || 0).toLocaleString('en-US')}`;
}

export function WsBadge({ children }: { children: string }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${
        STATUS_COLORS[children] ?? 'bg-[#e9f3f4] text-[#28636a]'
      }`}
    >
      {children}
    </span>
  );
}

export function WsAvatar({ name, color = 0 }: { name: string; color?: number }) {
  const cleaned = (name || 'U').replace(/^Dr\.?\s+/i, '').trim();
  const initials =
    cleaned
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0] ?? '')
      .join('')
      .toUpperCase() || 'U';
  const palette = [
    'bg-[#d9eeec] text-[#155e60]',
    'bg-[#ebe6fa] text-[#563b94]',
    'bg-[#feeede] text-[#874d22]',
  ];
  return (
    <span
      aria-hidden="true"
      className={`grid size-9 shrink-0 place-items-center rounded-full text-xs font-bold ${
        palette[Math.abs(color) % 3]
      }`}
    >
      {initials}
    </span>
  );
}

export function WsPerson({
  name,
  detail,
  color = 0,
}: {
  name: string;
  detail: string;
  color?: number;
}) {
  return (
    <div className="flex items-center gap-3">
      <WsAvatar name={name} color={color} />
      <div className="min-w-0">
        <div className="truncate font-bold text-ink">{name}</div>
        <div className="mt-0.5 truncate text-xs text-muted">{detail}</div>
      </div>
    </div>
  );
}

export function WsAction({
  icon,
  label,
  onClick,
  danger = false,
}: {
  icon: string;
  label: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg text-muted transition-colors ${
        danger ? 'hover:bg-[#fbe7e8] hover:text-[#9c3543]' : 'hover:bg-canvas hover:text-brand'
      } ${wsFocus}`}
    >
      <WsIcon name={icon} size={17} />
    </button>
  );
}

export const ANALYTICS_PERIODS = ['All time', 'Last 7 days', 'Last 30 days'] as const;
export type AnalyticsFilter = { period: (typeof ANALYTICS_PERIODS)[number] } | { day: string };
export const ALL_TIME_FILTER: AnalyticsFilter = { period: 'All time' };
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export function AnalyticsCalendar({
  filter,
  dates,
  onChange,
}: {
  filter: AnalyticsFilter;
  dates: string[];
  onChange: (next: AnalyticsFilter) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const activeDay = 'day' in filter ? filter.day : undefined;
  const today = localDate();
  const [month, setMonth] = useState(() => new Date(`${activeDay ?? today}T12:00:00`));
  const [open, setOpen] = useState(false);

  const dateCounts = new Map<string, number>();
  for (const d of dates) dateCounts.set(d, (dateCounts.get(d) ?? 0) + 1);

  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const firstWeekday = new Date(year, monthIndex, 1).getDay();
  const monthLength = new Date(year, monthIndex + 1, 0).getDate();
  const monthLabel = month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const filterLabel = 'day' in filter ? safeDateLabel(filter.day) : filter.period;

  function openCalendar() {
    setMonth(new Date(`${activeDay ?? today}T12:00:00`));
    dialog.current?.showModal();
    setOpen(true);
  }
  function select(next: AnalyticsFilter) {
    onChange(next);
    dialog.current?.close();
  }

  return (
    <div className="flex max-w-full flex-wrap items-center gap-2">
      {activeDay && (
        <button
          type="button"
          className={`${wsButton} text-brand`}
          onClick={() => onChange(ALL_TIME_FILTER)}
        >
          All time
        </button>
      )}
      <button
        ref={trigger}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="analytics-calendar"
        onClick={openCalendar}
        className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border border-line bg-white px-2.5 py-2 pr-3.5 text-left shadow-[0_2px_4px_#133c3f08] transition-colors hover:border-brand ${wsFocus}`}
      >
        <span className="grid size-9 place-items-center rounded-lg bg-[#e2f2f0] text-brand">
          <WsIcon name="calendar" size={19} />
        </span>
        <span>
          <span className="block text-xs leading-tight text-muted">Reporting date</span>
          <span className="block text-sm leading-tight font-bold text-ink">{filterLabel}</span>
        </span>
        <span className="ml-1 text-muted">
          <WsIcon name="down" size={15} />
        </span>
      </button>

      <dialog
        id="analytics-calendar"
        ref={dialog}
        aria-labelledby="analytics-calendar-title"
        aria-describedby="analytics-calendar-description"
        onClose={() => {
          setOpen(false);
          trigger.current?.focus();
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
        className={`${wsPanel} m-auto max-h-[90dvh] w-[384px] max-w-[calc(100%-8px)] overflow-auto p-0 text-ink shadow-2xl backdrop:bg-[#10272b]/45`}
      >
        <div className="p-4">
          <div className="mx-1 flex items-start justify-between gap-2">
            <div>
              <h2 id="analytics-calendar-title" className="font-heading text-xl font-extrabold">
                Reporting date
              </h2>
              <p id="analytics-calendar-description" className="mt-1 text-sm text-muted">
                Pick a day to see its bookings and earnings.
              </p>
            </div>
            <WsAction icon="close" label="Close calendar" onClick={() => dialog.current?.close()} />
          </div>
          <div
            aria-label="Reporting periods"
            role="group"
            className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-canvas p-1"
          >
            {ANALYTICS_PERIODS.map((period) => {
              const pressed = 'period' in filter && filter.period === period;
              return (
                <button
                  key={period}
                  type="button"
                  aria-pressed={pressed}
                  onClick={() => select({ period })}
                  className={`min-h-10 cursor-pointer rounded-lg px-1 text-xs font-bold transition-colors sm:text-sm ${wsFocus} ${
                    pressed ? 'bg-brand text-white' : 'text-muted hover:bg-white hover:text-ink'
                  }`}
                >
                  {period}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex items-center justify-between">
            <WsAction
              icon="left"
              label="Previous month"
              onClick={() => setMonth(new Date(year, monthIndex - 1, 1))}
            />
            <h3 aria-live="polite" className="font-heading text-base font-extrabold">
              {monthLabel}
            </h3>
            <WsAction
              icon="right"
              label="Next month"
              onClick={() => setMonth(new Date(year, monthIndex + 1, 1))}
            />
          </div>
          <div className="grid grid-cols-7 text-center">
            {WEEKDAYS.map((day) => (
              <span key={day} aria-hidden="true" className="py-2 text-xs font-bold text-muted">
                {day}
              </span>
            ))}
            {Array.from({ length: firstWeekday }, (_, i) => (
              <span key={`b-${i}`} aria-hidden="true" />
            ))}
            {Array.from({ length: monthLength }, (_, i) => {
              const day = dateKey(new Date(year, monthIndex, i + 1));
              const count = dateCounts.get(day) ?? 0;
              const current = day === activeDay;
              return (
                <button
                  key={day}
                  type="button"
                  aria-pressed={current}
                  aria-current={day === today ? 'date' : undefined}
                  aria-label={`${safeDateLabel(day, {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  })}, ${count} ${count === 1 ? 'booking' : 'bookings'}`}
                  onClick={() => select({ day })}
                  className={`relative mx-auto flex min-h-10 w-full max-w-11 cursor-pointer items-center justify-center rounded-lg pb-1 text-sm font-bold ${wsFocus} ${
                    current
                      ? 'bg-brand text-white'
                      : count
                      ? 'text-brand hover:bg-[#e2f2f0]'
                      : 'text-muted hover:bg-canvas'
                  } ${day === today && !current ? 'ring-1 ring-brand ring-inset' : ''}`}
                >
                  {i + 1}
                  {count > 0 && (
                    <span
                      aria-hidden="true"
                      className={`absolute bottom-1 size-1.5 rounded-full ${
                        current ? 'bg-white' : 'bg-brand'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-2">
            <p className="ml-1 flex items-center gap-2 text-xs text-muted">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-brand" /> Days with bookings
            </p>
            <button
              type="button"
              className={`${wsButton} text-brand`}
              onClick={() => select({ day: today })}
            >
              Today
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}

export type WsRow = { id: string | number; search: string; cells: ReactNode[] };

export function WsTable({
  columns,
  rows,
  paginate = true,
  emptyMessage = 'No matching records.',
}: {
  columns: string[];
  rows: WsRow[];
  paginate?: boolean;
  emptyMessage?: string;
}) {
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const max = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(page, max);
  const shown = paginate ? rows.slice((current - 1) * size, current * size) : rows;

  return (
    <div className={`${wsPanel} overflow-hidden`}>
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Results table">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="border-b border-line bg-[#f7fafa] text-muted">
            <tr>
              {columns.map((column) => (
                <th
                  key={column}
                  scope="col"
                  className={`px-4 py-3.5 text-xs font-bold first:pl-5 last:pr-5 ${
                    column === 'Actions' ? 'text-right' : ''
                  }`}
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {shown.map((row) => (
              <tr key={row.id} className="transition-colors hover:bg-[#fafcfc]">
                {row.cells.map((cell, i) => (
                  <td key={i} className="px-4 py-3 first:pl-5 last:pr-5">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
            {!shown.length && (
              <tr>
                <td colSpan={columns.length} className="px-5 py-12 text-center text-muted">
                  {emptyMessage}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {paginate && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2 text-sm text-muted">
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2">
              Rows per page
              <select
                className="min-h-9 rounded-md border border-line bg-white px-2 text-ink"
                value={size}
                onChange={(e) => {
                  setSize(Number(e.target.value));
                  setPage(1);
                }}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </label>
            <span>Total: {rows.length}</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              className="grid size-9 cursor-pointer place-items-center rounded-lg hover:bg-canvas disabled:cursor-not-allowed disabled:text-[#9cb0b4]"
              disabled={current === 1}
              aria-label="Previous page"
              onClick={() => setPage(current - 1)}
            >
              <WsIcon name="left" size={17} />
            </button>
            <span className="rounded-md bg-brand px-3 py-1.5 text-xs font-bold text-white">
              {current}
            </span>
            <button
              type="button"
              className="grid size-9 cursor-pointer place-items-center rounded-lg hover:bg-canvas disabled:cursor-not-allowed disabled:text-[#9cb0b4]"
              disabled={current === max}
              aria-label="Next page"
              onClick={() => setPage(current + 1)}
            >
              <WsIcon name="right" size={17} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function WsChartCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className={`${wsPanel} min-w-0 p-5 sm:p-6`}>
      <h2 className="font-heading text-lg font-extrabold text-ink">{title}</h2>
      <p className="mt-1 text-sm text-muted">{description}</p>
      {children}
    </section>
  );
}

export function StatusDonut({
  total,
  entries,
}: {
  total: number;
  entries: { label: string; color: string; count: number }[];
}) {
  let offset = 0;
  return (
    <div className="mt-5 flex min-h-[202px] flex-wrap items-center justify-center gap-x-9 gap-y-4">
      <div className="relative grid size-[180px] shrink-0 place-items-center">
        <svg className="absolute inset-0 size-full -rotate-90" viewBox="0 0 180 180" aria-hidden="true">
          <circle cx="90" cy="90" r="71" fill="none" stroke="#edf3f3" strokeWidth="20" />
          {total > 0 &&
            entries.map(({ label, count, color }) => {
              if (!count) return null;
              const share = (count / total) * 100;
              const start = offset;
              offset += share;
              return (
                <circle
                  key={label}
                  cx="90"
                  cy="90"
                  r="71"
                  fill="none"
                  stroke={color}
                  strokeWidth="20"
                  pathLength="100"
                  strokeDasharray={`${share === 100 ? 100 : Math.max(0, share - 1.4)} 100`}
                  strokeDashoffset={-start}
                />
              );
            })}
        </svg>
        <div className="text-center">
          <div className="font-heading text-3xl font-extrabold text-ink">{total}</div>
          <div className="text-sm text-muted">Bookings</div>
        </div>
      </div>
      <ul className="min-w-[140px] space-y-3 text-sm">
        {entries.map(({ label, color, count }) => (
          <li key={label} className="flex items-center gap-2.5">
            <span className="size-2.5 rounded-full" style={{ backgroundColor: color }} />
            <span className="text-muted">{label}</span>
            <strong className="ml-auto text-ink tabular-nums">{count}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PaymentBars({ paid, unpaid }: { paid: number; unpaid: number }) {
  const max = Math.max(4, Math.ceil(Math.max(paid, unpaid, 1) / 4) * 4);
  const bars = [
    { label: 'Paid', count: paid, color: '#159e7c' },
    { label: 'Unpaid', count: unpaid, color: '#df9941' },
  ];
  return (
    <figure className="mt-5 text-sm" aria-label={`Payment status: ${paid} paid, ${unpaid} unpaid`}>
      <div className="relative mx-1 mt-7 h-[152px] pl-7">
        <div className="absolute inset-0 flex flex-col justify-between" aria-hidden="true">
          {[1, 0.75, 0.5, 0.25, 0].map((step) => (
            <div key={step} className="flex items-center gap-2">
              <span className="w-5 shrink-0 text-right text-xs text-muted">
                {Math.round(max * step)}
              </span>
              <span className="grow border-t border-line" />
            </div>
          ))}
        </div>
        <div className="absolute inset-y-2 right-0 left-7 flex items-end justify-around">
          {bars.map((bar) => (
            <div
              key={bar.label}
              className="relative w-[26%] max-w-26 rounded-t-md transition-all"
              style={{
                height: `${bar.count > 0 ? Math.max(4, (bar.count / max) * 100) : 0}%`,
                backgroundColor: bar.color,
              }}
            >
              <strong className="absolute -top-5 w-full text-center text-xs text-ink tabular-nums">
                {bar.count}
              </strong>
            </div>
          ))}
        </div>
      </div>
      <div className="ml-7 flex justify-around pt-2 font-medium text-muted">
        <span>Paid</span>
        <span>Unpaid</span>
      </div>
    </figure>
  );
}

export type WsField = {
  key: string;
  label: string;
  value?: string;
  type?: string;
  options?: { label: string; value: string }[] | string[];
  optional?: boolean;
  placeholder?: string;
};

export type WsModal = {
  title: string;
  description?: string;
  fields?: WsField[];
  details?: [string, string][];
  action?: string;
  danger?: boolean;
  save?: (data: FormData) => Promise<string | void> | string | void;
};

export function WsModalForm({ modal, close }: { modal: WsModal; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!modal.save) {
      close();
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const validation = await modal.save(new FormData(e.currentTarget));
      if (validation) {
        setError(validation);
      } else {
        close();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Operation failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="ws-dialog-title"
      className={`${wsPanel} m-auto max-h-[90vh] w-[min(92vw,520px)] overflow-auto p-6 text-ink shadow-2xl backdrop:bg-[#10272b]/55`}
      onClose={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="ws-dialog-title" className="font-heading text-xl font-extrabold text-ink">
            {modal.title}
          </h2>
          {modal.description && <p className="mt-1 text-sm text-muted">{modal.description}</p>}
        </div>
        <WsAction icon="close" label="Close dialog" onClick={close} />
      </div>
      <form onSubmit={submit} className="mt-4 space-y-4">
        {modal.details && (
          <dl className="space-y-2.5 rounded-lg border border-line bg-canvas p-3.5 text-sm">
            {modal.details.map(([label, value]) => (
              <div key={label} className="grid grid-cols-2 gap-3">
                <dt className="text-muted">{label}</dt>
                <dd className="font-bold break-words text-ink">{value || '—'}</dd>
              </div>
            ))}
          </dl>
        )}
        {modal.fields?.map((field) => (
          <label key={field.key} className="block text-sm font-bold text-ink">
            {field.label}
            {field.options ? (
              <select
                name={field.key}
                className={`${wsInput} mt-1.5 font-normal`}
                defaultValue={field.value}
              >
                {field.options.map((opt) => {
                  const val = typeof opt === 'string' ? opt : opt.value;
                  const lbl = typeof opt === 'string' ? opt : opt.label;
                  return (
                    <option key={val} value={val}>
                      {lbl}
                    </option>
                  );
                })}
              </select>
            ) : field.type === 'textarea' ? (
              <textarea
                name={field.key}
                className={`${wsInput} mt-1.5 py-2 font-normal`}
                rows={3}
                defaultValue={field.value}
                placeholder={field.placeholder}
                required={!field.optional}
              />
            ) : (
              <input
                name={field.key}
                className={`${wsInput} mt-1.5 font-normal`}
                type={field.type ?? 'text'}
                min={field.type === 'number' ? '0' : undefined}
                defaultValue={field.value}
                placeholder={field.placeholder}
                required={!field.optional}
              />
            )}
          </label>
        ))}
        {error && (
          <p role="alert" className="rounded-lg bg-[#fbe7e8] px-3 py-2 text-sm font-bold text-[#9c3543]">
            {error}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <button type="button" onClick={close} className={wsButton}>
            {modal.save ? 'Cancel' : 'Close'}
          </button>
          {modal.save && (
            <button
              type="submit"
              disabled={submitting}
              className={modal.danger ? wsDanger : wsPrimary}
            >
              {submitting ? 'Saving...' : modal.action ?? 'Save changes'}
            </button>
          )}
        </div>
      </form>
    </dialog>
  );
}

export type NavEntry = [group: string, label: string, icon: string, badgeCount?: number];

export function WorkspaceShell({
  roleLabel,
  navItems,
  activeView,
  onSelectView,
  profileName,
  profileDetail,
  onGoHome,
  onSignOut,
  children,
}: {
  roleLabel: 'Admin' | 'Doctor';
  navItems: NavEntry[];
  activeView: string;
  onSelectView: (next: string) => void;
  profileName: string;
  profileDetail: string;
  onGoHome: () => void;
  onSignOut: () => void;
  children: ReactNode;
}) {
  const [mobile, setMobile] = useState(false);
  const groups = Array.from(new Set(navItems.map(([group]) => group)));

  function pick(label: string) {
    onSelectView(label);
    setMobile(false);
  }

  return (
    <div className="min-h-screen bg-canvas font-sans text-ink md:grid md:grid-cols-[244px_minmax(0,1fr)]">
      <aside
        id="workspace-sidebar"
        className={`${
          mobile ? 'flex' : 'hidden'
        } flex-col border-r border-line bg-white max-md:border-b md:sticky md:top-0 md:flex md:h-screen md:overflow-y-auto`}
      >
        <div className="flex h-[72px] shrink-0 items-center gap-3 px-5">
          <button
            type="button"
            onClick={onGoHome}
            className="flex cursor-pointer items-center gap-3 text-left"
          >
            <span className="grid size-10 place-items-center rounded-xl bg-brand text-white">
              <WsIcon name="pulse" size={24} />
            </span>
            <div>
              <div className="font-heading text-[21px] leading-tight font-extrabold tracking-tight text-ink">
                Medi<span className="text-brand">Nova</span>
              </div>
              <div className="text-[11px] font-bold tracking-[.13em] text-muted uppercase">
                Healthcare
              </div>
            </div>
          </button>
          <div className="ml-auto md:hidden">
            <WsAction icon="close" label="Close navigation" onClick={() => setMobile(false)} />
          </div>
        </div>

        <div className="border-y border-line px-4 py-3">
          <div className="flex min-h-10 items-center gap-2.5 rounded-lg border border-line bg-canvas px-3 text-sm font-bold text-ink">
            <span className="text-brand">
              <WsIcon name="shield" size={17} />
            </span>
            <span>{roleLabel} Workspace</span>
          </div>
        </div>

        <nav aria-label={`${roleLabel} navigation`} className="flex-1 px-3 py-1">
          {groups.map((group) => (
            <div key={group} className="mt-5">
              <p className="mb-1.5 px-3 text-xs font-bold tracking-wide text-muted">{group}</p>
              {navItems
                .filter(([g]) => g === group)
                .map(([, label, icon, badgeCount]) => {
                  const active = activeView === label;
                  return (
                    <button
                      key={label}
                      type="button"
                      aria-current={active ? 'page' : undefined}
                      onClick={() => pick(label)}
                      className={`mb-1 flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-left text-sm font-bold transition-colors ${wsFocus} ${
                        active
                          ? 'bg-brand text-white'
                          : 'text-muted hover:bg-canvas hover:text-ink'
                      }`}
                    >
                      <WsIcon name={icon} size={18} />
                      <span className="flex-1 truncate">{label}</span>
                      {badgeCount !== undefined && badgeCount > 0 && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            active ? 'bg-white/20 text-white' : 'bg-[#fff1d8] text-[#835116]'
                          }`}
                        >
                          {badgeCount}
                        </span>
                      )}
                    </button>
                  );
                })}
            </div>
          ))}
        </nav>

        <div className="mt-5 border-t border-line px-4 py-3">
          <div className="flex items-center gap-3">
            <WsAvatar name={profileName} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-bold text-ink">{profileName}</div>
              <div className="truncate text-xs text-muted">{profileDetail}</div>
            </div>
            <WsAction icon="logout" label="Sign out" onClick={onSignOut} danger />
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="flex min-h-[72px] flex-wrap items-center justify-between gap-2 border-b border-line bg-white px-4 sm:px-7 lg:px-8">
          <div className="flex items-center gap-2 text-sm text-muted">
            <div className="md:hidden">
              <button
                type="button"
                aria-label="Toggle navigation"
                aria-expanded={mobile}
                aria-controls="workspace-sidebar"
                className="grid size-10 cursor-pointer place-items-center rounded-lg hover:bg-canvas"
                onClick={() => setMobile(!mobile)}
              >
                <WsIcon name="menu" />
              </button>
            </div>
            <span className="hidden sm:inline">{roleLabel} Workspace</span>
            <span className="hidden sm:inline">
              <WsIcon name="right" size={14} />
            </span>
            <span className="font-bold text-ink">{activeView}</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-2 text-sm font-medium text-muted sm:inline-flex">
              <WsIcon name="calendar" size={16} />
              <span>{safeDateLabel(localDate())}</span>
            </span>
            <button type="button" onClick={onGoHome} className={wsButton}>
              <WsIcon name="home" size={16} />
              <span className="hidden sm:inline">Back to site</span>
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-[1650px] px-4 pt-7 pb-10 sm:px-7 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
