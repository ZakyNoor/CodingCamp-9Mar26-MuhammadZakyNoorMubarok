import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { formatTime, getGreeting, formatDate } from '../js/utils.js';

/* ----------------------------------------------------------
   Unit tests — formatTime
   ---------------------------------------------------------- */
describe('formatTime', () => {
  it('formats 0 seconds as "00:00"', () => {
    expect(formatTime(0)).toBe('00:00');
  });

  it('formats 90 seconds as "01:30"', () => {
    expect(formatTime(90)).toBe('01:30');
  });

  it('formats 3661 seconds as "61:01"', () => {
    expect(formatTime(3661)).toBe('61:01');
  });

  it('formats 59 seconds as "00:59"', () => {
    expect(formatTime(59)).toBe('00:59');
  });

  it('formats 3600 seconds as "60:00"', () => {
    expect(formatTime(3600)).toBe('60:00');
  });
});

/* ----------------------------------------------------------
   Unit tests — getGreeting
   ---------------------------------------------------------- */
describe('getGreeting', () => {
  it('hour 5 → "Good morning" (lower boundary)', () => {
    expect(getGreeting(5)).toBe('Good morning');
  });

  it('hour 4 → "Good night" (just before morning)', () => {
    expect(getGreeting(4)).toBe('Good night');
  });

  it('hour 11 → "Good morning" (upper boundary)', () => {
    expect(getGreeting(11)).toBe('Good morning');
  });

  it('hour 12 → "Good afternoon" (lower boundary)', () => {
    expect(getGreeting(12)).toBe('Good afternoon');
  });

  it('hour 17 → "Good afternoon" (upper boundary)', () => {
    expect(getGreeting(17)).toBe('Good afternoon');
  });

  it('hour 18 → "Good evening" (lower boundary)', () => {
    expect(getGreeting(18)).toBe('Good evening');
  });

  it('hour 21 → "Good evening" (upper boundary)', () => {
    expect(getGreeting(21)).toBe('Good evening');
  });

  it('hour 22 → "Good night" (lower boundary)', () => {
    expect(getGreeting(22)).toBe('Good night');
  });

  it('hour 0 → "Good night"', () => {
    expect(getGreeting(0)).toBe('Good night');
  });

  it('hour 23 → "Good night"', () => {
    expect(getGreeting(23)).toBe('Good night');
  });
});

/* ----------------------------------------------------------
   Unit tests — formatDate
   ---------------------------------------------------------- */
describe('formatDate', () => {
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
                  'July', 'August', 'September', 'October', 'November', 'December'];

  it('contains a day-of-week name', () => {
    const result = formatDate(new Date(2025, 6, 14)); // Monday
    expect(DAYS.some(d => result.includes(d))).toBe(true);
  });

  it('contains a month name', () => {
    const result = formatDate(new Date(2025, 6, 14)); // July
    expect(MONTHS.some(m => result.includes(m))).toBe(true);
  });

  it('contains the day number', () => {
    const result = formatDate(new Date(2025, 6, 14));
    expect(result).toContain('14');
  });

  it('contains a 4-digit year', () => {
    const result = formatDate(new Date(2025, 6, 14));
    expect(result).toMatch(/\d{4}/);
  });

  it('formats 2025-07-14 as "Monday, July 14 2025"', () => {
    expect(formatDate(new Date(2025, 6, 14))).toBe('Monday, July 14 2025');
  });
});

/* ----------------------------------------------------------
   Property 1: Time formatting produces valid MM:SS strings
   Validates: Requirements 2.1
   ---------------------------------------------------------- */
describe('Property 1: formatTime produces valid MM:SS strings', () => {
  it('matches /^\\d{2,}:\\d{2}$/ for any seconds in [0, 7200]', () => {
    // Feature: browser-startpage, Property 1: Time formatting produces valid MM:SS strings
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 7200 }), (seconds) => {
        const result = formatTime(seconds);
        expect(result).toMatch(/^\d{2,}:\d{2}$/);
        // Verify round-trip: parse back and confirm value
        const [minsStr, secsStr] = result.split(':');
        const totalBack = parseInt(minsStr, 10) * 60 + parseInt(secsStr, 10);
        expect(totalBack).toBe(seconds);
      }),
      { numRuns: 100 }
    );
  });
});

/* ----------------------------------------------------------
   Property 2: Greeting is correct for any hour of day
   Validates: Requirements 1.3, 1.4, 1.5, 1.6
   ---------------------------------------------------------- */
describe('Property 2: getGreeting returns correct greeting for any hour', () => {
  it('maps each hour [0–23] to the correct greeting range', () => {
    // Feature: browser-startpage, Property 2: Greeting is correct for any hour of day
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 23 }), (hour) => {
        const result = getGreeting(hour);
        if (hour >= 5 && hour <= 11) {
          expect(result).toBe('Good morning');
        } else if (hour >= 12 && hour <= 17) {
          expect(result).toBe('Good afternoon');
        } else if (hour >= 18 && hour <= 21) {
          expect(result).toBe('Good evening');
        } else {
          expect(result).toBe('Good night');
        }
      }),
      { numRuns: 100 }
    );
  });
});

/* ----------------------------------------------------------
   Property 3: Date formatting contains required components
   Validates: Requirements 1.2
   ---------------------------------------------------------- */
describe('Property 3: formatDate contains required date components', () => {
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
                  'July', 'August', 'September', 'October', 'November', 'December'];

  it('always contains day-of-week, month name, day number, and 4-digit year', () => {
    // Feature: browser-startpage, Property 3: Date formatting contains required components
    fc.assert(
      fc.property(
        fc.date({ min: new Date(2000, 0, 1), max: new Date(2099, 11, 31) }),
        (date) => {
          const result = formatDate(date);
          expect(DAYS.some(d => result.includes(d))).toBe(true);
          expect(MONTHS.some(m => result.includes(m))).toBe(true);
          expect(result).toContain(String(date.getDate()));
          expect(result).toMatch(/\d{4}/);
        }
      ),
      { numRuns: 100 }
    );
  });
});
