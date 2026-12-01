import { createContext } from 'react';
import type { ReactNode } from 'react';
import type { ThemeConfig } from 'antd';
import { defaultAntdThemeResolver } from './antdThemeResolver';

export interface StandaloneRootAdapter {
  resolveAntdTheme: (seed?: string | null) => ThemeConfig;
  wrapStandaloneTree?: (children: ReactNode, seed?: string | null) => ReactNode;
  isActive?: () => boolean;
}

export const StandaloneCssVarsContext = createContext<Record<string, string> | null>(null);

let registeredAdapter: StandaloneRootAdapter | null = null;
const accountContextListeners = new Set<() => void>();

export function registerStandaloneRootAdapter(adapter: StandaloneRootAdapter | null): () => void {
  registeredAdapter = adapter;
  return () => {
    if (registeredAdapter === adapter) registeredAdapter = null;
  };
}

export function resolveStandaloneAntdTheme(seed?: string | null): ThemeConfig {
  const adapter = registeredAdapter;
  return adapter && (!adapter.isActive || adapter.isActive())
    ? adapter.resolveAntdTheme(seed)
    : defaultAntdThemeResolver(seed);
}

export function hasStandaloneRootWrapper(): boolean {
  const adapter = registeredAdapter;
  return Boolean(adapter?.wrapStandaloneTree && (!adapter.isActive || adapter.isActive()));
}

export function wrapStandaloneRootTree(children: ReactNode, seed?: string | null): ReactNode {
  const adapter = registeredAdapter;
  return adapter?.wrapStandaloneTree && (!adapter.isActive || adapter.isActive())
    ? adapter.wrapStandaloneTree(children, seed)
    : children;
}

export function subscribeThemeAccountContext(listener: () => void): () => void {
  accountContextListeners.add(listener);
  return () => {
    accountContextListeners.delete(listener);
  };
}

export function notifyThemeAccountContextChanged(): void {
  for (const listener of [...accountContextListeners]) listener();
}
