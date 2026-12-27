import { ago, day, dayName, newestFirst, oldestFirst } from './dates';

describe('dates', () => {
  const now = new Date(2026, 5, 17, 15, 0);

  beforeEach(() => jasmine.clock().install().mockDate(now));
  afterEach(() => jasmine.clock().uninstall());

  it('says how long ago something was, short or in a sentence', () => {
    const said = (date: Date) => [ago(date), ago(date, true)];
    expect(said(new Date(2026, 5, 17, 14, 59, 30))).toEqual(['now', 'just now']);
    expect(said(new Date(2026, 5, 17, 14, 15))).toEqual(['45m', '45 minutes ago']);
    expect(said(new Date(2026, 5, 17, 14, 0))).toEqual(['1h', '1 hour ago']);
    expect(said(new Date(2026, 5, 15, 9, 0))).toEqual(['2d', '2 days ago']);
    expect(said(new Date(2026, 5, 2))).toEqual(['Jun 2', '2 weeks ago']);
    expect(said(new Date(2025, 2, 4))).toEqual(['Mar 4, 2025', '1 year ago']);
  });

  it('says nothing about a missing date and never looks ahead', () => {
    expect(ago(null)).toBe('');
    expect(ago('soon')).toBe('');
    expect(ago(new Date(2026, 5, 17, 16, 0))).toBe('now');
  });

  it('writes the day of a date field, and leaves other text alone', () => {
    expect(day('2027-01-29')).toBe('Jan 29, 2027');
    expect(day('End of spring')).toBe('End of spring');
    expect(day(null)).toBe('');
  });

  it('names the days between messages', () => {
    expect(dayName(new Date(2026, 5, 17, 0, 5))).toBe('Today');
    expect(dayName(new Date(2026, 5, 16, 23, 55))).toBe('Yesterday');
    expect(dayName(new Date(2026, 5, 14))).toBe('Sunday');
    expect(dayName(new Date(2026, 5, 2))).toBe('Jun 2');
  });

  it('sorts by time, with missing dates as the oldest', () => {
    const [first, second, unknown] = [{ timestamp: new Date(1) }, { timestamp: new Date(2) }, { timestamp: null }];
    expect([first, unknown, second].sort(newestFirst)).toEqual([second, first, unknown]);
    expect([second, first, unknown].sort(oldestFirst)).toEqual([unknown, first, second]);
  });
});
