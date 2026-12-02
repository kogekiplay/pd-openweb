import type { SpecHarness } from '../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const React: typeof import('react') = require('react');
const ReactDOMServer: typeof import('react-dom/server') = require('react-dom/server');
const moment: typeof import('moment') = require('moment');
const harness: SpecHarness = require('../../../../scripts/spec-harness.ts');

const dir = __dirname;

interface WheelDatePickerExports {
  default: React.ComponentType<Record<string, unknown>>;
  DEFAULT_MIN_DATE: Date;
  DEFAULT_MAX_DATE: Date;
  toValidDate: (input: unknown) => Date | null;
  resolveSafeBounds: (min?: unknown, max?: unknown) => { min: Date; max: Date };
  clampDate: (date: Date, min: Date, max: Date) => Date;
  convertDate: (date: unknown, format: string) => string;
  nextYear: (now: unknown, index?: number) => Date;
  nextMonth: (now: unknown, index?: number) => Date;
  nextDate: (now: unknown, index?: number) => Date;
  nextHour: (now: unknown, index?: number) => Date;
  nextMinute: (now: unknown, index?: number) => Date;
  nextSecond: (now: unknown, index?: number) => Date;
  normalizeDateConfig: (config?: unknown) => Array<{
    key: string;
    type: string;
    format: string | ((date: Date) => string);
    caption: unknown;
    step: number;
  }>;
}

interface MobileDatePickerExports {
  default: React.ComponentType<Record<string, unknown>>;
  snapMinuteByStep: (nextDate: Date, prevDate: Date, minuteStep?: number) => Date;
}

// Provide global _l translation stub expected by ming-ui components
Object.assign(globalThis, {
  _l: (text: string) => text,
});

function loadModule<T>(filename: string, extraDeps: Record<string, unknown> = {}): T {
  const fullPath = path.join(dir, filename);
  const compiled = harness.transformFileSync(fullPath);
  assert.ok(compiled?.code, `Failed to transform ${filename}`);
  const mod: { exports: Record<string, unknown> } = { exports: {} };
  const localRequire = (request: string): unknown => {
    if (Object.prototype.hasOwnProperty.call(extraDeps, request)) {
      return extraDeps[request];
    }
    if (request === 'react') return React;
    if (request === 'react/jsx-runtime') return require('react/jsx-runtime');
    if (request === 'react-dom') return require('react-dom');
    if (request === 'moment') return moment;
    if (request.endsWith('.less') || request.endsWith('.css')) return {};
    if (request === './WheelDatePicker') return loadModule<WheelDatePickerExports>('WheelDatePicker.tsx', extraDeps);
    throw new Error(`Unexpected import "${request}" in ${filename}`);
  };
  new Function('module', 'exports', 'require', compiled.code)(mod, mod.exports, localRequire);
  return mod.exports as unknown as T;
}

function countOccurrences(html: string, pattern: RegExp): number {
  return (html.match(pattern) || []).length;
}

function extractMatches(html: string, pattern: RegExp): string[] {
  const results: string[] = [];
  for (const match of html.matchAll(pattern)) {
    if (match[1] !== undefined) results.push(match[1]);
  }
  return results;
}

