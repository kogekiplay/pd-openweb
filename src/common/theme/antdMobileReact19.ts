import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { unstableSetRender } from 'antd-mobile/cjs/utils/unstable-render.js';
import type { RenderType } from 'antd-mobile/cjs/utils/unstable-render.js';

const roots = new WeakMap<Element | DocumentFragment, { root: Root }>();

const renderWithRoot: RenderType = (node, container) => {
  const entry = { root: roots.get(container)?.root ?? createRoot(container) };
  roots.set(container, entry);
  entry.root.render(node);

  return async () => {
    // antd-mobile can close a popup from inside the same React commit.
    await Promise.resolve();
    // A later render may have reused this root while cleanup was pending.
    if (roots.get(container) !== entry) return;

    try {
      entry.root.unmount();
    } finally {
      roots.delete(container);
    }
  };
};

export function installAntdMobileReact19(): void {
  if (unstableSetRender() !== renderWithRoot) unstableSetRender(renderWithRoot);
}

installAntdMobileReact19();
