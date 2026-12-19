import {
  composeFeedbackEmail,
  FEEDBACK_LIMITS,
  getSupportEmail,
  recordFeedbackSubmission,
  validateFeedbackDraft,
  type FeedbackCategory,
  type FeedbackErrorCode,
} from './feedback-guard';
import { clearMessage, isEn, showMessage } from './account-ui';

interface LocalizedCopy {
  ru: string;
  en: string;
}

const ERROR_COPY: Record<Exclude<FeedbackErrorCode, 'cooldown'>, LocalizedCopy> = {
  not_confirmed: {
    ru: 'Отметьте подтверждение, что обращение по делу и без спама.',
    en: 'Please confirm that your message is on-topic and contains no spam.',
  },
  subject_length: {
    ru: `Тема обращения должна содержать от ${FEEDBACK_LIMITS.minSubjectLength} до ${FEEDBACK_LIMITS.maxSubjectLength} символов.`,
    en: `Subject must be between ${FEEDBACK_LIMITS.minSubjectLength} and ${FEEDBACK_LIMITS.maxSubjectLength} characters.`,
  },
  message_length: {
    ru: `Подробное описание должно содержать от ${FEEDBACK_LIMITS.minMessageLength} до ${FEEDBACK_LIMITS.maxMessageLength} символов.`,
    en: `Description must be between ${FEEDBACK_LIMITS.minMessageLength} and ${FEEDBACK_LIMITS.maxMessageLength} characters.`,
  },
  too_few_words: {
    ru: `Напишите хотя бы ${FEEDBACK_LIMITS.minMeaningfulWords} осмысленных слова, чтобы разработчик смог понять суть.`,
    en: `Please write at least ${FEEDBACK_LIMITS.minMeaningfulWords} meaningful words so the developer can understand your request.`,
  },
  repeated_chars: {
    ru: 'Сообщение содержит слишком много повторяющихся символов подряд.',
    en: 'Your message contains too many repeated characters in a row.',
  },
  excessive_caps: {
    ru: 'Пожалуйста, не пишите весь текст заглавными буквами.',
    en: 'Please avoid writing your message in ALL CAPS.',
  },
  low_diversity: {
    ru: 'Текст выглядит однообразным или бессмысленным. Опишите проблему или идею подробнее.',
    en: 'Your message looks repetitive or unclear. Please describe the issue or idea in more detail.',
  },
  external_links: {
    ru: 'Сторонние ссылки и реклама запрещены. Допускаются только ссылки на официальный сайт SpectraLabGames.',
    en: 'External links and ads are not allowed. Only links to the official SpectraLabGames website are permitted.',
  },
};

const CATEGORY_LABELS: Record<FeedbackCategory, LocalizedCopy> = {
  bug: { ru: 'Сообщить об ошибке', en: 'Report a bug' },
  idea: { ru: 'Идея или предложение', en: 'Idea or suggestion' },
  account: { ru: 'Вопрос по аккаунту', en: 'Account question' },
  other: { ru: 'Другое по делу', en: 'Other on-topic' },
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

  let activeMessage: { tone: 'error' | 'success' | 'warning'; ru: string; en: string } | null = null;

  const setStatus = (tone: 'error' | 'success' | 'warning', ru: string, en: string) => {
    activeMessage = { tone, ru, en };
    showMessage(feedbackEl, tone, ru, en);
  };

  const syncLocalizedInputs = () => {
    const en = isEn();
    Array.from(categorySelect.options).forEach((opt) => {
      const key = opt.value as FeedbackCategory;
      const copy = CATEGORY_LABELS[key];
      if (copy) opt.textContent = en ? copy.en : copy.ru;
    });

    subjectInput.placeholder = en
      ? 'Briefly summarize your message (6–120 characters)'
      : 'Кратко опишите суть (6–120 символов)';
    messageInput.placeholder = en
      ? 'Describe what happened, steps to reproduce, or your suggestion...'
      : 'Опишите шаги воспроизведения, проблему или ваше предложение...';

    if (counterEl) {
      counterEl.textContent = `${messageInput.value.length} / ${FEEDBACK_LIMITS.maxMessageLength}`;
    }

    if (activeMessage) {
      showMessage(feedbackEl, activeMessage.tone, activeMessage.ru, activeMessage.en);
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
      activeMessage = null;
      return null;
    }

    if (!validation.valid) {
      if (validation.errorCode === 'cooldown') {
        const sec = Math.max(1, validation.remainingSeconds ?? 1);
        const mins = Math.floor(sec / 60);
        const rem = sec % 60;
        setStatus(
          'warning',
          `Подождите ещё ${mins} мин ${rem} сек перед следующей отправкой обращения.`,
          `Please wait ${mins} min ${rem} sec before sending another message.`
        );
        return null;
      }

      const code = validation.errorCode ?? 'message_length';
      const copy = ERROR_COPY[code];
      setStatus('error', copy.ru, copy.en);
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
      setStatus(
        'warning',
        'Почтовый клиент открыт, но текст был сокращён из-за ограничения длины ссылки. Нажмите «Скопировать письмо», чтобы вставить полный текст.',
        'Mail client opened, but the body was shortened due to link length limits. Click "Copy Email" to copy the full message.'
      );
    } else {
      setStatus(
        'success',
        'Почтовый клиент открыт. Проверьте письмо и нажмите «Отправить».',
        'Mail client opened. Review the message and click Send.'
      );
    }
  });

  copyBtn?.addEventListener('click', async () => {
    const composed = validateAndCompose();
    if (!composed) return;

    const copied = await copyTextToClipboard(composed.clipboardText);
    if (!copied) {
      const email = getSupportEmail();
      setStatus(
        'error',
        `Не удалось скопировать письмо автоматически. Отправьте обращение вручную на ${email}.`,
        `Could not copy to clipboard automatically. Please send your message manually to ${email}.`
      );
      return;
    }

    recordFeedbackSubmission();
    setStatus(
      'success',
      'Письмо скопировано в буфер обмена (получатель, тема и текст).',
      'Email copied to clipboard (recipient, subject, and body).'
    );
  });

  openMailBtn?.addEventListener('click', () => {
    clearMessage(feedbackEl);
  });

  const observer = new MutationObserver(() => syncLocalizedInputs());
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-lang'],
  });
  syncLocalizedInputs();
}
