import { useState } from 'react';
import type { ComponentType, ReactNode } from 'react';
import retryableComponent from 'src/utils/retryableComponent';

export default function loadOnOpen<P extends object>(
  load: () => Promise<{ default: ComponentType<P> }>,
  isOpen: (props: P) => boolean,
  placeholder?: () => ReactNode,
) {
  const Component = retryableComponent(load, {
    showFallback: isOpen,
    ...(placeholder ? { placeholder } : {}),
  });

  return function LoadOnOpen(props: P) {
    const open = isOpen(props);
    const [opened, setOpened] = useState(open);
    if (open && !opened) setOpened(true);
    return open || opened ? <Component {...props} /> : null;
  };
}
