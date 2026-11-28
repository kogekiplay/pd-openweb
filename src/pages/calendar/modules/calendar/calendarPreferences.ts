export const CALENDAR_SETTINGS_KEY = 'calendarDisplaySettings';

export interface CalendarDisplaySettings {
  weekDays: 5 | 7;
  firstDay: number;
}

export const DEFAULT_CALENDAR_SETTINGS: CalendarDisplaySettings = {
  weekDays: 7,
  firstDay: 0,
};

export function normalizeCalendarSettings(raw: unknown): CalendarDisplaySettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_CALENDAR_SETTINGS };
  }
  const obj = raw as Record<string, unknown>;
  const weekDays = obj['weekDays'] === 5 ? 5 : DEFAULT_CALENDAR_SETTINGS.weekDays;
  const rawFirstDay = obj['firstDay'];
  const firstDay =
    typeof rawFirstDay === 'number' && Number.isInteger(rawFirstDay) && rawFirstDay >= 0 && rawFirstDay <= 6
      ? rawFirstDay
      : DEFAULT_CALENDAR_SETTINGS.firstDay;
  return { weekDays, firstDay };
}

export function loadCalendarSettings(storage?: Pick<Storage, 'getItem'> | null): CalendarDisplaySettings {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    if (!store) return { ...DEFAULT_CALENDAR_SETTINGS };
    const rawText = store.getItem(CALENDAR_SETTINGS_KEY);
    if (!rawText) return { ...DEFAULT_CALENDAR_SETTINGS };
    const parsed: unknown = JSON.parse(rawText);
    return normalizeCalendarSettings(parsed);
  } catch {
    return { ...DEFAULT_CALENDAR_SETTINGS };
  }
}

export function saveCalendarSettings(
  next: CalendarDisplaySettings,
  storage?: Pick<Storage, 'setItem'> | null,
): CalendarDisplaySettings {
  const normalized = normalizeCalendarSettings(next);
  try {
    const serialized = JSON.stringify(normalized);
    if (storage) {
      storage.setItem(CALENDAR_SETTINGS_KEY, serialized);
    } else if (typeof safeLocalStorageSetItem === 'function') {
      safeLocalStorageSetItem(CALENDAR_SETTINGS_KEY, serialized);
    } else if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(CALENDAR_SETTINGS_KEY, serialized);
    }
  } catch {
    // Ignore storage quota/privacy mode failures
  }
  return normalized;
}
