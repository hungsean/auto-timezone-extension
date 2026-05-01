export interface TimezoneRule {
  id: string;
  priority: number;
  scope: 'character' | 'word' | 'paragraph' | 'page' | 'domain';
  match: RegExp | ((ctx: RuleContext) => boolean);
  timezone: string;
  confidence: number;
}

export interface RuleContext {
  text: string;
  lang: string | null;
  domain: string;
  pageTitle: string | null;
  ogSiteName: string | null;
}

export interface DetectionResult {
  timezone: string | null;
  confidence: number;
  reason: string;
  level: 1 | 2 | 3;
}

export interface TimeMatch {
  raw: string;
  range: Range;
  context: string;
  nodeText: string;
  nodeOffset: number;
}

export interface ConvertedTime {
  formatted: string;
  date: Date;
  targetTimezone: string;
}

export interface TooltipContent {
  converted: ConvertedTime;
  result: DetectionResult;
  match: TimeMatch;
}

export interface UserSettings {
  targetTimezone: string;
  aiConfidenceThreshold: number;
  enableAI: boolean;
  apiKey: string;
  shortcut: string;
}

export interface AIContext {
  timeStr: string;
  surroundingText: string;
  pageTitle: string | null;
  ogSiteName: string | null;
  lang: string | null;
  domain: string;
}
