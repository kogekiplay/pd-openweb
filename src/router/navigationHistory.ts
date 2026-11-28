import { UNSAFE_createBrowserHistory as createBrowserHistory } from 'react-router';

type BrowserHistory = ReturnType<typeof createBrowserHistory>;
type BrowserEntry = Pick<NavigationHistoryEntry, 'index' | 'key'>;

/**
 * A browser POP has already changed the address bar when history reports it.
 * Keep the committed route mounted until the user accepts it, or undo the POP
 * using its delta so cancel preserves both the Back and Forward stacks.
 */
export function guardNavigationHistory(
  history: BrowserHistory,
  confirm: () => boolean,
  getBrowserEntry?: () => BrowserEntry | null | undefined,
  takeLastWrittenEntry?: () => BrowserEntry | undefined,
): BrowserHistory {
  let restoreKey: string | undefined;

  return {
    get action() {
      return history.action;
    },
    get location() {
      return history.location;
    },
    createHref: history.createHref,
    createURL: history.createURL,
    encodeLocation: history.encodeLocation,
    push: (to, state) => {
      if (!restoreKey && confirm()) history.push(to, state);
    },
    replace: (to, state) => {
      if (!restoreKey && confirm()) history.replace(to, state);
    },
    go: delta => {
      if (!restoreKey) history.go(delta);
    },
    listen: listener => {
      let committed = history.location;
      let committedEntry = getBrowserEntry?.();
      return history.listen(update => {
        const entry = getBrowserEntry?.();
        const previousEntry = takeLastWrittenEntry?.() ?? committedEntry;
        const key = entry?.key ?? update.location.key;
        if (restoreKey) {
          if (key === restoreKey) {
            restoreKey = undefined;
            committedEntry = entry;
          }
          return;
        }

        // Legacy pages can write history state without React Router's index.
        const delta =
          entry && previousEntry && entry.index >= 0 && previousEntry.index >= 0
            ? entry.index - previousEntry.index
            : update.delta;
        if (update.action === 'POP' && delta && !confirm()) {
          restoreKey = previousEntry?.key ?? committed.key;
          history.go(-delta);
          return;
        }
        committed = update.location;
        committedEntry = entry;
        listener(update);
      });
    },
  };
}

export function createNavigationHistory(confirm: () => boolean, browser = window): BrowserHistory {
  if (browser.navigation?.currentEntry) {
    return guardNavigationHistory(
      createBrowserHistory({ v5Compat: true, window: browser }),
      confirm,
      () => browser.navigation.currentEntry,
    );
  }

  const nativeHistory = browser.history;
  const readEntry = (): BrowserEntry | undefined => {
    const state: unknown = nativeHistory.state;
    if (!state || typeof state !== 'object' || !('idx' in state) || typeof state.idx !== 'number') return undefined;
    return { index: state.idx, key: String(state.idx) };
  };
  const pushState = nativeHistory.pushState.bind(nativeHistory);
  const replaceState = nativeHistory.replaceState.bind(nativeHistory);
  let lastWrittenEntry: BrowserEntry | undefined;

  // Raw history writes do not notify React Router. Record their index so both
  // the origin and destination of the next POP remain identifiable.
  function write(
    method: History['pushState'],
    offset: number,
    state: unknown,
    unused: string,
    url?: string | URL | null,
  ) {
    const index = (readEntry()?.index ?? 0) + offset;
    method({ ...(state && typeof state === 'object' ? state : {}), idx: index }, unused, url);
    lastWrittenEntry = { index, key: String(index) };
  }

  nativeHistory.pushState = (state, unused, url) => write(pushState, 1, state, unused, url);
  nativeHistory.replaceState = (state, unused, url) => write(replaceState, 0, state, unused, url);

  return guardNavigationHistory(createBrowserHistory({ v5Compat: true, window: browser }), confirm, readEntry, () => {
    const entry = lastWrittenEntry;
    lastWrittenEntry = undefined;
    return entry;
  });
}
