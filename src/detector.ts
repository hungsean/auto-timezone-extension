import type { TimeMatch } from './types';

// TZ abbreviations list (for pattern building)
const TZ_ABBRS =
  'JST|KST|HKT|SGT|PHT|ICT|WIB|IST|BST|CET|CEST|EET|EEST|MSK|EST|EDT|CST|CDT|MST|MDT|PST|PDT|AKST|AKDT|HST|AEST|AEDT|ACST|ACDT|AWST|NZST|NZDT|UTC|GMT';

const CHINESE_TZ =
  '台北時間|台灣時間|東京時間|日本時間|北京時間|上海時間|中國時間|首爾時間|韓國時間|香港時間|新加坡時間|紐約時間|洛杉磯時間|倫敦時間';

// Pattern for a time value (HH:MM or H:MM, optional seconds, optional AM/PM)
const TIME_CORE = `\\d{1,2}:\\d{2}(?::\\d{2})?\\s*(?:[AaPp][Mm])?`;

// Combined detection patterns (ordered by specificity)
const PATTERNS: RegExp[] = [
  // ISO 8601 with timezone
  /\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2})?(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})/,
  // Chinese named timezone before or after time
  new RegExp(`(?:${CHINESE_TZ})\\s*\\d{1,2}:\\d{2}(?::\\d{2})?`),
  new RegExp(`${TIME_CORE}\\s*(?:[（(])?(?:${CHINESE_TZ})(?:[）)])?`),
  // UTC/GMT explicit offset
  new RegExp(`${TIME_CORE}\\s*(?:UTC|GMT)\\s*[+-]?\\d{1,2}(?::\\d{2})?`, 'i'),
  // Bare numeric offset
  new RegExp(`${TIME_CORE}\\s*[+-]\\d{2}:?\\d{2}`),
  // TZ abbreviation after time
  new RegExp(`${TIME_CORE}\\s*\\b(${TZ_ABBRS})\\b`),
  // Simple time with AM/PM (needs context for tz)
  /\b\d{1,2}:\d{2}(?::\d{2})?\s*[AaPp][Mm]\b/,
  // 12-hour without colon: 3pm, 10am
  /\b\d{1,2}\s*[aApP][mM]\b/,
  // 24-hour time (be conservative: require leading zero or 1x/2x hour)
  /\b(?:[01]\d|2[0-3]):\d{2}(?::\d{2})?\b/,
];

const CONTEXT_CHARS = 200;

function getContext(node: Text, matchStart: number, matchLength: number): string {
  const text = node.textContent || '';
  const start = Math.max(0, matchStart - CONTEXT_CHARS);
  const end = Math.min(text.length, matchStart + matchLength + CONTEXT_CHARS);
  return text.slice(start, end);
}

interface RawMatch {
  raw: string;
  index: number;
}

function findAllTimeMatches(text: string): RawMatch[] {
  const results: RawMatch[] = [];
  const seen = new Set<number>();

  for (const pattern of PATTERNS) {
    const re = new RegExp(pattern.source, pattern.flags.includes('g') ? pattern.flags : pattern.flags + 'g');
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      if (!seen.has(m.index)) {
        seen.add(m.index);
        results.push({ raw: m[0], index: m.index });
      }
    }
  }

  return results;
}

export function findTimeAtPoint(x: number, y: number): TimeMatch | null {
  const caretRange = document.caretRangeFromPoint?.(x, y);
  if (!caretRange) return null;

  const node = caretRange.startContainer;
  if (node.nodeType !== Node.TEXT_NODE) return null;

  const textNode = node as Text;
  const text = textNode.textContent || '';
  const cursorOffset = caretRange.startOffset;

  const matches = findAllTimeMatches(text);

  for (const m of matches) {
    const end = m.index + m.raw.length;
    // Allow a small buffer so hovering near the time also works
    if (cursorOffset >= m.index - 1 && cursorOffset <= end + 1) {
      const matchRange = document.createRange();
      matchRange.setStart(textNode, m.index);
      matchRange.setEnd(textNode, Math.min(end, text.length));

      return {
        raw: m.raw.trim(),
        range: matchRange,
        context: getContext(textNode, m.index, m.raw.length),
        nodeText: text,
        nodeOffset: m.index,
      };
    }
  }

  return null;
}
