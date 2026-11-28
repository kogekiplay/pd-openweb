const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { transformFileSync } = require('../../../../../scripts/spec-harness.ts');

interface MockCalendarApi {
  view: { type: string };
  refetchEvents: () => void;
  changeView: (v: string) => void;
  getDate: () => Date;
}

interface MockRoot {
  renders: Array<{ props: Record<string, unknown> }>;
  unmounted: boolean;
  render: (el: { props: Record<string, unknown> }) => void;
  unmount: () => void;
}

function loadFcInstance() {
  const roots: MockRoot[] = [];
  const mod: { exports: Record<string, unknown> } = { exports: {} };
  const transformed = transformFileSync(path.join(__dirname, 'fcInstance.ts'), {
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(transformed && typeof transformed.code === 'string');

  const localRequire = (req: string): unknown => {
    if (req === 'react') {
      return {
        default: {
          createElement: (_type: unknown, props: Record<string, unknown>) => ({ props }),
        },
        createElement: (_type: unknown, props: Record<string, unknown>) => ({ props }),
      };
    }
    if (req === 'react-dom/client') {
      return {
        createRoot: () => {
          const mockRoot: MockRoot = {
            renders: [],
            unmounted: false,
            render(el) {
              mockRoot.renders.push(el);
            },
            unmount() {
              mockRoot.unmounted = true;
            },
          };
          roots.push(mockRoot);
          return mockRoot;
        },
      };
    }
    if (req === '@fullcalendar/react' || req.startsWith('@fullcalendar/react/')) {
      return { default: {} };
    }
    if (req === 'src/pages/worksheet/views/CalendarView/fcClassCompat') {
      return { FC_CLASS_COMPAT: {} };
    }
    return require(req);
  };

  // eslint-disable-next-line no-new-func
  new Function('module', 'exports', 'require', transformed.code)(mod, mod.exports, localRequire);
  return { api: mod.exports, roots };
}

const { api, roots } = loadFcInstance();

const createCalendarInstance = api['createCalendarInstance'] as (el: unknown, opts: Record<string, unknown>) => void;
const updateCalendarOptions = api['updateCalendarOptions'] as (patch: Record<string, unknown>) => void;
const destroyCalendar = api['destroyCalendar'] as () => void;
const getCalendar = api['getCalendar'] as () => MockCalendarApi | null;
const getViewName = api['getViewName'] as () => string;
const getDate = api['getDate'] as () => Date | null;
const refetchEvents = api['refetchEvents'] as () => void;
const changeView = api['changeView'] as (name: string) => void;
const setListMode = api['setListMode'] as (active: boolean, onRefresh?: () => void) => void;

// 1. React 19 async commit: right after createCalendarInstance, ref has not attached yet
createCalendarInstance({}, { initialView: 'timeGridWeek', firstDay: 0 });
assert.equal(roots.length, 1);
assert.equal(getCalendar(), null, 'Before React commit, getCalendar returns null rather than caching stale value');

// Queue commands before commit — they must flush once callback ref fires
changeView('month');
refetchEvents();

let refetchCount = 0;
let currentView = 'timeGridWeek';
const fixedDate = new Date('2026-11-18T00:00:00Z');
const fakeApi1: MockCalendarApi = {
  view: {
    get type() {
      return currentView;
    },
  },
  refetchEvents: () => {
    refetchCount += 1;
  },
  changeView: (v: string) => {
    currentView = v;
  },
  getDate: () => fixedDate,
};

const firstRender = roots[0]?.renders[0];
assert.ok(firstRender);
const refCallback1 = firstRender.props['ref'] as (inst: { getApi: () => MockCalendarApi } | null) => void;
assert.equal(typeof refCallback1, 'function');

// Simulate React 19 committing FullCalendar instance
refCallback1({ getApi: () => fakeApi1 });

assert.equal(getCalendar(), fakeApi1, 'After commit, getCalendar dynamically resolves live CalendarApi');
assert.equal(currentView, 'dayGridMonth', 'Pending changeView flushed on commit');
assert.equal(refetchCount, 1, 'Pending refetchEvents flushed on commit');
assert.equal(getViewName(), 'month');
assert.equal(getDate(), fixedDate);

// Subsequent manual refetch works
refetchEvents();
assert.equal(refetchCount, 2);

// 2. Updating options (firstDay / weekends) re-renders on the same root without destroying it
updateCalendarOptions({ firstDay: 1, views: { timeGridWeek: { weekends: false } } });
assert.equal(roots.length, 1);
const secondRender = roots[0]?.renders[1];
assert.ok(secondRender);
assert.equal(secondRender.props['firstDay'], 1);
assert.deepEqual(
  (secondRender.props['views'] as Record<string, Record<string, unknown>>)['timeGridWeek'],
  { weekends: false },
);

// 3. List mode routes refetchEvents() and getViewName() to independent list handler
let listRefreshes = 0;
setListMode(true, () => {
  listRefreshes += 1;
});
assert.equal(getViewName(), 'list');
refetchEvents();
assert.equal(listRefreshes, 1);
assert.equal(refetchCount, 2, 'Grid refetchEvents is not called while in independent list mode');
setListMode(false);
assert.equal(getViewName(), 'month');

// 4. Stale unmount callback from old root must not clobber a newly created instance
createCalendarInstance({}, { initialView: 'timeGridDay' });
assert.equal(roots.length, 2);
assert.equal(roots[0]?.unmounted, true);
const newRender = roots[1]?.renders[0];
assert.ok(newRender);
const refCallback2 = newRender.props['ref'] as (inst: { getApi: () => MockCalendarApi } | null) => void;
const fakeApi2: MockCalendarApi = {
  view: { type: 'timeGridDay' },
  refetchEvents: () => {},
  changeView: () => {},
  getDate: () => fixedDate,
};
refCallback2({ getApi: () => fakeApi2 });
// Delayed cleanup from old root
refCallback1(null);
assert.equal(getCalendar(), fakeApi2, 'Old session ref cleanup must not wipe out new session handle');

destroyCalendar();
assert.equal(getCalendar(), null);

console.log('fcInstance spec passed');
