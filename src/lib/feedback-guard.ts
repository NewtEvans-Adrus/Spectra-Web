import { siteConfig } from './site-config';

export type FeedbackCategory = 'bug' | 'idea' | 'account' | 'other';

export interface FeedbackDraft {
  category: FeedbackCategory;
  subject: string;
  message: string;
  confirmedOnTopic: boolean;
  honeypot?: string;
}

export type FeedbackErrorCode =
  | 'cooldown' | 'not_confirmed' | 'subject_length' | 'message_length'
  | 'too_few_words' | 'repeated_chars' | 'excessive_caps' | 'low_diversity' | 'external_links';

export interface FeedbackValidationResult {
  valid: boolean;
  isBotTrap?: boolean;
  errorCode?: FeedbackErrorCode;
  remainingSeconds?: number;
}

export interface ComposedFeedbackEmail {
  recipientEmail: string;
  fullSubject: string;
  fullBody: string;
  mailtoUrl: string;
  wasMailtoTruncated: boolean;
  clipboardText: string;
}

export const FEEDBACK_LIMITS = {
  minSubjectLength: 6,
  maxSubjectLength: 120,
  minMessageLength: 25,
  maxMessageLength: 2000,
  minMeaningfulWords: 4,
  maxRepeatedCharsInRow: 5,
  minUniqueChars: 6,
  maxMailtoLength: 1800,
  cooldownSeconds: 600,
} as const;

export const COOLDOWN_STORAGE_KEY = 'spectra_last_feedback_utc';

const CATEGORY_TAGS: Record<FeedbackCategory, string> = {
  bug: 'BUG', idea: 'IDEA', account: 'ACCOUNT', other: 'OTHER',
};

const URL_TOKEN_REGEX = /(?:https?:\/\/\S+|www\.\S+|(?:t\.me|discord\.gg|bit\.ly|tinyurl\.com)\/\S*)/gi;
const MEANINGFUL_WORD_REGEX = /[\p{L}\p{Nd}]{2,}/gu;
const LETTER_REGEX = /\p{L}/u;
const UPPER_LETTER_REGEX = /\p{Lu}/u;
const ALLOWED_ORIGIN = siteConfig.siteBaseUrl.replace(/\/+$/, '').toLowerCase();

export function getSupportEmail(): string {
  return (siteConfig.supportEmail || siteConfig.contactEmail || 'spectralabgames@gmail.com').trim();
}

export function getRemainingCooldownSeconds(nowMs = Date.now()): number {
  try {
    const raw = window.localStorage.getItem(COOLDOWN_STORAGE_KEY)?.trim();
    if (!raw) return 0;
    const lastMs = Date.parse(raw);
    if (!Number.isFinite(lastMs)) return 0;
    const elapsedSec = (nowMs - lastMs) / 1000;
    if (elapsedSec < 0 || elapsedSec >= FEEDBACK_LIMITS.cooldownSeconds) return 0;
    return Math.ceil(FEEDBACK_LIMITS.cooldownSeconds - elapsedSec);
  } catch {
    return 0;
  }
}

export function recordFeedbackSubmission(nowMs = Date.now()): void {
  try {
    window.localStorage.setItem(COOLDOWN_STORAGE_KEY, new Date(nowMs).toISOString());
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

function hasRepeatedCharRun(text: string, minRunLength: number): boolean {
  let prev = '';
  let run = 0;
  for (const ch of text) {
    if (/\s/u.test(ch)) {
      prev = '';
      run = 0;
      continue;
    }
    const lower = ch.toLowerCase();
    run = lower === prev ? run + 1 : 1;
    prev = lower;
    if (run >= minRunLength) return true;
  }
  return false;
}

function hasExcessiveCaps(text: string): boolean {
  let letters = 0;
  let upper = 0;
  for (const ch of text) {
    if (!LETTER_REGEX.test(ch)) continue;
    letters += 1;
    if (UPPER_LETTER_REGEX.test(ch)) upper += 1;
  }
  return letters >= 15 && upper / letters > 0.85;
}

function countUniqueNonWhitespaceChars(text: string): number {
  const seen = new Set<string>();
  for (const ch of text) {
    if (!/\s/u.test(ch)) seen.add(ch.toLowerCase());
  }
  return seen.size;
}

function containsDisallowedLink(text: string): boolean {
  const matches = text.match(URL_TOKEN_REGEX);
  if (!matches) return false;
  for (const raw of matches) {
    const clean = raw.replace(/[.,)\];!?]+$/, '').toLowerCase();
    const allowed =
      clean === ALLOWED_ORIGIN ||
      clean.startsWith(`${ALLOWED_ORIGIN}/`) ||
      clean.startsWith(`${ALLOWED_ORIGIN}?`) ||
      clean.startsWith(`${ALLOWED_ORIGIN}#`);
    if (!allowed) return true;
  }
  return false;
}

