import { useEffect, useSyncExternalStore } from 'react';
import type { ComponentType, ReactNode } from 'react';

type LoadState<P> = { status: 'idle' | 'loading' | 'failed' } | { status: 'ready'; Component: ComponentType<P> };

type Options<P> = {
  placeholder?: (props: P) => ReactNode;
  dismiss?: (props: P) => void;
  showFallback?: (props: P) => boolean;
};

/** Share one in-flight import and let mounted consumers retry a failed chunk. */
export default function retryableComponent<P extends object>(
  load: () => Promise<{ default: ComponentType<P> }>,
  { placeholder, dismiss, showFallback }: Options<P> = {},
): ((props: P) => ReactNode) & { readonly preload: () => void } {
  let state: LoadState<P> = { status: 'idle' };
  const listeners = new Set<() => void>();
  const snapshot = () => state;
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };
  const publish = (next: LoadState<P>) => {
    state = next;
    listeners.forEach(listener => listener());
  };
  const start = () => {
    if (state.status === 'loading' || state.status === 'ready') return;
    publish({ status: 'loading' });
    Promise.resolve()
      .then(load)
      .then(
        ({ default: Component }) => publish({ status: 'ready', Component }),
        () => publish({ status: 'failed' }),
      );
  };

  function RetryableComponent(props: P) {
    const current = useSyncExternalStore(subscribe, snapshot, snapshot);
    useEffect(start, []);
    if (current.status === 'ready') return <current.Component {...props} />;
    if (showFallback && !showFallback(props)) return null;
    if (current.status !== 'failed') return placeholder?.(props) ?? null;
    return (
      <div role="alert">
        <button type="button" onClick={start}>
          {_l('加载失败，点击重试')}
        </button>
        {dismiss && (
          <button type="button" onClick={() => dismiss(props)}>
            {_l('关闭')}
          </button>
        )}
      </div>
    );
  }

  RetryableComponent.preload = start;
  return RetryableComponent;
}
