import type { TimezoneRule, RuleContext, DetectionResult } from '../types';

const RULES: TimezoneRule[] = [
  // Domain rules (highest priority in Level 2)
  {
    id: 'domain-jp',
    priority: 10,
    scope: 'domain',
    match: (ctx) => /(?:\.co\.jp|\.jp)$/.test(ctx.domain),
    timezone: 'Asia/Tokyo',
    confidence: 0.95,
  },
  {
    id: 'domain-kr',
    priority: 10,
    scope: 'domain',
    match: (ctx) => /(?:\.co\.kr|\.kr)$/.test(ctx.domain),
    timezone: 'Asia/Seoul',
    confidence: 0.95,
  },
  {
    id: 'domain-cn',
    priority: 10,
    scope: 'domain',
    match: (ctx) => /(?:\.cn|\.com\.cn)$/.test(ctx.domain),
    timezone: 'Asia/Shanghai',
    confidence: 0.9,
  },
  {
    id: 'domain-tw',
    priority: 10,
    scope: 'domain',
    match: (ctx) => /(?:\.com\.tw|\.tw)$/.test(ctx.domain),
    timezone: 'Asia/Taipei',
    confidence: 0.9,
  },
  // Language detection
  {
    id: 'lang-ja',
    priority: 20,
    scope: 'page',
    match: (ctx) => ctx.lang?.startsWith('ja') ?? false,
    timezone: 'Asia/Tokyo',
    confidence: 0.9,
  },
  {
    id: 'lang-ko',
    priority: 20,
    scope: 'page',
    match: (ctx) => ctx.lang?.startsWith('ko') ?? false,
    timezone: 'Asia/Seoul',
    confidence: 0.9,
  },
  {
    id: 'lang-zh-tw',
    priority: 20,
    scope: 'page',
    match: (ctx) =>
      ctx.lang === 'zh-TW' || ctx.lang === 'zh-Hant' || ctx.lang === 'zh-HK',
    timezone: 'Asia/Taipei',
    confidence: 0.85,
  },
  {
    id: 'lang-zh-cn',
    priority: 20,
    scope: 'page',
    match: (ctx) => ctx.lang === 'zh-CN' || ctx.lang === 'zh-Hans',
    timezone: 'Asia/Shanghai',
    confidence: 0.85,
  },
  // Place name keywords — Japan
  {
    id: 'place-tokyo',
    priority: 30,
    scope: 'paragraph',
    match: /\b(?:東京|Tokyo|Shinjuku|新宿|Shibuya|渋谷|Osaka|大阪|Kyoto|京都|Akihabara|秋葉原)\b/i,
    timezone: 'Asia/Tokyo',
    confidence: 0.88,
  },
  // Place name keywords — Korea
  {
    id: 'place-seoul',
    priority: 30,
    scope: 'paragraph',
    match: /\b(?:Seoul|서울|Busan|부산|Korea|한국|Gangnam|강남)\b/i,
    timezone: 'Asia/Seoul',
    confidence: 0.88,
  },
  // Place name keywords — New York
  {
    id: 'place-nyc',
    priority: 30,
    scope: 'paragraph',
    match: /\b(?:New York|NYC|Manhattan|Brooklyn|Wall Street|Nasdaq|NYSE)\b/i,
    timezone: 'America/New_York',
    confidence: 0.88,
  },
  // Place name keywords — Los Angeles
  {
    id: 'place-la',
    priority: 30,
    scope: 'paragraph',
    match: /\b(?:San Francisco|Los Angeles|Seattle|Cupertino|Silicon Valley|Bay Area|Portland|San Jose)\b/i,
    timezone: 'America/Los_Angeles',
    confidence: 0.88,
  },
  // Institution — NYSE/NASDAQ/Wall Street (already covered by place-nyc but higher confidence here)
  {
    id: 'inst-nyse',
    priority: 25,
    scope: 'paragraph',
    match: /\b(?:NYSE|NASDAQ|Wall Street|S&P 500|Dow Jones)\b/i,
    timezone: 'America/New_York',
    confidence: 0.92,
  },
  // Institution — Apple/Google/SF tech events
  {
    id: 'inst-apple-event',
    priority: 25,
    scope: 'paragraph',
    match: /\b(?:Apple Event|WWDC|Google I\/O|Google IO|Apple Keynote|Mac Keynote)\b/i,
    timezone: 'America/Los_Angeles',
    confidence: 0.92,
  },
  // Institution — Anime/game conventions (Japan)
  {
    id: 'inst-comiket',
    priority: 25,
    scope: 'paragraph',
    match: /\b(?:コミケ|Comiket|TGS|Tokyo Game Show|C\d{2,3})\b/i,
    timezone: 'Asia/Tokyo',
    confidence: 0.92,
  },
  // Japanese text detection (content-level fallback)
  {
    id: 'text-ja',
    priority: 40,
    scope: 'paragraph',
    match: /[぀-ゟ゠-ヿ]{3,}/,
    timezone: 'Asia/Tokyo',
    confidence: 0.8,
  },
  // Korean text detection
  {
    id: 'text-ko',
    priority: 40,
    scope: 'paragraph',
    match: /[가-힯]{3,}/,
    timezone: 'Asia/Seoul',
    confidence: 0.8,
  },
];

export function detectLevel2(ctx: RuleContext): DetectionResult | null {
  let best: { rule: TimezoneRule; match: boolean } | null = null;

  for (const rule of RULES) {
    let matched = false;

    if (rule.match instanceof RegExp) {
      matched = rule.match.test(ctx.text);
    } else {
      matched = rule.match(ctx);
    }

    if (matched) {
      if (!best || rule.priority < best.rule.priority || rule.confidence > best.rule.confidence) {
        best = { rule, match: true };
      }
    }
  }

  if (best) {
    return {
      timezone: best.rule.timezone,
      confidence: best.rule.confidence,
      reason: '',
      level: 2,
    };
  }

  return null;
}
