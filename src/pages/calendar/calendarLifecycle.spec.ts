import type { SpecHarness } from '../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const harness: SpecHarness = require('../../../scripts/spec-harness.ts');
const moment: typeof import('moment') = require('moment');

interface ComponentLifecycle {
  componentDidMount(): void;
  componentWillUnmount(): void;
}

test('calendar route releases the clock, document listeners and delegated calendar handlers on every unmount', async () => {
  const browser = new Window({ url: 'https://calendar.example.test/home' });
  const { document } = browser;
  Object.assign(globalThis, { document, window: browser });
  const $ = require('jquery') as {
    (node: unknown): { on(event: string, callback: () => void): void; trigger(event: string): void };
    _data(node: unknown, name: string): Record<string, unknown[]> | undefined;
  };
  document.body.innerHTML = '<div id="container"><div id="calendar"></div><div id="calendarList"></div></div>';
  const container = document.getElementById('container')!;
  const listeners = (node: unknown, event: string) => $._data(node, 'events')?.[event]?.length ?? 0;
  let otherClicks = 0;
  $(document).on('click.outsideCalendar', () => { otherClicks++; });

  let nextClock = 0;
  const clocks = new Map<number, () => void>();
  const clearedClocks: number[] = [];
  let clockReads = 0;
  let fullCalendarMounts = 0;
  let fullCalendarUnmounts = 0;
  const globals = {
    $, window: browser, document,
    md: { global: { Account: { accountId: 'self' } } },
    _l: (text: string) => text,
    getCookie: () => 'en',
    safeLocalStorageSetItem: (key: string, value: string) => browser.localStorage.setItem(key, value),
    setInterval(callback: () => void, delay: number) {
      assert.equal(delay, 6000);
      clocks.set(++nextClock, callback);
      return nextClock;
    },
    clearInterval(id: number) {
      clearedClocks.push(id);
      clocks.delete(id);
    },
  };
  const comm = {
    settings: { date: '', otherUsers: [] as string[] },
    getQueryString: () => '',
    getUserAllCalCategories: () => {},
    doT: { template: () => () => '' },
  };
  const fullCalendar = {
    createCalendarInstance: () => { fullCalendarMounts++; },
    destroyCalendar: () => { fullCalendarUnmounts++; },
    setListMode: () => {},
    toV7View: (view: string) => view,
  };
  const imports: Record<string, unknown> = {
    moment: (...args: Parameters<typeof moment>) => { clockReads++; return moment(...args); },
    'src/api/calendar': { getUserInvitedCalendarsCount: async () => ({ code: 0 }) },
    '../comm/comm': comm,
    './fcInstance': fullCalendar,
    './modules/calendar/fcInstance': fullCalendar,
    './calendarPreferences': { loadCalendarSettings: () => ({ weekDays: 7, firstDay: 0 }) },
    './eventMutation': require('./modules/calendar/eventMutation.ts'),
    '../comm/calendarBoundary': require('./modules/comm/calendarBoundary.ts'),
  };
  function load(filename: string) {
    const compiled = harness.transformFileSync(path.join(__dirname, filename));
    assert.ok(compiled?.code);
    const module = { exports: {} };
    new Function('module', 'exports', 'require', ...Object.keys(globals), compiled.code)(
      module, module.exports,
      (name: string) => imports[name] ?? (['react', 'react/jsx-runtime', 'react-dom/client', 'lodash'].includes(name) ? require(name) : {}),
      ...Object.values(globals),
    );
    return module.exports;
  }

  try {
    const calendar = load('modules/calendar/calendar.ts') as { default: { init(): () => void } };
    imports['../calendar/calendar'] = calendar.default;
    const toolbar = load('modules/toolbar/toolbar.tsx') as { default: unknown };
    imports['./modules/toolbar/toolbar'] = toolbar.default;
    const { default: CalendarRoute } = load('index.tsx') as { default: new (props: object) => ComponentLifecycle };
    for (let mount = 0; mount < 3; mount++) {
      const route = new CalendarRoute({});
      route.componentDidMount();
      assert.equal(clocks.size, 1);
      assert.equal(listeners(document, 'click'), 3, 'toolbar, calendar and unrelated listener');
      assert.ok(listeners(container, 'mousemove'));
      const beforeTick = clockReads;
      for (const tick of clocks.values()) tick();
      assert.equal(clockReads, beforeTick + 1);
      route.componentWillUnmount();
      assert.equal(clocks.size, 0);
      assert.equal(listeners(document, 'click'), 1, 'unrelated listener survives');
      assert.equal(listeners(container, 'mousemove'), 0);
      for (const tick of clocks.values()) tick();
      assert.equal(clockReads, beforeTick + 1);
    }
    $(document).trigger('click');
    assert.equal(otherClicks, 1);
    assert.equal(fullCalendarMounts, 3);
    assert.equal(fullCalendarUnmounts, 3);
    assert.deepEqual(clearedClocks, [1, 2, 3]);
    const dispose = calendar.default.init();
    dispose();
    dispose();
    assert.deepEqual(clearedClocks, [1, 2, 3, 4]);
    assert.equal(listeners(document, 'click'), 1);
  } finally {
    await browser.happyDOM.close();
  }
});
