import { type ComponentType, createContext, useContext, useSyncExternalStore } from 'react';
import type { GunterScrollController } from './scrollState';

export const GunterScrollContext = createContext<GunterScrollController | null>(null);

export function withGunterScroll(Component: ComponentType<any>, { nested = false, requireChart = false } = {}) {
  return function GunterScrollConsumer(props: { gunterView?: object; [key: string]: unknown }) {
    const controller = useContext(GunterScrollContext);
    if (!controller) throw new Error('Missing Gantt scroll controller');
    const scrolls = useSyncExternalStore(controller.subscribe, controller.getSnapshot);
    if (requireChart && !scrolls.chartScroll) return null;
    return nested ? (
      <Component {...props} scrollController={controller} gunterView={{ ...props.gunterView, ...scrolls }} />
    ) : (
      <Component {...props} scrollController={controller} {...scrolls} />
    );
  };
}
