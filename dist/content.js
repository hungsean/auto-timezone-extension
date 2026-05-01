"use strict";
(() => {
  // src/detector.ts
  var TZ_ABBRS = "JST|KST|HKT|SGT|PHT|ICT|WIB|IST|BST|CET|CEST|EET|EEST|MSK|EST|EDT|CST|CDT|MST|MDT|PST|PDT|AKST|AKDT|HST|AEST|AEDT|ACST|ACDT|AWST|NZST|NZDT|UTC|GMT";
  var CHINESE_TZ = "\u53F0\u5317\u6642\u9593|\u53F0\u7063\u6642\u9593|\u6771\u4EAC\u6642\u9593|\u65E5\u672C\u6642\u9593|\u5317\u4EAC\u6642\u9593|\u4E0A\u6D77\u6642\u9593|\u4E2D\u570B\u6642\u9593|\u9996\u723E\u6642\u9593|\u97D3\u570B\u6642\u9593|\u9999\u6E2F\u6642\u9593|\u65B0\u52A0\u5761\u6642\u9593|\u7D10\u7D04\u6642\u9593|\u6D1B\u6749\u78EF\u6642\u9593|\u502B\u6566\u6642\u9593";
  var TIME_CORE = `\\d{1,2}:\\d{2}(?::\\d{2})?\\s*(?:[AaPp][Mm])?`;
  var PATTERNS = [
    // ISO 8601 with timezone
    /\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2})?(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})/,
    // Chinese named timezone before or after time
    new RegExp(`(?:${CHINESE_TZ})\\s*\\d{1,2}:\\d{2}(?::\\d{2})?`),
    new RegExp(`${TIME_CORE}\\s*(?:[\uFF08(])?(?:${CHINESE_TZ})(?:[\uFF09)])?`),
    // UTC/GMT explicit offset
    new RegExp(`${TIME_CORE}\\s*(?:UTC|GMT)\\s*[+-]?\\d{1,2}(?::\\d{2})?`, "i"),
    // Bare numeric offset
    new RegExp(`${TIME_CORE}\\s*[+-]\\d{2}:?\\d{2}`),
    // TZ abbreviation after time
    new RegExp(`${TIME_CORE}\\s*\\b(${TZ_ABBRS})\\b`),
    // Simple time with AM/PM (needs context for tz)
    /\b\d{1,2}:\d{2}(?::\d{2})?\s*[AaPp][Mm]\b/,
    // 12-hour without colon: 3pm, 10am
    /\b\d{1,2}\s*[aApP][mM]\b/,
    // 24-hour time (be conservative: require leading zero or 1x/2x hour)
    /\b(?:[01]\d|2[0-3]):\d{2}(?::\d{2})?\b/
  ];
  var CONTEXT_CHARS = 200;
  function getContext(node, matchStart, matchLength) {
    const text = node.textContent || "";
    const start = Math.max(0, matchStart - CONTEXT_CHARS);
    const end = Math.min(text.length, matchStart + matchLength + CONTEXT_CHARS);
    return text.slice(start, end);
  }
  function findAllTimeMatches(text) {
    const results = [];
    const seen = /* @__PURE__ */ new Set();
    for (const pattern of PATTERNS) {
      const re = new RegExp(pattern.source, pattern.flags.includes("g") ? pattern.flags : pattern.flags + "g");
      let m;
      while ((m = re.exec(text)) !== null) {
        if (!seen.has(m.index)) {
          seen.add(m.index);
          results.push({ raw: m[0], index: m.index });
        }
      }
    }
    return results;
  }
  function findTimeAtPoint(x, y) {
    const caretRange = document.caretRangeFromPoint?.(x, y);
    if (!caretRange) return null;
    const node = caretRange.startContainer;
    if (node.nodeType !== Node.TEXT_NODE) return null;
    const textNode = node;
    const text = textNode.textContent || "";
    const cursorOffset = caretRange.startOffset;
    const matches = findAllTimeMatches(text);
    for (const m of matches) {
      const end = m.index + m.raw.length;
      if (cursorOffset >= m.index - 1 && cursorOffset <= end + 1) {
        const matchRange = document.createRange();
        matchRange.setStart(textNode, m.index);
        matchRange.setEnd(textNode, Math.min(end, text.length));
        return {
          raw: m.raw.trim(),
          range: matchRange,
          context: getContext(textNode, m.index, m.raw.length),
          nodeText: text,
          nodeOffset: m.index
        };
      }
    }
    return null;
  }

  // src/rules/level1.ts
  var TZ_ABBREVIATIONS = {
    // UTC/GMT
    UTC: "UTC",
    GMT: "UTC",
    Z: "UTC",
    // East Asia
    JST: "Asia/Tokyo",
    KST: "Asia/Seoul",
    HKT: "Asia/Hong_Kong",
    SGT: "Asia/Singapore",
    PHT: "Asia/Manila",
    ICT: "Asia/Bangkok",
    WIB: "Asia/Jakarta",
    // South Asia
    IST: "Asia/Kolkata",
    // Europe
    BST: "Europe/London",
    CET: "Europe/Paris",
    CEST: "Europe/Paris",
    EET: "Europe/Helsinki",
    EEST: "Europe/Helsinki",
    MSK: "Europe/Moscow",
    // Americas
    EST: "America/New_York",
    EDT: "America/New_York",
    CST: "America/Chicago",
    CDT: "America/Chicago",
    MST: "America/Denver",
    MDT: "America/Denver",
    PST: "America/Los_Angeles",
    PDT: "America/Los_Angeles",
    AKST: "America/Anchorage",
    AKDT: "America/Anchorage",
    HST: "Pacific/Honolulu",
    // Australia/Pacific
    AEST: "Australia/Sydney",
    AEDT: "Australia/Sydney",
    ACST: "Australia/Darwin",
    ACDT: "Australia/Adelaide",
    AWST: "Australia/Perth",
    NZST: "Pacific/Auckland",
    NZDT: "Pacific/Auckland"
  };
  var NAMED_TZ_ZH = {
    \u53F0\u5317\u6642\u9593: "Asia/Taipei",
    \u53F0\u7063\u6642\u9593: "Asia/Taipei",
    \u6771\u4EAC\u6642\u9593: "Asia/Tokyo",
    \u65E5\u672C\u6642\u9593: "Asia/Tokyo",
    \u5317\u4EAC\u6642\u9593: "Asia/Shanghai",
    \u4E0A\u6D77\u6642\u9593: "Asia/Shanghai",
    \u4E2D\u570B\u6642\u9593: "Asia/Shanghai",
    \u9996\u723E\u6642\u9593: "Asia/Seoul",
    \u97D3\u570B\u6642\u9593: "Asia/Seoul",
    \u9999\u6E2F\u6642\u9593: "Asia/Hong_Kong",
    \u65B0\u52A0\u5761\u6642\u9593: "Asia/Singapore",
    \u7D10\u7D04\u6642\u9593: "America/New_York",
    \u6D1B\u6749\u78EF\u6642\u9593: "America/Los_Angeles",
    \u502B\u6566\u6642\u9593: "Europe/London"
  };
  var ISO_PATTERN = /\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2})?(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})/;
  var UTC_OFFSET_PATTERN = /(?:UTC|GMT)\s*([+-]?\d{1,2}(?::\d{2})?)/i;
  var BARE_OFFSET_PATTERN = /([+-]\d{2}):?(\d{2})$/;
  var TZ_ABBR_PATTERN = new RegExp(
    `\\b(${Object.keys(TZ_ABBREVIATIONS).join("|")})\\b`
  );
  var NAMED_ZH_PATTERN = new RegExp(
    `(${Object.keys(NAMED_TZ_ZH).join("|")})`
  );
  function offsetToTimezone(offsetMinutes) {
    const hours = -Math.floor(offsetMinutes / 60);
    if (hours === 0) return "UTC";
    return `Etc/GMT${hours > 0 ? "+" : ""}${hours}`;
  }
  function parseOffsetMinutes(offsetStr) {
    const sign = offsetStr.startsWith("-") ? -1 : 1;
    const clean = offsetStr.replace(/[+-]/, "");
    const [h, m = "0"] = clean.split(":");
    return sign * (parseInt(h) * 60 + parseInt(m));
  }
  function detectLevel1(raw) {
    if (ISO_PATTERN.test(raw)) {
      const m = raw.match(/([+-]\d{2}:?\d{2}|Z)$/);
      if (m) {
        if (m[1] === "Z") {
          return { timezone: "UTC", confidence: 1, reason: "", level: 1 };
        }
        const offsetMin = parseOffsetMinutes(m[1]);
        return { timezone: offsetToTimezone(offsetMin), confidence: 1, reason: "", level: 1 };
      }
    }
    const zhMatch = raw.match(NAMED_ZH_PATTERN);
    if (zhMatch) {
      const tz = NAMED_TZ_ZH[zhMatch[1]];
      if (tz) return { timezone: tz, confidence: 1, reason: "", level: 1 };
    }
    const utcMatch = raw.match(UTC_OFFSET_PATTERN);
    if (utcMatch) {
      const offsetMin = parseOffsetMinutes(utcMatch[1] || "0");
      return { timezone: offsetToTimezone(offsetMin), confidence: 1, reason: "", level: 1 };
    }
    const bareMatch = raw.match(BARE_OFFSET_PATTERN);
    if (bareMatch) {
      const sign = raw.includes("+") ? 1 : -1;
      const h = parseInt(bareMatch[1].replace(/[+-]/, ""));
      const m2 = parseInt(bareMatch[2]);
      return { timezone: offsetToTimezone(sign * (h * 60 + m2)), confidence: 1, reason: "", level: 1 };
    }
    const abbrMatch = raw.match(TZ_ABBR_PATTERN);
    if (abbrMatch) {
      const tz = TZ_ABBREVIATIONS[abbrMatch[1]];
      if (tz) return { timezone: tz, confidence: 1, reason: "", level: 1 };
    }
    return null;
  }

  // src/rules/level2.ts
  var RULES = [
    // Domain rules (highest priority in Level 2)
    {
      id: "domain-jp",
      priority: 10,
      scope: "domain",
      match: (ctx) => /(?:\.co\.jp|\.jp)$/.test(ctx.domain),
      timezone: "Asia/Tokyo",
      confidence: 0.95
    },
    {
      id: "domain-kr",
      priority: 10,
      scope: "domain",
      match: (ctx) => /(?:\.co\.kr|\.kr)$/.test(ctx.domain),
      timezone: "Asia/Seoul",
      confidence: 0.95
    },
    {
      id: "domain-cn",
      priority: 10,
      scope: "domain",
      match: (ctx) => /(?:\.cn|\.com\.cn)$/.test(ctx.domain),
      timezone: "Asia/Shanghai",
      confidence: 0.9
    },
    {
      id: "domain-tw",
      priority: 10,
      scope: "domain",
      match: (ctx) => /(?:\.com\.tw|\.tw)$/.test(ctx.domain),
      timezone: "Asia/Taipei",
      confidence: 0.9
    },
    // Language detection
    {
      id: "lang-ja",
      priority: 20,
      scope: "page",
      match: (ctx) => ctx.lang?.startsWith("ja") ?? false,
      timezone: "Asia/Tokyo",
      confidence: 0.9
    },
    {
      id: "lang-ko",
      priority: 20,
      scope: "page",
      match: (ctx) => ctx.lang?.startsWith("ko") ?? false,
      timezone: "Asia/Seoul",
      confidence: 0.9
    },
    {
      id: "lang-zh-tw",
      priority: 20,
      scope: "page",
      match: (ctx) => ctx.lang === "zh-TW" || ctx.lang === "zh-Hant" || ctx.lang === "zh-HK",
      timezone: "Asia/Taipei",
      confidence: 0.85
    },
    {
      id: "lang-zh-cn",
      priority: 20,
      scope: "page",
      match: (ctx) => ctx.lang === "zh-CN" || ctx.lang === "zh-Hans",
      timezone: "Asia/Shanghai",
      confidence: 0.85
    },
    // Place name keywords — Japan
    {
      id: "place-tokyo",
      priority: 30,
      scope: "paragraph",
      match: /\b(?:東京|Tokyo|Shinjuku|新宿|Shibuya|渋谷|Osaka|大阪|Kyoto|京都|Akihabara|秋葉原)\b/i,
      timezone: "Asia/Tokyo",
      confidence: 0.88
    },
    // Place name keywords — Korea
    {
      id: "place-seoul",
      priority: 30,
      scope: "paragraph",
      match: /\b(?:Seoul|서울|Busan|부산|Korea|한국|Gangnam|강남)\b/i,
      timezone: "Asia/Seoul",
      confidence: 0.88
    },
    // Place name keywords — New York
    {
      id: "place-nyc",
      priority: 30,
      scope: "paragraph",
      match: /\b(?:New York|NYC|Manhattan|Brooklyn|Wall Street|Nasdaq|NYSE)\b/i,
      timezone: "America/New_York",
      confidence: 0.88
    },
    // Place name keywords — Los Angeles
    {
      id: "place-la",
      priority: 30,
      scope: "paragraph",
      match: /\b(?:San Francisco|Los Angeles|Seattle|Cupertino|Silicon Valley|Bay Area|Portland|San Jose)\b/i,
      timezone: "America/Los_Angeles",
      confidence: 0.88
    },
    // Institution — NYSE/NASDAQ/Wall Street (already covered by place-nyc but higher confidence here)
    {
      id: "inst-nyse",
      priority: 25,
      scope: "paragraph",
      match: /\b(?:NYSE|NASDAQ|Wall Street|S&P 500|Dow Jones)\b/i,
      timezone: "America/New_York",
      confidence: 0.92
    },
    // Institution — Apple/Google/SF tech events
    {
      id: "inst-apple-event",
      priority: 25,
      scope: "paragraph",
      match: /\b(?:Apple Event|WWDC|Google I\/O|Google IO|Apple Keynote|Mac Keynote)\b/i,
      timezone: "America/Los_Angeles",
      confidence: 0.92
    },
    // Institution — Anime/game conventions (Japan)
    {
      id: "inst-comiket",
      priority: 25,
      scope: "paragraph",
      match: /\b(?:コミケ|Comiket|TGS|Tokyo Game Show|C\d{2,3})\b/i,
      timezone: "Asia/Tokyo",
      confidence: 0.92
    },
    // Japanese text detection (content-level fallback)
    {
      id: "text-ja",
      priority: 40,
      scope: "paragraph",
      match: /[぀-ゟ゠-ヿ]{3,}/,
      timezone: "Asia/Tokyo",
      confidence: 0.8
    },
    // Korean text detection
    {
      id: "text-ko",
      priority: 40,
      scope: "paragraph",
      match: /[가-힯]{3,}/,
      timezone: "Asia/Seoul",
      confidence: 0.8
    }
  ];
  function detectLevel2(ctx) {
    let best = null;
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
        reason: "",
        level: 2
      };
    }
    return null;
  }

  // src/storage.ts
  var DEFAULT_SETTINGS = {
    targetTimezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    aiConfidenceThreshold: 0.5,
    enableAI: true,
    apiKey: "",
    shortcut: "Alt+T"
  };
  async function getSettings() {
    return new Promise((resolve) => {
      chrome.storage.sync.get(DEFAULT_SETTINGS, (items) => {
        resolve(items);
      });
    });
  }

  // src/rules/index.ts
  function getRuleContext(match) {
    return {
      text: match.context,
      lang: document.documentElement.lang || null,
      domain: window.location.hostname,
      pageTitle: document.title || null,
      ogSiteName: document.querySelector('meta[property="og:site_name"]')?.getAttribute("content") || null
    };
  }
  function getAIContext(match) {
    return {
      timeStr: match.raw,
      surroundingText: match.context,
      pageTitle: document.title || null,
      ogSiteName: document.querySelector('meta[property="og:site_name"]')?.getAttribute("content") || null,
      lang: document.documentElement.lang || null,
      domain: window.location.hostname
    };
  }
  async function callAI(aiCtx) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage(
        { type: "detectTimezone", context: aiCtx },
        (response) => {
          if (chrome.runtime.lastError) {
            resolve(null);
            return;
          }
          resolve(response);
        }
      );
    });
  }
  async function detectTimezone(match) {
    const l1 = detectLevel1(match.raw);
    if (l1) return l1;
    const ctx = getRuleContext(match);
    const l2 = detectLevel2(ctx);
    if (l2) return l2;
    const settings = await getSettings();
    if (!settings.enableAI || !settings.apiKey) return null;
    const aiCtx = getAIContext(match);
    const l3 = await callAI(aiCtx);
    if (!l3) return null;
    if (!l3.timezone || l3.confidence < settings.aiConfidenceThreshold) return null;
    return { ...l3, level: 3 };
  }

  // src/converter.ts
  function getTimezoneOffsetMinutes(tz) {
    const now = /* @__PURE__ */ new Date();
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    }).formatToParts(now);
    const get = (type) => parseInt(parts.find((p) => p.type === type)?.value ?? "0");
    const tzDate = new Date(
      Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"))
    );
    return (tzDate.getTime() - now.getTime()) / 6e4;
  }
  function parseTimeString(raw) {
    const now = /* @__PURE__ */ new Date();
    const isoMatch = raw.match(
      /(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?(?:(Z)|([+-]\d{2}:?\d{2}))?/
    );
    if (isoMatch) {
      const [, y, mo, d, h2, mi2, s2, z, off] = isoMatch;
      let offsetMin = null;
      if (z) offsetMin = 0;
      else if (off) {
        const sign = off.startsWith("-") ? -1 : 1;
        const clean = off.slice(1).replace(":", "");
        offsetMin = sign * (parseInt(clean.slice(0, 2)) * 60 + parseInt(clean.slice(2) || "0"));
      }
      return {
        year: parseInt(y),
        month: parseInt(mo),
        day: parseInt(d),
        hours: parseInt(h2),
        minutes: parseInt(mi2),
        seconds: parseInt(s2 || "0"),
        hasDate: true,
        explicitOffsetMin: offsetMin
      };
    }
    const timeMatch = raw.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AaPp][Mm])?/);
    if (!timeMatch) {
      const shortMatch = raw.match(/(\d{1,2})\s*([AaPp][Mm])/);
      if (!shortMatch) return null;
      let h2 = parseInt(shortMatch[1]);
      const ampm2 = shortMatch[2].toLowerCase();
      if (ampm2 === "pm" && h2 !== 12) h2 += 12;
      if (ampm2 === "am" && h2 === 12) h2 = 0;
      return {
        year: now.getFullYear(),
        month: now.getMonth() + 1,
        day: now.getDate(),
        hours: h2,
        minutes: 0,
        seconds: 0,
        hasDate: false,
        explicitOffsetMin: null
      };
    }
    let h = parseInt(timeMatch[1]);
    const mi = parseInt(timeMatch[2]);
    const s = parseInt(timeMatch[3] || "0");
    const ampm = timeMatch[4]?.toLowerCase();
    if (ampm === "pm" && h !== 12) h += 12;
    if (ampm === "am" && h === 12) h = 0;
    return {
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      day: now.getDate(),
      hours: h,
      minutes: mi,
      seconds: s,
      hasDate: false,
      explicitOffsetMin: null
    };
  }
  function convertTime(raw, sourceTimezone, targetTimezone) {
    const parsed = parseTimeString(raw);
    if (!parsed) return null;
    let utcMs;
    if (parsed.explicitOffsetMin !== null) {
      utcMs = Date.UTC(parsed.year, parsed.month - 1, parsed.day, parsed.hours, parsed.minutes, parsed.seconds) - parsed.explicitOffsetMin * 6e4;
    } else {
      const srcOffset = getTimezoneOffsetMinutes(sourceTimezone);
      utcMs = Date.UTC(parsed.year, parsed.month - 1, parsed.day, parsed.hours, parsed.minutes, parsed.seconds) - srcOffset * 6e4;
    }
    const date = new Date(utcMs);
    const formatted = new Intl.DateTimeFormat("zh-TW", {
      timeZone: targetTimezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    }).format(date);
    const normalized = formatted.replace(/\//g, "/").replace(",", "");
    return { formatted: normalized, date, targetTimezone };
  }

  // src/tooltip.ts
  var TOOLTIP_ID = "atz-tooltip";
  var REASON_ID = "atz-tooltip-reason";
  var tooltipEl = null;
  var currentReason = "";
  var reasonVisible = false;
  function ensureTooltip() {
    if (!tooltipEl || !document.getElementById(TOOLTIP_ID)) {
      tooltipEl = document.createElement("div");
      tooltipEl.id = TOOLTIP_ID;
      tooltipEl.setAttribute("role", "tooltip");
      tooltipEl.style.cssText = `
      all: initial;
      position: fixed;
      z-index: 2147483647;
      display: none;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Helvetica Neue', sans-serif;
      font-size: 13px;
      line-height: 1.5;
      pointer-events: none;
    `;
      document.documentElement.appendChild(tooltipEl);
    }
    return tooltipEl;
  }
  function formatTimezone(tz) {
    try {
      const offset = new Intl.DateTimeFormat("en", {
        timeZone: tz,
        timeZoneName: "short"
      }).formatToParts(/* @__PURE__ */ new Date()).find((p) => p.type === "timeZoneName")?.value;
      return offset ? `${tz} (${offset})` : tz;
    } catch {
      return tz;
    }
  }
  function showTooltip(content, x, y) {
    const el = ensureTooltip();
    const { converted, result, match } = content;
    currentReason = result.reason || "";
    reasonVisible = false;
    const isLevel3 = result.level === 3;
    const showWarning = isLevel3 && result.confidence >= 0.5 && result.confidence < 0.8;
    const tzLabel = formatTimezone(converted.targetTimezone);
    let html = `
    <div class="atz-main">
      <span class="atz-icon">\u{1F550}</span>
      <span class="atz-time">${converted.formatted}</span>
      <span class="atz-label">${tzLabel}</span>
    </div>
  `;
    if (isLevel3) {
      const confPct = Math.round(result.confidence * 100);
      html += `
      <div class="atz-meta">
        ${showWarning ? '<span class="atz-warn">\u26A0</span>' : ""}
        <span class="atz-conf">AI \u4FE1\u5FC3\u5EA6 ${confPct}%</span>
        ${currentReason ? '<span class="atz-click-hint">\uFF08\u9EDE\u64CA\u67E5\u770B\u7406\u7531\uFF09</span>' : ""}
      </div>
    `;
    }
    if (currentReason) {
      html += `<div class="atz-reason" id="${REASON_ID}" style="display:none">${currentReason}</div>`;
    }
    el.innerHTML = html;
    el.style.display = "block";
    el.style.pointerEvents = isLevel3 && currentReason ? "auto" : "none";
    positionTooltip(el, x, y);
    if (isLevel3 && currentReason) {
      el.onclick = () => {
        const reasonEl = document.getElementById(REASON_ID);
        if (!reasonEl) return;
        reasonVisible = !reasonVisible;
        reasonEl.style.display = reasonVisible ? "block" : "none";
      };
    } else {
      el.onclick = null;
    }
  }
  function positionTooltip(el, x, y) {
    el.style.left = "0";
    el.style.top = "0";
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const gap = 12;
    let left = x + gap;
    let top = y - rect.height - gap;
    if (left + rect.width > vw - 8) left = x - rect.width - gap;
    if (top < 8) top = y + gap;
    if (top + rect.height > vh - 8) top = vh - rect.height - 8;
    if (left < 8) left = 8;
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
  }
  function hideTooltip() {
    if (tooltipEl) {
      tooltipEl.style.display = "none";
      tooltipEl.innerHTML = "";
      tooltipEl.onclick = null;
    }
    reasonVisible = false;
  }
  function updateTooltipPosition(x, y) {
    if (tooltipEl && tooltipEl.style.display !== "none") {
      positionTooltip(tooltipEl, x, y);
    }
  }

  // src/content.ts
  var pending = null;
  var lastRaw = "";
  var moveTimer = null;
  var mouseX = 0;
  var mouseY = 0;
  async function processMatch(match, x, y, detection) {
    const result = await detectTimezone(match);
    if (detection.cancelled) return;
    if (!result || !result.timezone) {
      hideTooltip();
      return;
    }
    const settings = await getSettings();
    if (detection.cancelled) return;
    const converted = convertTime(match.raw, result.timezone, settings.targetTimezone);
    if (!converted) {
      hideTooltip();
      return;
    }
    showTooltip({ converted, result, match }, x, y);
  }
  function handlePosition(x, y) {
    const match = findTimeAtPoint(x, y);
    if (!match) {
      if (pending) pending.cancelled = true;
      pending = null;
      lastRaw = "";
      hideTooltip();
      return;
    }
    if (match.raw === lastRaw) {
      updateTooltipPosition(x, y);
      return;
    }
    if (pending) pending.cancelled = true;
    lastRaw = match.raw;
    const detection = { cancelled: false };
    pending = detection;
    processMatch(match, x, y, detection);
  }
  document.addEventListener(
    "mousemove",
    (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (moveTimer) clearTimeout(moveTimer);
      moveTimer = setTimeout(() => {
        handlePosition(mouseX, mouseY);
      }, 80);
    },
    { passive: true }
  );
  document.addEventListener("mouseleave", () => {
    if (pending) pending.cancelled = true;
    pending = null;
    lastRaw = "";
    hideTooltip();
  });
  document.addEventListener("keydown", async (e) => {
    const settings = await getSettings();
    const shortcut = settings.shortcut || "Alt+T";
    const [mod, key] = shortcut.split("+");
    const modPressed = mod === "Alt" && e.altKey || mod === "Ctrl" && e.ctrlKey || mod === "Shift" && e.shiftKey || mod === "Meta" && e.metaKey;
    if (modPressed && e.key.toUpperCase() === key.toUpperCase()) {
      e.preventDefault();
      handlePosition(mouseX, mouseY);
    }
  });
})();
