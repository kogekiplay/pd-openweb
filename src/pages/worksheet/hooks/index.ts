import { useEffect, useRef } from 'react';

/** global hooks */

export function useRefStore<T extends object = object>(initialValue: T = {} as T) {
  const cache = useRef(initialValue);

  function set(key: string | number | Record<string, unknown>, value?: unknown, reset?: boolean) {
    if (!key) {
      console.error('need a key');
      return;
    }

    const store: Record<string, unknown> = cache.current as Record<string, unknown>;
    if (typeof key === 'object') {
      if (reset) {
        for (let k in store) {
          if (k) {
            delete store[k];
          }
        }
      }

      for (let k in key) {
        if (k) {
          store[k] = key[k];
        }
      }
    } else {
      if (typeof value === 'undefined') {
        delete store[key];
      } else {
        store[key] = value;
      }
    }
  }

  return [cache.current, set] as const;
}

export function usePasteText(onPaste: (text: string) => void = () => {}, ...args: unknown[]) {
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const text = e.clipboardData!.getData('text');
      onPaste(text);
    };

    document.addEventListener('paste', handlePaste);
    return () => {
      document.removeEventListener('paste', handlePaste);
    };
  }, [...args]);
}
