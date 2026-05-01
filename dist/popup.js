"use strict";
(() => {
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
  async function saveSettings(settings) {
    return new Promise((resolve) => {
      chrome.storage.sync.set(settings, resolve);
    });
  }

  // src/popup/popup.ts
  var $ = (id) => document.getElementById(id);
  async function init() {
    const settings = await getSettings();
    $("targetTimezone").value = settings.targetTimezone;
    $("aiThreshold").value = String(settings.aiConfidenceThreshold);
    $("thresholdValue").textContent = String(settings.aiConfidenceThreshold);
    $("enableAI").checked = settings.enableAI;
    $("apiKey").value = settings.apiKey;
    $("shortcut").value = settings.shortcut;
    updateAISection(settings.enableAI);
  }
  function updateAISection(enabled) {
    const section = $("aiSection");
    if (section) section.style.opacity = enabled ? "1" : "0.4";
  }
  $("aiThreshold").addEventListener("input", () => {
    const val = $("aiThreshold").value;
    $("thresholdValue").textContent = val;
  });
  $("enableAI").addEventListener("change", () => {
    const checked = $("enableAI").checked;
    updateAISection(checked);
  });
  $("form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const targetTimezone = $("targetTimezone").value.trim();
    const aiConfidenceThreshold = parseFloat($("aiThreshold").value);
    const enableAI = $("enableAI").checked;
    const apiKey = $("apiKey").value.trim();
    const shortcut = $("shortcut").value.trim();
    try {
      Intl.DateTimeFormat("en", { timeZone: targetTimezone });
    } catch {
      showStatus("\u7121\u6548\u7684\u6642\u5340\u683C\u5F0F", "error");
      return;
    }
    await saveSettings({ targetTimezone, aiConfidenceThreshold, enableAI, apiKey, shortcut });
    showStatus("\u8A2D\u5B9A\u5DF2\u5132\u5B58", "success");
  });
  $("detectTz").addEventListener("click", () => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    $("targetTimezone").value = tz;
    showStatus(`\u5075\u6E2C\u5230\uFF1A${tz}`, "info");
  });
  function showStatus(msg, type) {
    const el = $("status");
    el.textContent = msg;
    el.className = `status ${type}`;
    el.style.display = "block";
    setTimeout(() => {
      el.style.display = "none";
    }, 2500);
  }
  init();
})();
