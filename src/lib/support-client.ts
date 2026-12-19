import { getActiveLocale, t, type TranslationVars } from '../i18n';
import { onLocaleChange } from '../i18n/dom';
import {
  composeFeedbackEmail,
  FEEDBACK_LIMITS,
  getSupportEmail,
  recordFeedbackSubmission,
  validateFeedbackDraft,
  type FeedbackCategory,
  type FeedbackErrorCode,
} from './feedback-guard';
import { clearMessage, showMessageKey } from './account-ui';

const ERROR_KEYS: Record<Exclude<FeedbackErrorCode, 'cooldown'>, { key: string; vars?: TranslationVars }> = {
  not_confirmed: { key: 'supportJs.errNotConfirmed' },
  subject_length: {
    key: 'supportJs.errSubjectLength',
    vars: { min: FEEDBACK_LIMITS.minSubjectLength, max: FEEDBACK_LIMITS.maxSubjectLength },
  },
  message_length: {
    key: 'supportJs.errMessageLength',
    vars: { min: FEEDBACK_LIMITS.minMessageLength, max: FEEDBACK_LIMITS.maxMessageLength },
  },
  too_few_words: {
    key: 'supportJs.errTooFewWords',
    vars: { min: FEEDBACK_LIMITS.minMeaningfulWords },
  },
  repeated_chars: { key: 'supportJs.errRepeatedChars' },
  excessive_caps: { key: 'supportJs.errExcessiveCaps' },
  low_diversity: { key: 'supportJs.errLowDiversity' },
  external_links: { key: 'supportJs.errExternalLinks' },
};

const CATEGORY_KEYS: Record<FeedbackCategory, string> = {
  bug: 'support.catBug',
  idea: 'support.catIdea',
  account: 'support.catAccount',
  other: 'support.catOther',
};

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
    return false;
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function initSupportPage(): void {
  const form = document.getElementById('support-feedback-form') as HTMLFormElement | null;
  const categorySelect = document.getElementById('support-category') as HTMLSelectElement | null;
  const subjectInput = document.getElementById('support-subject') as HTMLInputElement | null;
  const messageInput = document.getElementById('support-message') as HTMLTextAreaElement | null;
  const honeypotInput = document.getElementById('support-website') as HTMLInputElement | null;
  const confirmCheckbox = document.getElementById('support-confirm') as HTMLInputElement | null;
  const counterEl = document.getElementById('support-char-counter');
  const openMailBtn = document.getElementById('btn-support-open-mail') as HTMLButtonElement | null;
  const copyBtn = document.getElementById('btn-support-copy') as HTMLButtonElement | null;
  const feedbackEl = document.getElementById('support-feedback');

  if (!form || !categorySelect || !subjectInput || !messageInput || !confirmCheckbox) return;

  let activeStatus: {
    tone: 'error' | 'success' | 'warning';
    key: string;
    vars?: TranslationVars;
  } | null = null;

  const setStatus = (
    tone: 'error' | 'success' | 'warning',
    key: string,
    vars?: TranslationVars
  ) => {
    activeStatus = { tone, key, vars };
    showMessageKey(feedbackEl, tone, key, vars);
  };

  const syncLocalizedInputs = () => {
    const locale = getActiveLocale();
    Array.from(categorySelect.options).forEach((opt) => {
      const key = CATEGORY_KEYS[opt.value as FeedbackCategory];
      if (key) opt.textContent = t(locale, key);
    });

    subjectInput.placeholder = t(locale, 'support.subjectPlaceholder');
    messageInput.placeholder = t(locale, 'support.messagePlaceholder');

    if (counterEl) {
      counterEl.textContent = `${messageInput.value.length} / ${FEEDBACK_LIMITS.maxMessageLength}`;
    }

    if (activeStatus) {
      showMessageKey(feedbackEl, activeStatus.tone, activeStatus.key, activeStatus.vars);
    }
  };

  const buildDraft = () => ({
    category: (categorySelect.value || 'bug') as FeedbackCategory,
    subject: subjectInput.value,
    message: messageInput.value,
    confirmedOnTopic: confirmCheckbox.checked,
    honeypot: honeypotInput?.value ?? '',
  });

  const validateAndCompose = () => {
    const validation = validateFeedbackDraft(buildDraft());
    if (validation.isBotTrap) {
      clearMessage(feedbackEl);
      activeStatus = null;
      return null;
    }

    if (!validation.valid) {
      if (validation.errorCode === 'cooldown') {
        const sec = Math.max(1, validation.remainingSeconds ?? 1);
        const mins = Math.floor(sec / 60);
        const rem = sec % 60;
        setStatus('warning', 'supportJs.errCooldown', { mins, rem });
        return null;
      }

      const code = validation.errorCode ?? 'message_length';
      const spec = ERROR_KEYS[code];
      setStatus('error', spec.key, spec.vars);
      return null;
    }

    return composeFeedbackEmail(buildDraft());
  };

  messageInput.addEventListener('input', () => {
    if (counterEl) {
      counterEl.textContent = `${messageInput.value.length} / ${FEEDBACK_LIMITS.maxMessageLength}`;
    }
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const composed = validateAndCompose();
    if (!composed) return;

    recordFeedbackSubmission();
    window.location.href = composed.mailtoUrl;

    if (composed.wasMailtoTruncated) {
      setStatus('warning', 'supportJs.mailTruncated');
    } else {
      setStatus('success', 'supportJs.mailOpened');
    }
  });

  copyBtn?.addEventListener('click', async () => {
    const composed = validateAndCompose();
    if (!composed) return;

    const copied = await copyTextToClipboard(composed.clipboardText);
    if (!copied) {
      const email = getSupportEmail();
      setStatus('error', 'supportJs.copyFailed', { email });
      return;
    }

    recordFeedbackSubmission();
    setStatus('success', 'supportJs.copied');
  });

  openMailBtn?.addEventListener('click', () => {
    clearMessage(feedbackEl);
  });

  onLocaleChange(syncLocalizedInputs);
  syncLocalizedInputs();
}
