import moment from 'moment';

export interface DropResizeRangeInput {
  start: Date | string | null | undefined;
  end: Date | string | null | undefined;
  oldStartTime?: string | Date | null | undefined;
  oldEndTime?: string | Date | null | undefined;
  isAllDay: boolean;
  isAllCalendar: boolean;
}

export interface DropResizeRangeResult {
  start: string;
  end: string;
  startIso: string;
  endIso: string;
}

/**
 * Compute start/end payload for calendarAjax.editCalendarTime on drag/resize.
 * - Updating all recurring instances (isAllCalendar=true) preserves the backend's
 *   original oldStartTime/oldEndTime range untouched.
 * - Updating a single all-day instance converts FullCalendar's exclusive end date
 *   to an inclusive date via subtract(1, 'day') (never moment.day(-1)).
 */
export function computeDropResizeRange(input: DropResizeRangeInput): DropResizeRangeResult {
  const { start, end, oldStartTime, oldEndTime, isAllDay, isAllCalendar } = input;

  if (isAllCalendar) {
    const preservedStart = oldStartTime ? String(oldStartTime) : moment(start ?? undefined).format('YYYY-MM-DD HH:mm');
    const preservedEnd = oldEndTime ? String(oldEndTime) : moment(end ?? start ?? undefined).format('YYYY-MM-DD HH:mm');
    return {
      start: preservedStart,
      end: preservedEnd,
      startIso: moment(preservedStart).toISOString(),
      endIso: moment(preservedEnd).toISOString(),
    };
  }

  if (isAllDay) {
    const startDay = moment(start ?? undefined).format('YYYY-MM-DD');
    const endDay = end ? moment(end).subtract(1, 'day').format('YYYY-MM-DD') : startDay;
    return {
      start: startDay,
      end: endDay,
      startIso: moment(startDay).toISOString(),
      endIso: moment(endDay).toISOString(),
    };
  }

  const startStr = moment(start ?? undefined).format('YYYY-MM-DD HH:mm');
  const endStr = moment(end ?? start ?? undefined).format('YYYY-MM-DD HH:mm');
  return {
    start: startStr,
    end: endStr,
    startIso: moment(startStr).toISOString(),
    endIso: moment(endStr).toISOString(),
  };
}

export interface PendingMutationGuard {
  tryAcquire: (eventKey: string) => (() => void) | null;
  isPending: (eventKey: string) => boolean;
  clear: () => void;
}

/**
 * Per-event in-flight mutation guard to prevent concurrent drag/resize requests
 * on the same calendar event.
 */
export function createPendingMutationGuard(): PendingMutationGuard {
  const pending = new Set<string>();

  return {
    tryAcquire(eventKey: string) {
      if (!eventKey) {
        return () => {};
      }
      if (pending.has(eventKey)) {
        return null;
      }
      pending.add(eventKey);
      let released = false;
      return () => {
        if (released) return;
        released = true;
        pending.delete(eventKey);
      };
    },
    isPending(eventKey: string) {
      return pending.has(eventKey);
    },
    clear() {
      pending.clear();
    },
  };
}
