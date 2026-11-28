import { useLayoutEffect } from 'react';

const blockers = new Set<() => string>();

export function confirmNavigation(): boolean {
  for (const getMessage of blockers) {
    const message = getMessage();
    if (message) return window.confirm(message);
  }
  return true;
}

export default function NavigationPrompt({ when, message }: { when: boolean; message: string }) {
  useLayoutEffect(() => {
    if (!when) return undefined;

    const getMessage = () => message;
    blockers.add(getMessage);

    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      // 现代浏览器会忽略自定义文案、只显示自己的通用提示，设 returnValue 仍是触发它的必要条件
      e.returnValue = message;

      return message;
    };

    window.addEventListener('beforeunload', onBeforeUnload);

    return () => {
      blockers.delete(getMessage);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [when, message]);

  return null;
}
