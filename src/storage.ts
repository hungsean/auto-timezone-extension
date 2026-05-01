import type { UserSettings } from './types';

const DEFAULT_SETTINGS: UserSettings = {
  targetTimezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  aiConfidenceThreshold: 0.5,
  enableAI: true,
  apiKey: '',
  shortcut: 'Alt+T',
};

export async function getSettings(): Promise<UserSettings> {
  return new Promise((resolve) => {
    chrome.storage.sync.get(DEFAULT_SETTINGS, (items) => {
      resolve(items as UserSettings);
    });
  });
}

export async function saveSettings(settings: Partial<UserSettings>): Promise<void> {
  return new Promise((resolve) => {
    chrome.storage.sync.set(settings, resolve);
  });
}