function testSourceCompatibilityGuards() {
  const wheelSrc = fs.readFileSync(path.join(dir, 'WheelDatePicker.tsx'), 'utf8');
  const indexSrc = fs.readFileSync(path.join(dir, 'index.tsx'), 'utf8');

  for (const [name, src] of [
    ['WheelDatePicker.tsx', wheelSrc],
    ['index.tsx', indexSrc],
  ]) {
    assert.ok(!src.includes('react-mobile-datepicker'), `${name} must not import react-mobile-datepicker`);
    assert.ok(!/\bref\s*=\s*["']/.test(src), `${name} must not use string refs`);
    assert.ok(!/\bthis\.refs\b/.test(src), `${name} must not access this.refs`);
    assert.ok(!src.includes('unstable_renderSubtreeIntoContainer'), `${name} must not use removed ReactDOM API`);
    assert.ok(!src.includes('unmountComponentAtNode'), `${name} must not use removed ReactDOM API`);
    assert.ok(!/\.defaultProps\s*=/.test(src), `${name} must not use function component defaultProps`);
  }

  assert.ok(wheelSrc.includes('createPortal'), 'WheelDatePicker must use React 19 createPortal');
  assert.ok(wheelSrc.includes('passive: false'), 'WheelDatePicker must register passive: false touch listeners');
}

function testDateMathAndFormatting(wheel: WheelDatePickerExports, picker: MobileDatePickerExports) {
  // Invalid inputs never throw and return null
  assert.equal(wheel.toValidDate(undefined), null);
  assert.equal(wheel.toValidDate(null), null);
  assert.equal(wheel.toValidDate(''), null);
  assert.equal(wheel.toValidDate('   '), null);
  assert.equal(wheel.toValidDate('not-a-valid-date'), null);
  assert.equal(wheel.toValidDate(new Date(Number.NaN)), null);
  assert.equal(wheel.toValidDate(new Date(undefined as unknown as string)), null);
  assert.equal(wheel.toValidDate(moment('invalid-date-xyz')), null);

  // Valid inputs parse cleanly
  const fromDate = wheel.toValidDate(new Date(2026, 11, 2, 9, 30, 15));
  assert.ok(fromDate instanceof Date);
  assert.equal(wheel.convertDate(fromDate, 'YYYY-MM-DD hh:mm:ss'), '2026-12-02 09:30:15');
  assert.equal(wheel.convertDate(fromDate, 'YY/M/D H:m:s'), '26/12/2 9:30:15');
  assert.equal(wheel.convertDate(new Date(Number.NaN), 'YYYY-MM-DD'), '');

  const fromMoment = wheel.toValidDate(moment('2026-05-18 14:25:00', 'YYYY-MM-DD HH:mm:ss'));
  assert.ok(fromMoment instanceof Date);
  assert.equal(wheel.convertDate(fromMoment, 'YYYY-MM-DD hh:mm'), '2026-05-18 14:25');

  const fromString = wheel.toValidDate('2026-06-15');
  assert.ok(fromString instanceof Date);
  assert.equal(wheel.convertDate(fromString, 'YYYY-MM-DD'), '2026-06-15');

  // Month-end & leap-year clamping
  const jan31NonLeap = new Date(2025, 0, 31, 10, 20, 30);
  const febNonLeap = wheel.nextMonth(jan31NonLeap, 1);
  assert.equal(wheel.convertDate(febNonLeap, 'YYYY-MM-DD hh:mm:ss'), '2025-02-28 10:20:30');

  const decPrev = wheel.nextMonth(jan31NonLeap, -1);
  assert.equal(wheel.convertDate(decPrev, 'YYYY-MM-DD'), '2024-12-31');

  const jan31Leap = new Date(2024, 0, 31, 8, 0, 0);
  const febLeap = wheel.nextMonth(jan31Leap, 1);
  assert.equal(wheel.convertDate(febLeap, 'YYYY-MM-DD'), '2024-02-29');

  const feb29ToNextYear = wheel.nextYear(new Date(2024, 1, 29, 12, 0, 0), 1);
  assert.equal(wheel.convertDate(feb29ToNextYear, 'YYYY-MM-DD'), '2025-02-28');

  // Date/Hour/Minute/Second stepping
  assert.equal(wheel.convertDate(wheel.nextDate(new Date(2026, 0, 31), 1), 'YYYY-MM-DD'), '2026-02-01');
  assert.equal(wheel.convertDate(wheel.nextHour(new Date(2026, 0, 1, 23, 0, 0), 2), 'YYYY-MM-DD hh:mm'), '2026-01-02 01:00');
  assert.equal(wheel.convertDate(wheel.nextMinute(new Date(2026, 0, 1, 10, 55, 0), 10), 'hh:mm'), '11:05');
  assert.equal(wheel.convertDate(wheel.nextSecond(new Date(2026, 0, 1, 10, 0, 58), 5), 'hh:mm:ss'), '10:01:03');

  // Bounds resolution & clamping
  const fallbackBounds = wheel.resolveSafeBounds(new Date(Number.NaN), undefined);
  assert.equal(fallbackBounds.min.getFullYear(), 1900);
  assert.equal(fallbackBounds.max.getFullYear(), 2100);

  const reversedBounds = wheel.resolveSafeBounds(new Date(2026, 5, 20), new Date(2026, 5, 10));
  assert.equal(reversedBounds.min.getTime(), reversedBounds.max.getTime());

  const minBound = new Date(2026, 0, 10, 0, 0, 0);
  const maxBound = new Date(2026, 0, 20, 23, 59, 59);
  assert.equal(wheel.clampDate(new Date(2026, 0, 5), minBound, maxBound).getTime(), minBound.getTime());
  assert.equal(wheel.clampDate(new Date(2026, 0, 25), minBound, maxBound).getTime(), maxBound.getTime());
  const inRange = new Date(2026, 0, 15, 12, 0, 0);
  assert.equal(wheel.clampDate(inRange, minBound, maxBound).getTime(), inRange.getTime());

  // minuteStep snapping
  const base = new Date(2026, 0, 15, 10, 15, 0);
  const forwardOdd = new Date(2026, 0, 15, 10, 17, 0);
  assert.equal(wheel.convertDate(picker.snapMinuteByStep(forwardOdd, base, 15), 'hh:mm'), '10:30');

  const backwardOdd = new Date(2026, 0, 15, 10, 13, 0);
  assert.equal(wheel.convertDate(picker.snapMinuteByStep(backwardOdd, base, 15), 'hh:mm'), '10:00');

  const exactStep = new Date(2026, 0, 15, 10, 30, 0);
  assert.equal(wheel.convertDate(picker.snapMinuteByStep(exactStep, base, 15), 'hh:mm'), '10:30');
  assert.equal(wheel.convertDate(picker.snapMinuteByStep(forwardOdd, base, 1), 'hh:mm'), '10:17');
  assert.equal(wheel.convertDate(picker.snapMinuteByStep(forwardOdd, base, undefined), 'hh:mm'), '10:17');

  // normalizeDateConfig array & object forms
  const arrayNorm = wheel.normalizeDateConfig(['year', 'month', 'date']);
  assert.deepEqual(
    arrayNorm.map(item => item.type),
    ['Year', 'Month', 'Date'],
  );
  const timeNorm = wheel.normalizeDateConfig({
    hour: { format: 'hh', caption: '时', step: 1 },
    minute: { format: 'mm', caption: '分', step: 5 },
  });
  assert.deepEqual(
    timeNorm.map(item => [item.type, item.step, item.caption]),
    [
      ['Hour', 1, '时'],
      ['Minute', 5, '分'],
    ],
  );
}

function testRenderAllPrecisionsAndCustomTimeConfig(picker: MobileDatePickerExports) {
  const MobileDatePicker = picker.default;
  const fixedDate = new Date(2026, 11, 2, 14, 35, 45); // Wed 2026-12-02 14:35:45

  const precisionCases: Array<{ precision: string; captions: string[] }> = [
    { precision: 'year', captions: ['年'] },
    { precision: 'month', captions: ['年', '月'] },
    { precision: 'date', captions: ['年', '月', '日/周'] },
    { precision: 'hour', captions: ['年', '月', '日/周', '时'] },
    { precision: 'minite', captions: ['年', '月', '日/周', '时', '分'] },
    { precision: 'second', captions: ['年', '月', '日/周', '时', '分', '秒'] },
  ];

  for (const testCase of precisionCases) {
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(MobileDatePicker, {
        isOpen: true,
        customHeader: '报饭日期',
        precision: testCase.precision,
        value: '2026-12-02 14:35:45',
      }),
    );

    assert.ok(html.includes('datepicker-modal'), `${testCase.precision} should render modal`);
    assert.ok(html.includes('datepicker ios'), `${testCase.precision} should default to ios theme`);
    assert.ok(html.includes('报饭日期'), `${testCase.precision} should render custom header`);
    assert.ok(!html.includes('NaN'), `${testCase.precision} must never render NaN`);
    assert.equal(
      countOccurrences(html, /class="datepicker-col-1"/g),
      testCase.captions.length,
      `${testCase.precision} column count mismatch`,
    );
    assert.equal(
      countOccurrences(html, /data-wheel-index="/g),
      testCase.captions.length * 10,
      `${testCase.precision} must render 10 wheel rows per column`,
    );
    const captions = extractMatches(html, /<div class="datepicker-caption-item">([^<]*)<\/div>/g);
    assert.deepEqual(captions, testCase.captions, `${testCase.precision} captions mismatch`);

    if (testCase.captions.includes('日/周')) {
      // 2026-12-02 is Wednesday (三)
      assert.ok(html.includes('02 三'), `${testCase.precision} should render weekday label`);
    }
  }

  // Time widget custom dateConfig: { hour, minute }
  const timeHmHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(MobileDatePicker, {
      isOpen: true,
      customHeader: '预约时间',
      value: fixedDate,
      minuteStep: 5,
      dateConfig: {
        hour: { format: 'hh', caption: '时', step: 1 },
        minute: { format: 'mm', caption: '分', step: 5 },
      },
    }),
  );
  assert.equal(countOccurrences(timeHmHtml, /class="datepicker-col-1"/g), 2);
  assert.deepEqual(extractMatches(timeHmHtml, /<div class="datepicker-caption-item">([^<]*)<\/div>/g), ['时', '分']);
  assert.ok(timeHmHtml.includes('data-wheel-index="5">14</li>'));
  assert.ok(timeHmHtml.includes('data-wheel-index="5">35</li>'));
  assert.ok(timeHmHtml.includes('data-wheel-index="6">40</li>'), 'minuteStep=5 should advance next row by 5 minutes');

  // Time widget custom dateConfig: { hour, minute, second }
  const timeHmsHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(MobileDatePicker, {
      isOpen: true,
      customHeader: '精确时间',
      value: fixedDate,
      dateConfig: {
        hour: { format: 'hh', caption: '时', step: 1 },
        minute: { format: 'mm', caption: '分', step: 1 },
        second: { format: 'ss', caption: '秒', step: 1 },
      },
    }),
  );
  assert.equal(countOccurrences(timeHmsHtml, /class="datepicker-col-1"/g), 3);
  assert.deepEqual(extractMatches(timeHmsHtml, /<div class="datepicker-caption-item">([^<]*)<\/div>/g), [
    '时',
    '分',
    '秒',
  ]);
  assert.ok(timeHmsHtml.includes('data-wheel-index="5">45</li>'));
}

