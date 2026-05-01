import type { ConvertedTime } from './types';

// Returns the UTC offset of a timezone in minutes (positive = east of UTC)
function getTimezoneOffsetMinutes(tz: string): number {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const get = (type: string) =>
    parseInt(parts.find((p) => p.type === type)?.value ?? '0');

  const tzDate = new Date(
    Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'))
  );
  return (tzDate.getTime() - now.getTime()) / 60000;
}

interface ParsedTime {
  year: number;
  month: number; // 1-based
  day: number;
  hours: number;
  minutes: number;
  seconds: number;
  hasDate: boolean;
  // Offset in minutes if explicit (e.g. +09:00), or null
  explicitOffsetMin: number | null;
}

function parseTimeString(raw: string): ParsedTime | null {
  const now = new Date();

  // ISO 8601: 2024-01-15T10:30:00+09:00 or ...Z
  const isoMatch = raw.match(
    /(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?(?:(Z)|([+-]\d{2}:?\d{2}))?/
  );
  if (isoMatch) {
    const [, y, mo, d, h, mi, s, z, off] = isoMatch;
    let offsetMin: number | null = null;
    if (z) offsetMin = 0;
    else if (off) {
      const sign = off.startsWith('-') ? -1 : 1;
      const clean = off.slice(1).replace(':', '');
      offsetMin = sign * (parseInt(clean.slice(0, 2)) * 60 + parseInt(clean.slice(2) || '0'));
    }
    return {
      year: parseInt(y),
      month: parseInt(mo),
      day: parseInt(d),
      hours: parseInt(h),
      minutes: parseInt(mi),
      seconds: parseInt(s || '0'),
      hasDate: true,
      explicitOffsetMin: offsetMin,
    };
  }

  // Try to extract H:MM or HH:MM (with optional AM/PM)
  const timeMatch = raw.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AaPp][Mm])?/);
  if (!timeMatch) {
    // 3pm / 10am style
    const shortMatch = raw.match(/(\d{1,2})\s*([AaPp][Mm])/);
    if (!shortMatch) return null;
    let h = parseInt(shortMatch[1]);
    const ampm = shortMatch[2].toLowerCase();
    if (ampm === 'pm' && h !== 12) h += 12;
    if (ampm === 'am' && h === 12) h = 0;
    return {
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      day: now.getDate(),
      hours: h,
      minutes: 0,
      seconds: 0,
      hasDate: false,
      explicitOffsetMin: null,
    };
  }

  let h = parseInt(timeMatch[1]);
  const mi = parseInt(timeMatch[2]);
  const s = parseInt(timeMatch[3] || '0');
  const ampm = timeMatch[4]?.toLowerCase();
  if (ampm === 'pm' && h !== 12) h += 12;
  if (ampm === 'am' && h === 12) h = 0;

  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
    hours: h,
    minutes: mi,
    seconds: s,
    hasDate: false,
    explicitOffsetMin: null,
  };
}

export function convertTime(
  raw: string,
  sourceTimezone: string,
  targetTimezone: string
): ConvertedTime | null {
  const parsed = parseTimeString(raw);
  if (!parsed) return null;

  let utcMs: number;

  if (parsed.explicitOffsetMin !== null) {
    // Explicit offset — compute UTC directly
    utcMs =
      Date.UTC(parsed.year, parsed.month - 1, parsed.day, parsed.hours, parsed.minutes, parsed.seconds) -
      parsed.explicitOffsetMin * 60000;
  } else {
    // Use source timezone offset at approx. the given local time
    const srcOffset = getTimezoneOffsetMinutes(sourceTimezone); // minutes east of UTC
    utcMs =
      Date.UTC(parsed.year, parsed.month - 1, parsed.day, parsed.hours, parsed.minutes, parsed.seconds) -
      srcOffset * 60000;
  }

  const date = new Date(utcMs);

  const formatted = new Intl.DateTimeFormat('zh-TW', {
    timeZone: targetTimezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);

  // Normalize to YYYY/MM/DD HH:mm
  const normalized = formatted.replace(/\//g, '/').replace(',', '');

  return { formatted: normalized, date, targetTimezone };
}
