import moment from 'moment';

export interface BusyDateRange {
  start: string;
  end: string;
}

export function formatBusyDateRange(
  start: Date | string,
  end: Date | string,
  allDay: boolean,
): BusyDateRange {
  if (allDay) {
    return {
      start: `${moment(start).format('YYYY-MM-DD')} 00:00`,
      end: `${moment(end).format('YYYY-MM-DD')} 23:59`,
    };
  }
  return {
    start: moment(start).format('YYYY-MM-DD HH:mm'),
    end: moment(end).format('YYYY-MM-DD HH:mm'),
  };
}

export interface BusyRequestTracker {
  nextBatch: () => number;
  startMember: (accountId: string) => { batchId: number; memberRequestId: number };
  isCurrent: (accountId: string, batchId: number, memberRequestId: number) => boolean;
  invalidate: () => void;
}

/**
 * Tracks busy-status requests across time/allDay changes and member additions.
 * - Time/allDay changes or dialog close call nextBatch()/invalidate(), discarding
 *   every in-flight busy response from earlier periods.
 * - Individual member checks also get a per-member token so re-checking the same
 *   member discards older responses without cancelling sibling members in the same batch.
 */
export function createBusyRequestTracker(): BusyRequestTracker {
  let batchId = 0;
  let seq = 0;
  const memberTokens = new Map<string, number>();

  return {
    nextBatch() {
      batchId += 1;
      memberTokens.clear();
      return batchId;
    },
    startMember(accountId: string) {
      seq += 1;
      memberTokens.set(accountId, seq);
      return { batchId, memberRequestId: seq };
    },
    isCurrent(accountId: string, targetBatchId: number, memberRequestId: number) {
      return targetBatchId === batchId && memberTokens.get(accountId) === memberRequestId;
    },
    invalidate() {
      batchId += 1;
      memberTokens.clear();
    },
  };
}
