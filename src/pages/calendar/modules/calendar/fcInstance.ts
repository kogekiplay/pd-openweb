import React from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import FullCalendar from '@fullcalendar/react';
import type { CalendarOptions } from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/react/daygrid';
import interactionPlugin from '@fullcalendar/react/interaction';
import listPlugin from '@fullcalendar/react/list';
import jaLocale from '@fullcalendar/react/locales/ja';
import msLocale from '@fullcalendar/react/locales/ms';
import thLocale from '@fullcalendar/react/locales/th';
import zhCnLocale from '@fullcalendar/react/locales/zh-cn';
import zhTwLocale from '@fullcalendar/react/locales/zh-tw';
import '@fullcalendar/react/skeleton.css';
import themePlugin from '@fullcalendar/react/themes/classic';
import '@fullcalendar/react/themes/classic/palette.css';
import '@fullcalendar/react/themes/classic/theme.css';
import timeGridPlugin from '@fullcalendar/react/timegrid';
import { FC_CLASS_COMPAT } from 'src/pages/worksheet/views/CalendarView/fcClassCompat';

/** 老代码里到处在用的视图名，与 v7 的对应关系 */
export const VIEW_V2_TO_V7: Record<string, string> = {
  agendaDay: 'timeGridDay',
  agendaWeek: 'timeGridWeek',
  month: 'dayGridMonth',
  list: 'listMonth',
};

export const VIEW_V7_TO_V2: Record<string, string> = Object.entries(VIEW_V2_TO_V7).reduce(
  (acc, [v2, v7]) => {
    acc[v7] = v2;
    return acc;
  },
  {} as Record<string, string>,
);

export function toV7View(name: string | null | undefined): string {
  if (!name) return 'timeGridDay';
  return VIEW_V2_TO_V7[name] || (VIEW_V7_TO_V2[name] ? name : 'timeGridDay');
}

export function toV2View(name: string | null | undefined): string {
  if (!name) return 'agendaDay';
  return VIEW_V7_TO_V2[name] || (VIEW_V2_TO_V7[name] ? name : 'agendaDay');
}

type FullCalendarHandle = NonNullable<React.ComponentRef<typeof FullCalendar>>;
type CalendarApi = ReturnType<FullCalendarHandle['getApi']>;

const LANG_TO_FC_LOCALE: Record<string, string> = {
  'zh-Hans': 'zh-cn',
  'zh-Hant': 'zh-tw',
};

let root: Root | null = null;
let mountSession = 0;
let calendarHandle: FullCalendarHandle | null = null;
let currentOptions: CalendarOptions | null = null;
let pendingView: string | null = null;
let pendingRefetch = false;
let listModeActive = false;
let listRefreshCallback: (() => void) | null = null;

function buildCalendarElement(
  options: CalendarOptions,
  handleRef: (instance: FullCalendarHandle | null) => void,
) {
  const locale =
    typeof options.locale === 'string' ? LANG_TO_FC_LOCALE[options.locale] || options.locale : options.locale;

  return React.createElement(FullCalendar, {
    ref: handleRef,
    ...FC_CLASS_COMPAT,
    plugins: [dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin, themePlugin],
    locales: [zhCnLocale, zhTwLocale, jaLocale, thLocale, msLocale],
    ...options,
    ...(locale === undefined ? {} : { locale }),
  });
}

function makeCallbackRef(session: number): (instance: FullCalendarHandle | null) => void {
  return (instance: FullCalendarHandle | null) => {
    // 防止旧 root 异步卸载时清掉新实例的句柄
    if (session !== mountSession) return;
    calendarHandle = instance;
    if (!instance) return;

    const api = instance.getApi();
    if (pendingView) {
      const targetView = pendingView;
      pendingView = null;
      api.changeView(targetView);
    }
    if (pendingRefetch) {
      pendingRefetch = false;
      api.refetchEvents();
    }
  };
}

/** 每次动态读取已提交实例的 CalendarApi，避免 React 19 异步提交前缓存 null */
export function getCalendar(): CalendarApi | null {
  return calendarHandle ? calendarHandle.getApi() : null;
}

/** 当前视图名（v2 命名）；处于独立列表模式时直接返回 'list' */
export function getViewName(): string {
  if (listModeActive) return 'list';
  const cal = getCalendar();
  return cal ? toV2View(cal.view.type) : '';
}

export function isListMode(): boolean {
  return listModeActive;
}

/** 切换独立列表模式并登记列表刷新回调，供详情编辑/新建/工具栏刷新统一调用 */
export function setListMode(active: boolean, onRefresh?: (() => void) | null): void {
  listModeActive = active;
  listRefreshCallback = active ? onRefresh || null : null;
}

export function createCalendarInstance(el: HTMLElement | null, options: CalendarOptions): void {
  destroyCalendar();
  if (!el) return;

  const session = ++mountSession;
  currentOptions = options;
  root = createRoot(el);
  root.render(buildCalendarElement(options, makeCallbackRef(session)));
}

/** 在不销毁当前实例与视图的前提下更新 FullCalendar 选项（如 firstDay / weekends） */
export function updateCalendarOptions(patch: Partial<CalendarOptions>): void {
  if (!root || !currentOptions) return;
  const mergedViews =
    currentOptions.views || patch.views
      ? {
          ...(currentOptions.views || {}),
          ...(patch.views || {}),
        }
      : undefined;
  currentOptions = {
    ...currentOptions,
    ...patch,
    ...(mergedViews ? { views: mergedViews } : {}),
  };
  const session = mountSession;
  root.render(buildCalendarElement(currentOptions, makeCallbackRef(session)));
}

export function destroyCalendar(): void {
  mountSession += 1;
  if (root) {
    root.unmount();
    root = null;
  }
  calendarHandle = null;
  currentOptions = null;
  pendingView = null;
  pendingRefetch = false;
}

export function refetchEvents(): void {
  if (listModeActive && listRefreshCallback) {
    listRefreshCallback();
    return;
  }
  const cal = getCalendar();
  if (cal) {
    cal.refetchEvents();
  } else if (root) {
    pendingRefetch = true;
  }
}

export function changeView(v2OrV7Name: string): void {
  const target = toV7View(v2OrV7Name);
  const cal = getCalendar();
  if (cal) {
    cal.changeView(target);
  } else if (root) {
    pendingView = target;
  }
}

export function getDate(): Date | null {
  const cal = getCalendar();
  return cal ? cal.getDate() : null;
}

export function renderCalendar(): void {
  // v7 通过 ResizeObserver 自行响应容器尺寸，保留空函数兼容既有调用点
}
