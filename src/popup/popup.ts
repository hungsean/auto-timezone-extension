import { getSettings, saveSettings } from '../storage';

const $ = (id: string) => document.getElementById(id) as HTMLElement;

async function init(): Promise<void> {
  const settings = await getSettings();

  ($('targetTimezone') as HTMLInputElement).value = settings.targetTimezone;
  ($('aiThreshold') as HTMLInputElement).value = String(settings.aiConfidenceThreshold);
  ($('thresholdValue') as HTMLElement).textContent = String(settings.aiConfidenceThreshold);
  ($('enableAI') as HTMLInputElement).checked = settings.enableAI;
  ($('apiKey') as HTMLInputElement).value = settings.apiKey;
  ($('shortcut') as HTMLInputElement).value = settings.shortcut;

  updateAISection(settings.enableAI);
}

function updateAISection(enabled: boolean): void {
  const section = $('aiSection');
  if (section) section.style.opacity = enabled ? '1' : '0.4';
}

$('aiThreshold').addEventListener('input', () => {
  const val = ($('aiThreshold') as HTMLInputElement).value;
  $('thresholdValue').textContent = val;
});

$('enableAI').addEventListener('change', () => {
  const checked = ($('enableAI') as HTMLInputElement).checked;
  updateAISection(checked);
});

$('form').addEventListener('submit', async (e) => {
  e.preventDefault();

  const targetTimezone = ($('targetTimezone') as HTMLInputElement).value.trim();
  const aiConfidenceThreshold = parseFloat(($('aiThreshold') as HTMLInputElement).value);
  const enableAI = ($('enableAI') as HTMLInputElement).checked;
  const apiKey = ($('apiKey') as HTMLInputElement).value.trim();
  const shortcut = ($('shortcut') as HTMLInputElement).value.trim();

  // Validate timezone
  try {
    Intl.DateTimeFormat('en', { timeZone: targetTimezone });
  } catch {
    showStatus('無效的時區格式', 'error');
    return;
  }

  await saveSettings({ targetTimezone, aiConfidenceThreshold, enableAI, apiKey, shortcut });
  showStatus('設定已儲存', 'success');
});

$('detectTz').addEventListener('click', () => {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  ($('targetTimezone') as HTMLInputElement).value = tz;
  showStatus(`偵測到：${tz}`, 'info');
});

function showStatus(msg: string, type: 'success' | 'error' | 'info'): void {
  const el = $('status');
  el.textContent = msg;
  el.className = `status ${type}`;
  el.style.display = 'block';
  setTimeout(() => {
    el.style.display = 'none';
  }, 2500);
}

init();
