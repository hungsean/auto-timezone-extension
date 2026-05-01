import { findTimeAtPoint } from './detector';
import { detectTimezone } from './rules/index';
import { convertTime } from './converter';
import { showTooltip, hideTooltip, updateTooltipPosition } from './tooltip';
import { getSettings } from './storage';
import type { TimeMatch, DetectionResult } from './types';

interface PendingDetection {
  cancelled: boolean;
}

let pending: PendingDetection | null = null;
let lastRaw = '';
let moveTimer: ReturnType<typeof setTimeout> | null = null;
let mouseX = 0;
let mouseY = 0;

async function processMatch(match: TimeMatch, x: number, y: number, detection: PendingDetection): Promise<void> {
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

function handlePosition(x: number, y: number): void {
  const match = findTimeAtPoint(x, y);

  if (!match) {
    if (pending) pending.cancelled = true;
    pending = null;
    lastRaw = '';
    hideTooltip();
    return;
  }

  // Same time string still under cursor — keep tooltip, just reposition
  if (match.raw === lastRaw) {
    updateTooltipPosition(x, y);
    return;
  }

  if (pending) pending.cancelled = true;
  lastRaw = match.raw;

  const detection: PendingDetection = { cancelled: false };
  pending = detection;

  processMatch(match, x, y, detection);
}

document.addEventListener(
  'mousemove',
  (e: MouseEvent) => {
    mouseX = e.clientX;
    mouseY = e.clientY;

    if (moveTimer) clearTimeout(moveTimer);
    moveTimer = setTimeout(() => {
      handlePosition(mouseX, mouseY);
    }, 80);
  },
  { passive: true }
);

document.addEventListener('mouseleave', () => {
  if (pending) pending.cancelled = true;
  pending = null;
  lastRaw = '';
  hideTooltip();
});

// Keyboard shortcut handling
document.addEventListener('keydown', async (e: KeyboardEvent) => {
  const settings = await getSettings();
  const shortcut = settings.shortcut || 'Alt+T';
  const [mod, key] = shortcut.split('+');

  const modPressed =
    (mod === 'Alt' && e.altKey) ||
    (mod === 'Ctrl' && e.ctrlKey) ||
    (mod === 'Shift' && e.shiftKey) ||
    (mod === 'Meta' && e.metaKey);

  if (modPressed && e.key.toUpperCase() === key.toUpperCase()) {
    e.preventDefault();
    handlePosition(mouseX, mouseY);
  }
});
