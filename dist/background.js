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

  // src/background.ts
  var ANTHROPIC_ENDPOINT = "https://api.anthropic.com/v1/messages";
  var TIMEOUT_MS = 8e3;
  var SYSTEM_PROMPT = `You are a timezone detection assistant. Given context around a time string on a webpage, determine the most likely timezone for that time. Consider language, place names, domain, and institution context. Respond ONLY with a valid JSON object in this exact format:
{"timezone":"IANA_timezone_string_or_null","confidence":0.0,"reason":"brief explanation"}
Use null for timezone if you cannot determine it. confidence is 0.0-1.0. reason should be concise (under 60 chars).`;
  async function callClaude(ctx, apiKey) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const prompt = `Time string: "${ctx.timeStr}"
Surrounding text: "${ctx.surroundingText.slice(0, 400)}"
Page title: "${ctx.pageTitle ?? "N/A"}"
Site name: "${ctx.ogSiteName ?? "N/A"}"
HTML lang: "${ctx.lang ?? "N/A"}"
Domain: "${ctx.domain}"`;
      const response = await fetch(ANTHROPIC_ENDPOINT, {
        method: "POST",
        signal: controller.signal,
        headers: {
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
          "content-type": "application/json"
        },
        body: JSON.stringify({
          model: "claude-haiku-4-5-20251001",
          max_tokens: 150,
          system: SYSTEM_PROMPT,
          messages: [{ role: "user", content: prompt }]
        })
      });
      if (!response.ok) return null;
      const data = await response.json();
      const text = data?.content?.[0]?.text ?? "";
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) return null;
      const parsed = JSON.parse(jsonMatch[0]);
      if (typeof parsed.timezone !== "string" && parsed.timezone !== null) return null;
      if (typeof parsed.confidence !== "number") return null;
      return {
        timezone: parsed.timezone || null,
        confidence: Math.max(0, Math.min(1, parsed.confidence)),
        reason: String(parsed.reason ?? ""),
        level: 3
      };
    } catch {
      return null;
    } finally {
      clearTimeout(timeout);
    }
  }
  chrome.runtime.onMessage.addListener(
    (message, _sender, sendResponse) => {
      if (message.type !== "detectTimezone") return false;
      const ctx = message.context;
      getSettings().then(async (settings) => {
        if (!settings.apiKey) {
          sendResponse(null);
          return;
        }
        const result = await callClaude(ctx, settings.apiKey);
        sendResponse(result);
      });
      return true;
    }
  );
})();
