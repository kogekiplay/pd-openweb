import { createElement, useMemo, useSyncExternalStore } from 'react';
import type { PropsWithChildren, ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import type { ThemeConfig } from 'antd';
import AntdConfigProvider from '../providers/theme/AntdConfigProvider';
import { getThemeSnapshot, subscribeThemeSnapshot } from './applyThemeVars';
import { buildThemeVars, PLATFORM_PRIMARY } from './palette';
import { getStandaloneRootWrapper, StandaloneCssVarsContext } from './standaloneRootHost';

type StandaloneRootOptions = { seed?: string | null } | { theme: ThemeConfig };
type StandaloneWrapper = NonNullable<ReturnType<typeof getStandaloneRootWrapper>>;
const getMode = () => getThemeSnapshot().mode;
const getSeed = () => getThemeSnapshot().rawSeed;

function LiveAdapterTree({ children, wrap }: PropsWithChildren<{ wrap: StandaloneWrapper }>) {
  return wrap(children, useSyncExternalStore(subscribeThemeSnapshot, getSeed, getSeed));
}

function ClassicSnapshotTree({ children, seed }: PropsWithChildren<{ seed: string | null }>) {
  const mode = useSyncExternalStore(subscribeThemeSnapshot, getMode, getMode);
  const lockedSeed = seed || PLATFORM_PRIMARY;
  const vars = useMemo(() => buildThemeVars(lockedSeed, mode), [lockedSeed, mode]);
  return createElement(
    AntdConfigProvider,
    { seed: lockedSeed },
    createElement(StandaloneCssVarsContext, { value: vars }, children),
  );
}

export function StandaloneRootHost({
  children,
  options = {},
}: PropsWithChildren<{ options?: StandaloneRootOptions }>) {
  // Measurements use a fixed theme for the lifetime of the temporary root.
  if ('theme' in options) return createElement(AntdConfigProvider, { theme: options.theme }, children);

  const wrap = getStandaloneRootWrapper();
  const { seed } = options;
  if (wrap) return seed === undefined ? createElement(LiveAdapterTree, { wrap }, children) : wrap(children, seed);
  return seed === undefined
    ? createElement(AntdConfigProvider, null, children)
    : createElement(ClassicSnapshotTree, { seed }, children);
}

export default function createRootWithAntdConfig(
  container: Parameters<typeof createRoot>[0],
  options: StandaloneRootOptions = {},
) {
  const root = createRoot(container);
  return {
    render(children: ReactNode) {
      root.render(createElement(StandaloneRootHost, { options }, children));
    },
    unmount() {
      root.unmount();
    },
  };
}
