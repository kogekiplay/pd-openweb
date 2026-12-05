import type { AppDispatch } from 'src/redux/types';
import type GunterScroll from './components/GunterScroll';

type Scrolls = { chartScroll: GunterScroll | null; groupingScroll: GunterScroll | null };
type Slot = keyof Scrolls;

export function createGunterScrollController() {
  const listeners = new Set<() => void>();
  let scrolls: Scrolls = { chartScroll: null, groupingScroll: null };
  let syncing = false;
  const set = (slot: Slot, scroll: GunterScroll | null) => {
    scrolls = { ...scrolls, [slot]: scroll };
    listeners.forEach(listener => listener());
  };
  return {
    root: null as HTMLDivElement | null,
    chartScrollLocked: false,
    groupingScrollLocked: false,
    recordDragging: false,
    zoomReady: true,
    getSnapshot: () => scrolls,
    syncVertical(source: Slot) {
      const fromChart = source === 'chartScroll';
      const targetLocked = fromChart ? this.groupingScrollLocked : this.chartScrollLocked;
      const origin = scrolls[source];
      const target = fromChart ? scrolls.groupingScroll : scrolls.chartScroll;
      if (syncing || targetLocked || !origin || !target) return;
      syncing = true;
      try {
        target.scrollTo(target.x, origin.y);
        target._execEvent('scroll');
      } finally {
        syncing = false;
      }
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    install(slot: Slot, scroll: GunterScroll) {
      set(slot, scroll);
      return () => {
        if (scrolls[slot] === scroll) set(slot, null);
      };
    },
  };
}

export type GunterScrollController = ReturnType<typeof createGunterScrollController>;

// Thunks called outside the Gantt tree use the active instance for that Redux store and view.
const controllers = new WeakMap<AppDispatch, Map<string, GunterScrollController[]>>();

export function registerGunterScroll(dispatch: AppDispatch, key: string, controller: GunterScrollController) {
  let storeControllers = controllers.get(dispatch);
  if (!storeControllers) {
    storeControllers = new Map();
    controllers.set(dispatch, storeControllers);
  }
  const instances = storeControllers.get(key) || [];
  storeControllers.set(key, instances);
  instances.push(controller);
  return () => {
    const index = instances.indexOf(controller);
    if (index >= 0) instances.splice(index, 1);
    if (!instances.length && storeControllers.get(key) === instances) storeControllers.delete(key);
  };
}

export function getGunterScroll(dispatch: AppDispatch, key: string) {
  const instances = controllers.get(dispatch)?.get(key);
  return instances && instances.length ? instances[instances.length - 1] : undefined;
}
