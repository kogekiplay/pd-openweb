type SearchModule = typeof import('./index');
type SearchProps = Parameters<SearchModule['default']>[0];

type PendingSearch = {
  cancel: () => void;
};

let loaded: SearchModule | undefined;
let pending: PendingSearch | undefined;

export default function launchGlobalSearch(props: SearchProps = {}, action: 'open' | 'toggle' = 'open') {
  if (pending) {
    if (action === 'toggle') pending.cancel();
    return;
  }
  if (loaded) {
    (action === 'toggle' ? loaded.toggleGlobalSearch : loaded.default)(props);
    return;
  }

  const href = window.location.href;
  const handle = {
    cancel: () => {
      cleanup();
      if (typeof props['onClose'] === 'function') props['onClose']();
    },
  };
  const escape = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    handle.cancel();
  };
  const cleanup = () => {
    pending = undefined;
    window.removeEventListener('keydown', escape, true);
    window.removeEventListener('popstate', handle.cancel);
  };

  pending = handle;
  window.addEventListener('keydown', escape, true);
  window.addEventListener('popstate', handle.cancel);
  void import('./index').then(module => {
    loaded = module;
    if (pending !== handle) return;
    if (window.location.href !== href) {
      handle.cancel();
      return;
    }
    cleanup();
    (action === 'toggle' ? module.toggleGlobalSearch : module.default)(props);
  }, () => {
    if (pending !== handle) return;
    handle.cancel();
    alert(_l('加载失败，请重试'), 3);
  });
}