function testOpenPopupAndResilience(picker: MobileDatePickerExports) {
  const MobileDatePicker = picker.default;

  // isOpen=false renders nothing
  const closedHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(MobileDatePicker, {
      isOpen: false,
      precision: 'date',
      value: '2026-12-02',
    }),
  );
  assert.equal(closedHtml, '', 'isOpen=false in popup mode should render empty');

  // isPopup=false renders inline panel without modal backdrop even when isOpen=false
  const inlineHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(MobileDatePicker, {
      isPopup: false,
      isOpen: false,
      precision: 'date',
      value: '2026-12-02',
    }),
  );
  assert.ok(!inlineHtml.includes('datepicker-modal'), 'isPopup=false must not wrap in datepicker-modal');
  assert.ok(inlineHtml.includes('class="datepicker ios"'), 'isPopup=false must render datepicker panel');

  // Resilient handling of Invalid Date / null / undefined / empty string / invalid moment
  const edgeInputs: Array<{ label: string; props: Record<string, unknown> }> = [
    {
      label: 'MobileMyStatus Invalid Date bounds',
      props: {
        isOpen: true,
        precision: 'minite',
        value: new Date(2026, 11, 2, 10, 0, 0),
        min: new Date(undefined as unknown as string),
        max: new Date(undefined as unknown as string),
      },
    },
    {
      label: 'Null and empty string inputs',
      props: {
        isOpen: true,
        precision: 'date',
        value: '',
        min: null,
        max: '',
      },
    },
    {
      label: 'Invalid Date value and invalid moment bounds',
      props: {
        isOpen: true,
        precision: 'second',
        value: new Date('invalid'),
        min: moment('invalid'),
        max: moment('invalid'),
      },
    },
    {
      label: 'Out-of-range value clamped to min with disabled preceding rows',
      props: {
        isOpen: true,
        precision: 'date',
        value: '2026-01-01',
        min: new Date(2026, 5, 15, 0, 0, 0),
        max: new Date(2026, 5, 20, 23, 59, 59),
      },
    },
  ];

  for (const edge of edgeInputs) {
    const html = ReactDOMServer.renderToStaticMarkup(React.createElement(MobileDatePicker, edge.props));
    assert.ok(html.includes('datepicker-content'), `${edge.label} must render content`);
    assert.ok(!html.includes('NaN'), `${edge.label} must never output NaN`);
  }

  // Verify out-of-range clamping put 2026-06-15 in center and marked earlier dates disabled
  const clampedHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(MobileDatePicker, edgeInputs[3].props),
  );
  assert.ok(clampedHtml.includes('data-wheel-index="5">2026</li>'));
  assert.ok(clampedHtml.includes('data-wheel-index="5">06</li>'));
  assert.ok(clampedHtml.includes('data-wheel-index="5">15 '));
  assert.ok(clampedHtml.includes('class="disabled"'), 'rows outside [min, max] must have disabled class');

  // Clear button disabled state: disabled when value empty or Date.toString(), enabled when string value
  const emptyClearHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(MobileDatePicker, { isOpen: true, precision: 'date', value: '' }),
  );
  assert.ok(emptyClearHtml.includes('btnClear btnDisable'), 'empty value should disable clear button');

  const dateObjClearHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(MobileDatePicker, { isOpen: true, precision: 'date', value: new Date(2026, 11, 2) }),
  );
  assert.ok(dateObjClearHtml.includes('btnClear btnDisable'), 'default Date instance keeps legacy clearDisable rule');

  const stringClearHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(MobileDatePicker, { isOpen: true, precision: 'date', value: '2026-12-02' }),
  );
  assert.ok(!stringClearHtml.includes('btnDisable'), 'explicit formatted date string should enable clear button');
}

