const ERROR_KEYS = ['errorMessage', 'ErrorMessage', 'errorMsg', 'message', 'causeMsg', 'error'];

export function normalizeAgentErrorMessage(value: unknown, depth = 0): string {
  if (value == null || depth >= 8) return '';
  if (typeof value === 'object') {
    for (const key of ERROR_KEYS) {
      const details: unknown = Reflect.get(value, key);
      const message = normalizeAgentErrorMessage(details, depth + 1);
      if (message) return message;
    }
    try {
      return JSON.stringify(value) || '';
    } catch {
      return String(value);
    }
  }

  const text = String(value).trim();
  if (!text) return '';
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  const candidates = start >= 0 && end > start ? [text, text.slice(start, end + 1)] : [text];
  for (const candidate of candidates) {
    try {
      const parsed: unknown = JSON.parse(candidate);
      if (parsed !== candidate) {
        const message = normalizeAgentErrorMessage(parsed, depth + 1);
        if (message) return message;
      }
    } catch {
      // Error text may include a prefix or be plain text.
    }
  }
  return text;
}

type HistoryItem = {
  failed?: unknown;
  errorMessage?: unknown;
  text?: unknown;
  toolCall?: { failed?: unknown; errorMessage?: unknown; responseData?: unknown } | null;
};

export function isAgentLogItemFailed(item: HistoryItem | null | undefined): boolean {
  return item?.failed === true || item?.toolCall?.failed === true;
}

export function decorateFailedAgentHistory<T extends HistoryItem>(history: readonly T[] = [], fallback?: unknown): T[] {
  return history.map(item => {
    if (!isAgentLogItemFailed(item)) return item;
    const values = [item.errorMessage, item.toolCall?.errorMessage, item.toolCall?.responseData, item.text, fallback];
    for (const value of values) {
      const errorMessage = normalizeAgentErrorMessage(value);
      if (errorMessage) return { ...item, errorMessage };
    }
    return item;
  });
}
