const WEEKDAYS_LONG = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/**
 * Parse a YYYY-MM-DD string into numeric parts without timezone conversion.
 */
function parseDateString(dateStr: string): { year: number; month: number; day: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr);
  if (!match) {
    throw new Error(`Invalid date string: ${dateStr}`);
  }
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
}

/**
 * Convert YYYY-MM-DD parts to a UTC midnight Date strictly for calendar arithmetic.
 * Always read back with getUTC* methods so local timezone offsets never shift the day.
 */
function toCalendarDate(dateStr: string): Date {
  const { year, month, day } = parseDateString(dateStr);
  return new Date(Date.UTC(year, month - 1, day));
}

function fromCalendarDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isValidDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsed = parseDateString(value);
  const d = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day));
  return (
    d.getUTCFullYear() === parsed.year &&
    d.getUTCMonth() === parsed.month - 1 &&
    d.getUTCDate() === parsed.day
  );
}

/**
 * Add (or subtract) whole calendar days from a YYYY-MM-DD string safely.
 */
export function addDays(dateStr: string, days: number): string {
  const d = toCalendarDate(dateStr);
  d.setUTCDate(d.getUTCDate() + days);
  return fromCalendarDate(d);
}

/**
 * e.g. "Monday"
 */
export function getWeekdayLong(dateStr: string): string {
  return WEEKDAYS_LONG[toCalendarDate(dateStr).getUTCDay()];
}

/**
 * e.g. "Mon"
 */
export function getWeekdayShort(dateStr: string): string {
  return WEEKDAYS_SHORT[toCalendarDate(dateStr).getUTCDay()];
}

/**
 * e.g. "28 Dec"
 */
export function formatShortDate(dateStr: string): string {
  const d = toCalendarDate(dateStr);
  return `${d.getUTCDate()} ${MONTHS_SHORT[d.getUTCMonth()]}`;
}

/**
 * e.g. "Mon, 28 Dec"
 */
export function formatWeekdayShortDate(dateStr: string): string {
  return `${getWeekdayShort(dateStr)}, ${formatShortDate(dateStr)}`;
}

/**
 * e.g. "Locks Mon 7:00 AM"
 * Every meal date locks at 7:00 AM IST on that same calendar day.
 */
export function formatLockLabel(dateStr: string): string {
  return `Locks ${getWeekdayShort(dateStr)} 7:00 AM IST`;
}

/**
 * Returns a list of YYYY-MM-DD strings counting backwards from startDate (inclusive).
 */
export function getRecentDates(startDate: string, count: number): string[] {
  const result: string[] = [];
  for (let i = 0; i < count; i += 1) {
    result.push(addDays(startDate, -i));
  }
  return result;
}

/**
 * Format current instant as YYYY-MM-DD in Asia/Kolkata using Intl.
 * Used ONLY for display labels (e.g. "Today" / "Final") — NEVER for deciding editable booking dates.
 */
export function getDeviceKolkataDateString(): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;
  return `${year}-${month}-${day}`;
}

/**
 * Format an ISO timestamp as a concise IST time/date string for "Saved" feedback.
 */
export function formatSavedTime(isoString?: string): string {
  if (!isoString) return 'Saved';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Saved';
  const time = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date);
  return `Saved at ${time}`;
}

/**
 * Optional friendly relative tag alongside the real date.
 */
export function getRelativeDayTag(dateStr: string): string | null {
  const todayIST = getDeviceKolkataDateString();
  if (dateStr === todayIST) return 'Today';
  if (dateStr === addDays(todayIST, 1)) return 'Tomorrow';
  return null;
}

/**
 * Given the server's open_dates() result, return today's date string if it is past 07:00 IST
 * (meaning the server's first open date is tomorrow, so yesterday relative to openDates[0] is today).
 */
export function getFinalTodayFromOpenDates(openDates: string[]): string | null {
  if (openDates.length === 0) return null;
  const sorted = [...openDates].sort();
  const firstOpen = sorted[0];
  const candidateToday = addDays(firstOpen, -1);
  const deviceTodayIST = getDeviceKolkataDateString();
  // When it is 07:00 IST or later, open_dates() starts at tomorrow,
  // so addDays(firstOpen, -1) matches today's IST date.
  if (candidateToday === deviceTodayIST) {
    return candidateToday;
  }
  return null;
}
