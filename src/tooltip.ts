import type { TooltipContent } from './types';

const TOOLTIP_ID = 'atz-tooltip';
const REASON_ID = 'atz-tooltip-reason';

let tooltipEl: HTMLElement | null = null;
let currentReason = '';
let reasonVisible = false;

function ensureTooltip(): HTMLElement {
  if (!tooltipEl || !document.getElementById(TOOLTIP_ID)) {
    tooltipEl = document.createElement('div');
    tooltipEl.id = TOOLTIP_ID;
    tooltipEl.setAttribute('role', 'tooltip');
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

function formatTimezone(tz: string): string {
  try {
    const offset = new Intl.DateTimeFormat('en', {
      timeZone: tz,
      timeZoneName: 'short',
    })
      .formatToParts(new Date())
      .find((p) => p.type === 'timeZoneName')?.value;
    return offset ? `${tz} (${offset})` : tz;
  } catch {
    return tz;
  }
}

export function showTooltip(content: TooltipContent, x: number, y: number): void {
  const el = ensureTooltip();
  const { converted, result, match } = content;

  currentReason = result.reason || '';
  reasonVisible = false;

  const isLevel3 = result.level === 3;
  const showWarning = isLevel3 && result.confidence >= 0.5 && result.confidence < 0.8;
  const tzLabel = formatTimezone(converted.targetTimezone);

  let html = `
    <div class="atz-main">
      <span class="atz-icon">🕐</span>
      <span class="atz-time">${converted.formatted}</span>
      <span class="atz-label">${tzLabel}</span>
    </div>
  `;

  if (isLevel3) {
    const confPct = Math.round(result.confidence * 100);
    html += `
      <div class="atz-meta">
        ${showWarning ? '<span class="atz-warn">⚠</span>' : ''}
        <span class="atz-conf">AI 信心度 ${confPct}%</span>
        ${currentReason ? '<span class="atz-click-hint">（點擊查看理由）</span>' : ''}
      </div>
    `;
  }

  if (currentReason) {
    html += `<div class="atz-reason" id="${REASON_ID}" style="display:none">${currentReason}</div>`;
  }

  el.innerHTML = html;
  el.style.display = 'block';
  el.style.pointerEvents = isLevel3 && currentReason ? 'auto' : 'none';

  positionTooltip(el, x, y);

  if (isLevel3 && currentReason) {
    el.onclick = () => {
      const reasonEl = document.getElementById(REASON_ID);
      if (!reasonEl) return;
      reasonVisible = !reasonVisible;
      reasonEl.style.display = reasonVisible ? 'block' : 'none';
    };
  } else {
    el.onclick = null;
  }
}

function positionTooltip(el: HTMLElement, x: number, y: number): void {
  el.style.left = '0';
  el.style.top = '0';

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

export function hideTooltip(): void {
  if (tooltipEl) {
    tooltipEl.style.display = 'none';
    tooltipEl.innerHTML = '';
    tooltipEl.onclick = null;
  }
  reasonVisible = false;
}

export function updateTooltipPosition(x: number, y: number): void {
  if (tooltipEl && tooltipEl.style.display !== 'none') {
    positionTooltip(tooltipEl, x, y);
  }
}
