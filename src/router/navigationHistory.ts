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
        const key = entry?.key ?? update.location.key;
        if (restoreKey) {
          if (key === restoreKey) restoreKey = undefined;
          return;
        }

        // Legacy pages can write history state without React Router's index.
        const delta =
          entry && committedEntry && entry.index >= 0 && committedEntry.index >= 0
            ? entry.index - committedEntry.index
            : update.delta;
        if (update.action === 'POP' && delta && !confirm()) {
          restoreKey = committedEntry?.key ?? committed.key;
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

export function createNavigationHistory(confirm: () => boolean): BrowserHistory {
  return guardNavigationHistory(createBrowserHistory({ v5Compat: true }), confirm, () => window.navigation?.currentEntry);
}