export function validateFeedbackDraft(draft: FeedbackDraft, nowMs = Date.now()): FeedbackValidationResult {
  if ((draft.honeypot ?? '').trim().length > 0) return { valid: false, isBotTrap: true };

  const remainingSeconds = getRemainingCooldownSeconds(nowMs);
  if (remainingSeconds > 0) return { valid: false, errorCode: 'cooldown', remainingSeconds };
  if (!draft.confirmedOnTopic) return { valid: false, errorCode: 'not_confirmed' };

  const subject = draft.subject.trim();
  if (subject.length < FEEDBACK_LIMITS.minSubjectLength || subject.length > FEEDBACK_LIMITS.maxSubjectLength) {
    return { valid: false, errorCode: 'subject_length' };
  }

  const message = draft.message.trim();
  if (message.length < FEEDBACK_LIMITS.minMessageLength || message.length > FEEDBACK_LIMITS.maxMessageLength) {
    return { valid: false, errorCode: 'message_length' };
  }

  if ((message.match(MEANINGFUL_WORD_REGEX) ?? []).length < FEEDBACK_LIMITS.minMeaningfulWords) {
    return { valid: false, errorCode: 'too_few_words' };
  }

  const minRun = FEEDBACK_LIMITS.maxRepeatedCharsInRow + 1;
  if (hasRepeatedCharRun(subject, minRun) || hasRepeatedCharRun(message, minRun)) {
    return { valid: false, errorCode: 'repeated_chars' };
  }
  if (hasExcessiveCaps(message)) return { valid: false, errorCode: 'excessive_caps' };
  if (countUniqueNonWhitespaceChars(message) < FEEDBACK_LIMITS.minUniqueChars) {
    return { valid: false, errorCode: 'low_diversity' };
  }
  if (containsDisallowedLink(subject) || containsDisallowedLink(message)) {
    return { valid: false, errorCode: 'external_links' };
  }

  return { valid: true };
}

function truncateForMailto(fullBody: string, maxEncodedChars: number): string {
  const suffix = '\n\n[...]';
  const chars = Array.from(fullBody);
  let len = Math.min(chars.length, maxEncodedChars);
  while (len > 20 && encodeURIComponent(chars.slice(0, len).join('') + suffix).length > maxEncodedChars) {
    len = Math.floor(len * 0.8);
  }
  return chars.slice(0, Math.max(1, len)).join('').trimEnd() + suffix;
}

export function composeFeedbackEmail(draft: FeedbackDraft): ComposedFeedbackEmail {
  const recipientEmail = getSupportEmail();
  const tag = CATEGORY_TAGS[draft.category] ?? 'OTHER';
  const fullSubject = `[SpectraWeb][${tag}] ${draft.subject.trim()}`;
  const fullBody = draft.message.trim();

  const mailtoPrefix = `mailto:${recipientEmail}?subject=${encodeURIComponent(fullSubject)}&body=`;
  let encodedBody = encodeURIComponent(fullBody);
  let wasMailtoTruncated = false;

  if (mailtoPrefix.length + encodedBody.length > FEEDBACK_LIMITS.maxMailtoLength) {
    wasMailtoTruncated = true;
    const budget = Math.max(60, FEEDBACK_LIMITS.maxMailtoLength - mailtoPrefix.length);
    encodedBody = encodeURIComponent(truncateForMailto(fullBody, budget));
  }

  return {
    recipientEmail,
    fullSubject,
    fullBody,
    mailtoUrl: `${mailtoPrefix}${encodedBody}`,
    wasMailtoTruncated,
    clipboardText: `To: ${recipientEmail}\nSubject: ${fullSubject}\n\n${fullBody}`,
  };
}
