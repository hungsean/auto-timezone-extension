import type { DetectionResult } from '../types';

// Maps timezone abbreviations to IANA timezones
const TZ_ABBREVIATIONS: Record<string, string> = {
  // UTC/GMT
  UTC: 'UTC',
  GMT: 'UTC',
  Z: 'UTC',
  // East Asia
  JST: 'Asia/Tokyo',
  KST: 'Asia/Seoul',
  HKT: 'Asia/Hong_Kong',
  SGT: 'Asia/Singapore',
  PHT: 'Asia/Manila',
  ICT: 'Asia/Bangkok',
  WIB: 'Asia/Jakarta',
  // South Asia
  IST: 'Asia/Kolkata',
  // Europe
  BST: 'Europe/London',
  CET: 'Europe/Paris',
  CEST: 'Europe/Paris',
  EET: 'Europe/Helsinki',
  EEST: 'Europe/Helsinki',
  MSK: 'Europe/Moscow',
  // Americas
  EST: 'America/New_York',
  EDT: 'America/New_York',
  CST: 'America/Chicago',
  CDT: 'America/Chicago',
  MST: 'America/Denver',
  MDT: 'America/Denver',
  PST: 'America/Los_Angeles',
  PDT: 'America/Los_Angeles',
  AKST: 'America/Anchorage',
  AKDT: 'America/Anchorage',
  HST: 'Pacific/Honolulu',
  // Australia/Pacific
  AEST: 'Australia/Sydney',
  AEDT: 'Australia/Sydney',
  ACST: 'Australia/Darwin',
  ACDT: 'Australia/Adelaide',
  AWST: 'Australia/Perth',
  NZST: 'Pacific/Auckland',
  NZDT: 'Pacific/Auckland',
};

// Maps Chinese timezone names to IANA timezones
const NAMED_TZ_ZH: Record<string, string> = {
  台北時間: 'Asia/Taipei',
  台灣時間: 'Asia/Taipei',
  東京時間: 'Asia/Tokyo',
  日本時間: 'Asia/Tokyo',
  北京時間: 'Asia/Shanghai',
  上海時間: 'Asia/Shanghai',
  中國時間: 'Asia/Shanghai',
  首爾時間: 'Asia/Seoul',
  韓國時間: 'Asia/Seoul',
  香港時間: 'Asia/Hong_Kong',
  新加坡時間: 'Asia/Singapore',
  紐約時間: 'America/New_York',
  洛杉磯時間: 'America/Los_Angeles',
  倫敦時間: 'Europe/London',
};

// ISO 8601 pattern: 2024-01-15T10:30:00+09:00 or ...Z
const ISO_PATTERN = /\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2})?(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})/;

// UTC/GMT offset pattern: UTC+9, GMT-5, UTC+09:00
const UTC_OFFSET_PATTERN = /(?:UTC|GMT)\s*([+-]?\d{1,2}(?::\d{2})?)/i;

// Bare offset pattern: +09:00, -05:00
const BARE_OFFSET_PATTERN = /([+-]\d{2}):?(\d{2})$/;

// TZ abbreviation pattern at end of time string
const TZ_ABBR_PATTERN = new RegExp(
  `\\b(${Object.keys(TZ_ABBREVIATIONS).join('|')})\\b`
);

// Chinese timezone name pattern
const NAMED_ZH_PATTERN = new RegExp(
  `(${Object.keys(NAMED_TZ_ZH).join('|')})`
);

function offsetToTimezone(offsetMinutes: number): string {
  // Etc/GMT uses inverted sign convention
  const hours = -Math.floor(offsetMinutes / 60);
  if (hours === 0) return 'UTC';
  return `Etc/GMT${hours > 0 ? '+' : ''}${hours}`;
}

function parseOffsetMinutes(offsetStr: string): number {
  const sign = offsetStr.startsWith('-') ? -1 : 1;
  const clean = offsetStr.replace(/[+-]/, '');
  const [h, m = '0'] = clean.split(':');
  return sign * (parseInt(h) * 60 + parseInt(m));
}

export function detectLevel1(raw: string): DetectionResult | null {
  // ISO 8601 with embedded timezone
  if (ISO_PATTERN.test(raw)) {
    const m = raw.match(/([+-]\d{2}:?\d{2}|Z)$/);
    if (m) {
      if (m[1] === 'Z') {
        return { timezone: 'UTC', confidence: 1, reason: '', level: 1 };
      }
      const offsetMin = parseOffsetMinutes(m[1]);
      return { timezone: offsetToTimezone(offsetMin), confidence: 1, reason: '', level: 1 };
    }
  }

  // Chinese named timezone
  const zhMatch = raw.match(NAMED_ZH_PATTERN);
  if (zhMatch) {
    const tz = NAMED_TZ_ZH[zhMatch[1]];
    if (tz) return { timezone: tz, confidence: 1, reason: '', level: 1 };
  }

  // UTC/GMT explicit offset
  const utcMatch = raw.match(UTC_OFFSET_PATTERN);
  if (utcMatch) {
    const offsetMin = parseOffsetMinutes(utcMatch[1] || '0');
    return { timezone: offsetToTimezone(offsetMin), confidence: 1, reason: '', level: 1 };
  }

  // Bare offset like +09:00
  const bareMatch = raw.match(BARE_OFFSET_PATTERN);
  if (bareMatch) {
    const sign = raw.includes('+') ? 1 : -1;
    const h = parseInt(bareMatch[1].replace(/[+-]/, ''));
    const m2 = parseInt(bareMatch[2]);
    return { timezone: offsetToTimezone(sign * (h * 60 + m2)), confidence: 1, reason: '', level: 1 };
  }

  // Timezone abbreviation
  const abbrMatch = raw.match(TZ_ABBR_PATTERN);
  if (abbrMatch) {
    const tz = TZ_ABBREVIATIONS[abbrMatch[1]];
    if (tz) return { timezone: tz, confidence: 1, reason: '', level: 1 };
  }

  return null;
}
