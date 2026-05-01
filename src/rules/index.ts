import type { TimeMatch, DetectionResult, RuleContext, AIContext } from '../types';
import { detectLevel1 } from './level1';
import { detectLevel2 } from './level2';
import { getSettings } from '../storage';

function getRuleContext(match: TimeMatch): RuleContext {
  return {
    text: match.context,
    lang: document.documentElement.lang || null,
    domain: window.location.hostname,
    pageTitle: document.title || null,
    ogSiteName:
      document
        .querySelector('meta[property="og:site_name"]')
        ?.getAttribute('content') || null,
  };
}

function getAIContext(match: TimeMatch): AIContext {
  return {
    timeStr: match.raw,
    surroundingText: match.context,
    pageTitle: document.title || null,
    ogSiteName:
      document
        .querySelector('meta[property="og:site_name"]')
        ?.getAttribute('content') || null,
    lang: document.documentElement.lang || null,
    domain: window.location.hostname,
  };
}

async function callAI(aiCtx: AIContext): Promise<DetectionResult | null> {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(
      { type: 'detectTimezone', context: aiCtx },
      (response: DetectionResult | null) => {
        if (chrome.runtime.lastError) {
          resolve(null);
          return;
        }
        resolve(response);
      }
    );
  });
}

export async function detectTimezone(match: TimeMatch): Promise<DetectionResult | null> {
  // Level 1: explicit timezone annotation
  const l1 = detectLevel1(match.raw);
  if (l1) return l1;

  // Level 2: rule-based
  const ctx = getRuleContext(match);
  const l2 = detectLevel2(ctx);
  if (l2) return l2;

  // Level 3: AI fallback
  const settings = await getSettings();
  if (!settings.enableAI || !settings.apiKey) return null;

  const aiCtx = getAIContext(match);
  const l3 = await callAI(aiCtx);
  if (!l3) return null;

  if (!l3.timezone || l3.confidence < settings.aiConfidenceThreshold) return null;

  return { ...l3, level: 3 };
}
