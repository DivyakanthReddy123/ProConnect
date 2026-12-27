const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export type When = Date | string | number;

const some = (amount: number, unit: string): string => `${amount} ${unit}${amount === 1 ? '' : 's'} ago`;

/** "2h" for lists, or "2 days ago" inside a sentence. Empty when the date is missing. */
export function ago(value: When, long = false): string {
  const date = new Date(value);
  if (!value || isNaN(date.getTime())) {
    return '';
  }
  const past = Math.max(0, Date.now() - date.getTime());
  if (past < MINUTE) {
    return long ? 'just now' : 'now';
  }
  if (past < HOUR) {
    const minutes = Math.floor(past / MINUTE);
    return long ? some(minutes, 'minute') : `${minutes}m`;
  }
  if (past < DAY) {
    const hours = Math.floor(past / HOUR);
    return long ? some(hours, 'hour') : `${hours}h`;
  }
  const days = Math.floor(past / DAY);
  if (days < 7) {
    return long ? some(days, 'day') : `${days}d`;
  }
  if (!long) {
    const year = date.getFullYear() === new Date().getFullYear() ? '' : `, ${date.getFullYear()}`;
    return `${MONTHS[date.getMonth()]} ${date.getDate()}${year}`;
  }
  if (days < 31) {
    return some(Math.floor(days / 7), 'week');
  }
  return days < 365 ? some(Math.floor(days / 30.4), 'month') : some(Math.floor(days / 365), 'year');
}

/** "Jan 29, 2027" from the yyyy-mm-dd text of a date field; anything else is shown as it was written. */
export function day(value: string): string {
  const parts = /^(\d{4})-(\d{2})-(\d{2})/.exec(value || '');
  return parts ? `${MONTHS[Number(parts[2]) - 1]} ${Number(parts[3])}, ${parts[1]}` : (value || '');
}

/** "Today", "Yesterday", a weekday or the date, for the headings between messages. */
export function dayName(value: When): string {
  const date = new Date(value);
  const midnight = (time: Date): number => new Date(time.getFullYear(), time.getMonth(), time.getDate()).getTime();
  const days = Math.round((midnight(new Date()) - midnight(date)) / DAY);
  if (days <= 0) {
    return 'Today';
  }
  return days === 1 ? 'Yesterday' : days < 7 ? date.toLocaleDateString('en-US', { weekday: 'long' }) : ago(value);
}

export const newestFirst = (a: { timestamp: Date }, b: { timestamp: Date }): number =>
  new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime();

export const oldestFirst = (a: { timestamp: Date }, b: { timestamp: Date }): number => newestFirst(b, a);