interface TreeNode {
  type?: unknown;
  props?: Record<string, unknown>;
}

function findInTree(node: unknown, predicate: (el: TreeNode) => boolean): TreeNode | null {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findInTree(item, predicate);
      if (found) return found;
    }
    return null;
  }
  const el = node as TreeNode;
  if (predicate(el)) return el;
  const children = el.props?.['children'];
  if (children !== undefined) {
    return findInTree(children, predicate);
  }
  return null;
}

function testCallbackContracts() {
  // Capture the rendered React element tree using a lightweight synchronous hook stub
  const stateSlots: unknown[] = [];
  let hookCursor = 0;

  const mockReact = {
    ...React,
    useState<T>(initial: T | (() => T)): [T, (next: T | ((prev: T) => T)) => void] {
      const idx = hookCursor++;
      if (!(idx in stateSlots)) {
        stateSlots[idx] = typeof initial === 'function' ? (initial as () => T)() : initial;
      }
      const setter = (next: T | ((prev: T) => T)) => {
        stateSlots[idx] = typeof next === 'function' ? (next as (prev: T) => T)(stateSlots[idx] as T) : next;
      };
      return [stateSlots[idx] as T, setter];
    },
    useMemo<T>(factory: () => T): T {
      return factory();
    },
    useCallback<T>(fn: T): T {
      return fn;
    },
    useRef<T>(initial: T) {
      return { current: initial };
    },
    useEffect() {
      // no-op for synchronous element-tree callback verification
    },
    useLayoutEffect() {
      // no-op
    },
  };

  const mockedPicker = loadModule<MobileDatePickerExports>('index.tsx', { react: mockReact });
  const MobileDatePickerFn = mockedPicker.default as unknown as (props: Record<string, unknown>) => TreeNode;

  const selectedDates: Date[] = [];
  const changedDates: Date[] = [];
  let cancelCount = 0;
  let closeCount = 0;

  const renderElement = (props: Record<string, unknown>) => {
    hookCursor = 0;
    const wheelElement = MobileDatePickerFn(props);
    const wheelFn = wheelElement.type as (p: Record<string, unknown>) => TreeNode;
    const modalElement = wheelFn(wheelElement.props || {});
    const panelElement = modalElement.props?.['children'] as TreeNode;
    const panelFn = panelElement.type as (p: Record<string, unknown>) => TreeNode;
    const panelTree = panelFn(panelElement.props || {});
    return { wheelElement, modalElement, panelTree };
  };

  const { wheelElement, modalElement, panelTree } = renderElement({
    isOpen: true,
    precision: 'minite',
    minuteStep: 15,
    customHeader: '报饭时间',
    value: '2026-12-02 10:15:00',
    onSelect: (date: Date) => selectedDates.push(date),
    onChange: (date: Date) => changedDates.push(date),
    onCancel: () => {
      cancelCount += 1;
    },
    onClose: () => {
      closeCount += 1;
    },
  });

  // 1. Confirm button triggers onSelect with a real valid Date instance
  const navbar = findInTree(panelTree, el => el.props?.['className'] === 'datepicker-navbar');
  assert.ok(navbar, 'datepicker-navbar should exist');
  const buttons = navbar.props?.['children'] as TreeNode[];
  assert.equal(buttons.length, 2);
  (buttons[0].props?.['onClick'] as () => void)();
  assert.equal(selectedDates.length, 1);
  assert.ok(selectedDates[0] instanceof Date, 'onSelect must pass a real Date instance');
  assert.ok(!Number.isNaN(selectedDates[0].getTime()), 'onSelect Date must be valid');
  assert.equal(moment(selectedDates[0]).format('YYYY-MM-DD HH:mm'), '2026-12-02 10:15');

  // 2. Cancel button triggers onClose
  (buttons[1].props?.['onClick'] as () => void)();
  assert.equal(closeCount, 1, 'footer cancel button should invoke onClose');

  // 3. Backdrop click triggers onClose only when target === currentTarget
  const backdropOnClick = modalElement.props?.['onClick'] as (e: { target: unknown; currentTarget: unknown }) => void;
  const backdropTarget = { tag: 'backdrop' };
  backdropOnClick({ target: { tag: 'inner' }, currentTarget: backdropTarget });
  assert.equal(closeCount, 1, 'clicking inner content must not trigger onClose');
  backdropOnClick({ target: backdropTarget, currentTarget: backdropTarget });
  assert.equal(closeCount, 2, 'clicking backdrop should trigger onClose');

  // 4. Header Clear button triggers onCancel when value is set
  const clearBtn = findInTree(
    wheelElement.props?.['customHeader'],
    el => typeof el.props?.['className'] === 'string' && el.props['className'].includes('btnClear'),
  );
  assert.ok(clearBtn, 'clear button should exist in customHeader');
  (clearBtn.props?.['onClick'] as () => void)();
  assert.equal(cancelCount, 1, 'enabled clear button should invoke onCancel');

  // 5. Wheel onChange snaps by minuteStep and fires caller onChange with valid Date
  const wheelOnChange = wheelElement.props?.['onChange'] as (date: Date) => void;
  wheelOnChange(new Date(2026, 11, 2, 10, 20, 0));
  assert.equal(changedDates.length, 1);
  assert.ok(changedDates[0] instanceof Date);
  assert.equal(moment(changedDates[0]).format('HH:mm'), '10:30');

  // 6. Header Clear button does NOT trigger onCancel when value is empty
  stateSlots.length = 0;
  let disabledCancelCount = 0;
  const emptyTree = renderElement({
    isOpen: true,
    precision: 'date',
    value: '',
    onCancel: () => {
      disabledCancelCount += 1;
    },
  });
  const disabledClearBtn = findInTree(
    emptyTree.wheelElement.props?.['customHeader'],
    el => typeof el.props?.['className'] === 'string' && el.props['className'].includes('btnClear'),
  );
  assert.ok(disabledClearBtn);
  (disabledClearBtn.props?.['onClick'] as () => void)();
  assert.equal(disabledCancelCount, 0, 'disabled clear button must not invoke onCancel');
}

function main() {
  testSourceCompatibilityGuards();

  const wheel = loadModule<WheelDatePickerExports>('WheelDatePicker.tsx');
  const picker = loadModule<MobileDatePickerExports>('index.tsx');

  testDateMathAndFormatting(wheel, picker);
  testRenderAllPrecisionsAndCustomTimeConfig(picker);
  testOpenPopupAndResilience(picker);
  testCallbackContracts();

  console.log(
    JSON.stringify({
      ok: true,
      suite: 'MobileDatePicker',
      reactVersion: React.version,
      checks: [
        'source-react19-guards',
        'date-math-and-clamping',
        'render-6-precisions-and-custom-time-config',
        'open-popup-and-invalid-input-resilience',
        'callbacks-onSelect-onClose-onCancel-onChange',
      ],
    }),
  );
}

main();
