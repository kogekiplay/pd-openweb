const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path = require('node:path');
const { transformFileSync } = require('../../../../scripts/spec-harness.ts');
interface Tree {
  type: unknown;
  props: Record<string, unknown>;
}
function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object';
}
function isTree(value: unknown): value is Tree {
  return isRecord(value) && 'type' in value && isRecord(value['props']);
}
function trees(value: unknown): Tree[] {
  if (Array.isArray(value)) return value.flatMap(trees);
  if (!isTree(value)) return [];
  return [value, ...trees(value.props['children'])];
}
function callable(value: unknown): (...args: unknown[]) => unknown {
  if (typeof value !== 'function') throw new TypeError('Expected actual source callback');
  return (...args) => Reflect.apply(value, undefined, args);
}
const effects: Array<() => unknown> = [],
  refs: Array<{ current: unknown }> = [],
  timers: Array<() => void> = [],
  trace: unknown[] = [];
let handle: Record<string, unknown> = {},
  sizeVersion = 0;
let persistentHooks:
  | {
      refs: typeof refs;
      effectDeps: Array<readonly unknown[] | undefined>;
      memos: Array<{ value: unknown; deps: readonly unknown[] } | undefined>;
    }
  | undefined;
let refIndex = 0;
let effectIndex = 0;
let memoIndex = 0;
function scheduleEffect(callback: () => unknown, deps?: readonly unknown[]) {
  if (persistentHooks) {
    const index = effectIndex++;
    const previous = persistentHooks.effectDeps[index];
    persistentHooks.effectDeps[index] = deps;
    if (deps && previous?.length === deps.length && deps.every((value, i) => Object.is(value, previous[i]))) return;
  }
  effects.push(callback);
}
const React = {
  Fragment: 'Fragment',
  useRef(initial: unknown) {
    const reference = persistentHooks
      ? (persistentHooks.refs[refIndex++] ??= { current: initial })
      : { current: initial };
    refs.push(reference);
    return reference;
  },
  useState(initial: unknown) {
    return [
      initial,
      (next: unknown) => {
        if (typeof next === 'function') sizeVersion = next(sizeVersion);
      },
    ];
  },
  useMemo(callback: () => unknown, deps: readonly unknown[]) {
    if (!persistentHooks) return callback();
    const index = memoIndex++;
    const previous = persistentHooks.memos[index];
    if (previous?.deps.length === deps.length && deps.every((value, i) => Object.is(value, previous.deps[i]))) {
      return previous.value;
    }
    const value = callback();
    persistentHooks.memos[index] = { value, deps };
    return value;
  },
  useCallback(callback: unknown, deps: readonly unknown[]) {
    return React.useMemo(() => callback, deps);
  },
  useEffect: scheduleEffect,
  useLayoutEffect: scheduleEffect,
  useImperativeHandle(_ref: unknown, factory: () => Record<string, unknown>) {
    handle = factory();
  },
};
const jsx = (type: unknown, props: Record<string, unknown>): Tree => ({ type, props });
class ElementFixture {
  scrollLeft = 0;
  clientWidth = 100;
  scrollWidth = 300;
  topWrites = 0;
  private top = 0;
  scrollLimit = Infinity;
  get scrollTop() {
    return this.top;
  }
  set scrollTop(top: number) {
    this.topWrites++;
    this.top = Math.max(0, Math.min(top, this.scrollLimit));
  }
  clientHeight = 100;
  scrollHeight = 300;
  closest() {
    return null;
  }
}
class Viewport extends ElementFixture {
  addEventListener(name: string, callback: unknown) {
    trace.push(['listen', name, callback]);
  }
  removeEventListener(name: string, callback: unknown) {
    trace.push(['remove', name, callback]);
  }
}
const x = new Viewport(),
  y = new Viewport();
const root = {
  querySelector(selector: string) {
    return selector.includes('.scroll-x') ? x : y;
  },
  addEventListener(name: string, callback: unknown, options: unknown) {
    trace.push(['listen', name, callback, options]);
  },
  removeEventListener(name: string, callback: unknown) {
    trace.push(['remove', name, callback]);
  },
};
const hammerInstances: Array<{ callbacks: Map<string, unknown> }> = [];
class HammerFixture {
  static TouchInput = 'Touch';
  static DIRECTION_HORIZONTAL = 6;
  static DIRECTION_ALL = 30;
  callbacks = new Map<string, unknown>();
  constructor(element: unknown, options: unknown) {
    trace.push(['hammer', element, options]);
    hammerInstances.push(this);
  }
  get(name: string) {
    return { set: (options: unknown) => trace.push(['hammerSet', name, options]) };
  }
  on(name: string, callback: unknown) {
    this.callbacks.set(name, callback);
  }
  off(name: string, callback: unknown) {
    assert.equal(this.callbacks.get(name), callback);
    this.callbacks.delete(name);
  }
  destroy() {
    trace.push('destroyHammer');
  }
}
const windowFixture: Record<string, unknown> = { isWindows: false };
const cache = new Map<string, unknown>();
function load(file: string): Record<string, unknown> {
  const full = path.join(__dirname, file);
  const cached = cache.get(full);
  if (isRecord(cached)) return cached;
  const moduleLike: { exports: unknown } = { exports: {} };
  const code = transformFileSync(full, { plugins: ['@babel/plugin-transform-modules-commonjs'] }).code;
  new Function(
    'require',
    'module',
    'exports',
    'window',
    'document',
    'Element',
    'setTimeout',
    'requestAnimationFrame',
    'cancelAnimationFrame',
    code,
  )(
    (name: string) => {
      if (name === 'react') return React;
      if (name === 'react/jsx-runtime') return { jsx, jsxs: jsx };
      if (name === 'react-window') return { Grid: 'WindowGrid' };
      if (name === 'src/utils/typedStyled' || name === 'styled-components')
        return { __esModule: true, default: { div: () => 'Con' } };
      if (name === 'hammerjs') return { __esModule: true, default: HammerFixture };
      if (name === 'overlayscrollbars')
        return { OverlayScrollbars: () => ({ update: (force: boolean) => trace.push(['update', force]) }) };
      if (name === 'src/utils/common') return { getScrollBarWidth: () => 11 };
      if (name === 'ming-ui' || name === 'ming-ui/components/ScrollView')
        return { ScrollView: 'ScrollView', default: 'ScrollView' };
      if (name === './Grid') return { __esModule: true, default: 'Grid' };
      if (name === './ScrollBar') return { __esModule: true, default: 'ScrollBar' };
      if (name === '../Skeleton') return { __esModule: true, default: 'Skeleton' };
      if (name === './useRefCache') return load('useRefCache.ts');
      if (name === './scrollAnchor') return require('./scrollAnchor.ts');
      if (name === './rowMeasurement') return require('./rowMeasurement.ts');
      if (name === '../gridCellStyle') return load('../gridCellStyle.ts');
      if (name.endsWith('.less')) return {};
      return require(name);
    },
    moduleLike,
    moduleLike.exports,
    windowFixture,
    { body: { style: {} } },
    ElementFixture,
    (callback: () => void) => {
      timers.push(callback);
      return timers.length;
    },
    (callback: () => void) => {
      timers.push(callback);
      return timers.length;
    },
    () => {},
  );
  assert.ok(isRecord(moduleLike.exports));
  cache.set(full, moduleLike.exports);
  return moduleLike.exports;
}
const fixed = callable(load('index.tsx')['default']);
const Grid = callable(load('Grid.tsx')['default']);
const ScrollBar = callable(load('ScrollBar.tsx')['default']);
const Cell = (props: Record<string, unknown>) => jsx('Cell', props);
const data = { rows: ['First', 'Second'], opaque: { preserved: true } };
const props = {
  width: 500,
  height: 300,
  rowCount: 20,
  columnCount: 6,
  leftFixedCount: 1,
  rightFixedCount: 1,
  showHead: true,
  showFoot: true,
  getColumnWidth: () => 150,
  rowHeight: 34,
  barWidth: 11,
  Cell,
  tableData: data,
  renderEmpty: (args: unknown) => jsx('Empty', { args }),
};
function frame(patch: Record<string, unknown> = {}, gridElements?: Map<unknown, Viewport>) {
  effects.length = refs.length = timers.length = 0;
  refIndex = effectIndex = memoIndex = 0;
  const tree = fixed({ ...props, ...patch, ref: { current: null } });
  const nodes = trees(tree);
  const grids = nodes.filter(node => node.type === 'Grid');
  const dom = refs[0];
  assert.ok(dom);
  dom.current = root;
  for (const grid of grids) {
    const id = grid.props['id'];
    const element = gridElements?.get(id) ?? new Viewport();
    gridElements?.set(id, element);
    callable(grid.props['setRef'])({ element });
  }
  for (const scroll of nodes.filter(node => node.type === 'ScrollBar'))
    callable(scroll.props['setRef'])(scroll.props['type'] === 'x' ? x : y);
  return { tree, nodes, grids, dom, handle: { ...handle }, effectCallbacks: effects.slice() };
}
const frame1 = frame();
assert.deepEqual(
  frame1.grids.map(grid => grid.props['id']),
  [
    'top-left',
    'top-center',
    'top-right',
    'main-left',
    'main-center',
    'main-right',
    'bottom-left',
    'bottom-center',
    'bottom-right',
  ],
);
for (const grid of frame1.grids) {
  refs.length = 0;
  const output = Grid(grid.props);
  const windowGrid = trees(output).find(node => node.type === 'WindowGrid');
  assert.ok(windowGrid);
  assert.equal(windowGrid.props['overscanCount'], 10);
  const cellProps = windowGrid.props['cellProps'];
  assert.ok(isRecord(cellProps));
  const cellData = cellProps['data'];
  assert.ok(isRecord(cellData));
  assert.equal(cellData['rows'], data.rows);
  assert.equal(cellData['opaque'], data.opaque);
  const position = cellData['grid'];
  assert.ok(isRecord(position));
  for (const key of [
    'id',
    'tableColumnCount',
    'leftFixed',
    'rightFixed',
    'topFixed',
    'bottomFixed',
    'rightFixedCount',
    'leftFixedCount',
  ])
    assert.ok(key in position);
  const normalized = callable(windowGrid.props['cellComponent'])({
    ...cellProps,
    columnIndex: 0,
    rowIndex: 0,
    ariaAttributes: { role: 'gridcell' },
    style: { left: 0, transform: 'translate(20px, 34px)', width: 150, height: 34 },
  });
  assert.ok(isTree(normalized));
  assert.ok(!('ariaAttributes' in normalized.props));
  assert.deepEqual(normalized.props['style'], { left: 20, top: 34, width: 150, height: 34 });
  assert.equal(normalized.props['data'], cellData);
  const width = callable(windowGrid.props['columnWidth']);
  assert.equal(width(0), 150);
  const api = { element: new Viewport() };
  callable(windowGrid.props['gridRef'])(api);
}
assert.equal(
  Grid({
    ...frame1.grids[0]?.props,
    width: 0,
    leftFixedCount: 0,
    rightFixedCount: 0,
    id: 'main-center',
    columnCount: 0,
  }),
  undefined,
);
callable(frame1.handle['forceUpdate'])();
assert.equal(sizeVersion, 1);
callable(frame1.handle['setScroll'])(70, 80);
assert.equal(x.scrollLeft, 70);
assert.equal(y.scrollTop, 80);
assert.equal(windowFixture['cache'], undefined, 'Grid cache must stay local to the table');
const cache1 = frame1.grids[0]?.props['cache'];
assert.ok(isRecord(cache1));
callable(frame1.handle['setScrollX'])(130);
assert.equal(x.scrollLeft, 70, 'Grid-only setScrollX never writes slider viewport');
for (const name of ['top-center', 'main-center', 'bottom-center']) {
  const entry: unknown = cache1[name];
  assert.ok(isRecord(entry));
  const element = entry['element'];
  assert.ok(element instanceof Viewport);
  assert.equal(element.scrollLeft, 130);
}
const vertical = frame1.nodes.find(node => node.type === 'ScrollBar' && node.props['type'] === 'y');
assert.ok(vertical);
callable(vertical.props['setScrollY'])(-10);
for (const name of ['main-left', 'main-center', 'main-right']) {
  const entry: unknown = cache1[name];
  assert.ok(isRecord(entry));
  const element = entry['element'];
  assert.ok(element instanceof Viewport);
  assert.equal(element.scrollTop, 0);
}
const scrollTrace: unknown[] = [];
const scroll = ScrollBar({
  type: 'x',
  barWidth: 11,
  onScroll: (instance: unknown) => scrollTrace.push(instance),
  setScrollX: (left: unknown) => scrollTrace.push(left),
  setRef: () => {},
});
assert.ok(isTree(scroll));
assert.equal(scroll.type, 'ScrollView');
const scrollXOptions = scroll.props['options'];
assert.ok(isRecord(scrollXOptions));
assert.ok(isRecord(scrollXOptions['scrollbars']));
assert.equal(scrollXOptions['scrollbars']['autoHide'], 'never');
const scrollXAgain = ScrollBar({ type: 'x', barWidth: 11, setRef: () => {} });
const scrollY = ScrollBar({ type: 'y', barWidth: 11, setRef: () => {} });
assert.ok(isTree(scrollXAgain));
assert.ok(isTree(scrollY));
assert.equal(scrollY.type, 'ScrollView');
const scrollYOptions = scrollY.props['options'];
assert.ok(isRecord(scrollYOptions));
assert.ok(isRecord(scrollYOptions['scrollbars']));
assert.equal(scrollYOptions['scrollbars']['autoHide'], 'never');
assert.equal(
  scrollXAgain.props['options'],
  scrollXOptions,
  'ScrollBar options reference must stay stable across renders',
);
assert.equal(scrollYOptions, scrollXOptions, 'Horizontal and vertical ScrollBar must reuse the same options object');
const instance = {
  elements() {
    assert.equal(this, instance);
    return { scrollOffsetElement: x };
  },
};
callable(scroll.props['customScroll'])(instance);
assert.deepEqual(scrollTrace, [instance, 70]);
const cleanups = frame1.effectCallbacks.map(callback => callback()).filter(value => typeof value === 'function');
timers.splice(0).forEach(callback => callback());
assert.equal(hammerInstances.length, 1);
const hammer = hammerInstances[0];
assert.ok(hammer);
callable(hammer.callbacks.get('panmove'))({ deltaX: 5, deltaY: 30 });
assert.equal(y.scrollTop, 50);
callable(hammer.callbacks.get('panend'))();
cleanups.forEach(callback => callable(callback)());
assert.ok(trace.includes('destroyHammer'));
const empty = frame({ rowCount: 0 });
assert.deepEqual(
  empty.grids.map(grid => grid.props['id']),
  ['top-left', 'top-center', 'top-right'],
);
assert.ok(empty.nodes.some(node => node.type === 'Empty'));
const loading = frame({ loading: true });
assert.deepEqual(
  loading.grids.map(grid => grid.props['id']),
  ['top-left', 'top-center', 'top-right'],
);
assert.ok(loading.nodes.some(node => node.type === 'Skeleton'));
const mask = frame({ showLoadingMask: true, loadingMaskChildren: 'Blocked' });
assert.ok(mask.nodes.some(node => node.props['children'] === 'Blocked'));
const reversed = frame({ tableData: { rows: data.rows.slice().reverse() } });
const sorted = reversed.grids.find(grid => grid.props['id'] === 'main-center');
assert.ok(sorted);
assert.ok(isRecord(sorted.props['tableData']));
assert.deepEqual(sorted.props['tableData']['rows'], ['Second', 'First']);
assert.deepEqual(data.rows, ['First', 'Second']);
const withoutData = frame({ tableData: undefined });
assert.ok(
  withoutData.grids.every(
    grid => isRecord(grid.props['tableData']) && Object.keys(grid.props['tableData']).length === 0,
  ),
);
const hook = callable(load('useRefCache.ts')['useRefCache']);
const pair = hook({ value: 1, optional: 'yes' });
assert.ok(Array.isArray(pair));
const current = pair[0];
assert.ok(isRecord(current));
callable(pair[1])('value', 2);
assert.equal(current['value'], 2);
callable(pair[1])('optional', undefined);
assert.ok(!('optional' in current));

persistentHooks = { refs: [], effectDeps: [], memos: [] };
const gridElements = new Map<unknown, Viewport>();
let measureCache: unknown;
const densityViewportHeight = 440;
function measure(
  rowHeight: number,
  columnHeadHeight: number,
  columnWidth: number,
  rowCount = 10_000,
  lateGridMax?: number,
) {
  const mounted = frame(
    {
      height: densityViewportHeight,
      rowCount,
      rowHeight,
      columnHeadHeight,
      getColumnWidth: () => columnWidth,
    },
    gridElements,
  );
  const scrollbar = mounted.nodes.find(node => node.type === 'ScrollBar' && node.props['type'] === 'y');
  assert.ok(isRecord(scrollbar?.props['style']));
  assert.ok(isRecord(scrollbar.props['contentStyle']));
  assert.equal(scrollbar.props['style']['top'], columnHeadHeight);
  assert.equal(scrollbar.props['style']['bottom'], 28);
  assert.equal(scrollbar.props['contentStyle']['height'], rowCount * rowHeight + 10);
  y.scrollHeight = rowCount * rowHeight + 10;
  y.clientHeight = densityViewportHeight - columnHeadHeight - 28 - 1;
  y.scrollLimit = y.scrollHeight - y.clientHeight;
  // The browser clamps the viewport before layout effects when the spacer shrinks.
  y.scrollTop = Math.min(y.scrollTop, y.scrollLimit);
  for (const [id, element] of gridElements) {
    if (typeof id === 'string' && id.startsWith('main-')) {
      element.scrollLimit = lateGridMax ?? y.scrollLimit;
      element.scrollTop = Math.min(element.scrollTop, element.scrollLimit);
    }
  }
  mounted.effectCallbacks.forEach(callback => callback());
  measureCache = mounted.grids[0]?.props['cache'];
  return mounted;
}
function scrollTable(mounted: ReturnType<typeof measure>, top: number, left = 70) {
  const vertical = mounted.nodes.find(node => node.type === 'ScrollBar' && node.props['type'] === 'y');
  const horizontal = mounted.nodes.find(node => node.type === 'ScrollBar' && node.props['type'] === 'x');
  assert.ok(vertical && horizontal && mounted.grids.length === 9);
  y.scrollTop = top;
  x.scrollLeft = left;
  callable(vertical.props['setScrollY'])(y.scrollTop);
  callable(horizontal.props['setScrollX'])(left);
}
function assertSynced(top: number, left = 70) {
  assert.equal(y.scrollTop, top);
  const tableCache = measureCache;
  assert.ok(isRecord(tableCache));
  assert.equal(tableCache['top'], top);
  for (const name of ['main-left', 'main-center', 'main-right']) {
    assert.equal(gridElements.get(name)?.scrollTop, top, name);
  }
  assert.equal(x.scrollLeft, left);
  assert.equal(tableCache['left'], left);
  for (const name of ['top-center', 'main-center', 'bottom-center']) {
    assert.equal(gridElements.get(name)?.scrollLeft, left, name);
  }
}
const initial = measure(34, 34, 150);
const targetRow = 5000;
scrollTable(initial, targetRow * 34 + 17);
const initialVersion = sizeVersion;
for (const [height, headHeight, columnWidth, offset, version] of [
  [44, 40, 160, 22, initialVersion + 1],
  [38, 36, 160, 19, initialVersion + 2],
  [32, 32, 160, 16, initialVersion + 3],
  [34, 34, 160, 17, initialVersion + 4],
  [34, 38, 160, 17, initialVersion + 5],
]) {
  measure(height, headHeight, columnWidth);
  measure(height, headHeight, columnWidth); // Commit the remeasure.
  const top = targetRow * height + offset;
  assert.equal(sizeVersion, version, 'A dimension change remeasures all grids once, even with a width change');
  assert.equal(Math.floor(y.scrollTop / height), targetRow);
  assertSynced(top);
}
measure(34, 38, 160, 10_001);
assert.equal(sizeVersion, initialVersion + 5, 'Appending data leaves dimensions and measurement version alone');

let mounted = measure(44, 40, 160);
measure(44, 40, 160);
scrollTable(mounted, y.scrollLimit);
const bottomVersion = sizeVersion;
measure(32, 32, 160);
mounted = measure(32, 32, 160);
assertSynced(319631);
assert.equal(y.scrollLimit - y.scrollTop, 0, '44 → 32 stays at the actual DOM bottom');
assert.equal(sizeVersion, bottomVersion + 1);

scrollTable(mounted, y.scrollLimit);
measure(44, 40, 160, 10_000, 319631);
assert.equal(gridElements.get('main-center')?.scrollTop, 319631, 'The first grid commit still clamps at the old max');
measure(44, 40, 160);
assertSynced(439639);
assert.equal(y.scrollLimit - y.scrollTop, 0, '32 → 44 stays at the actual DOM bottom after the remeasure commit');
assert.equal(sizeVersion, bottomVersion + 2);

scrollTable(measure(44, 40, 160), 9000 * 44 + 22);
measure(32, 32, 160);
measure(32, 32, 160);
assertSynced(9000 * 32 + 16);
assert.equal(sizeVersion, bottomVersion + 3, 'Clamping mid-table during shrink still uses the prior row anchor');
persistentHooks = undefined;
console.log(
  'PASS FixedTable nine grids: 10,000 rows, bottom gaps 0/0px, three-density row 5000 anchor and one remeasure per switch',
);

// Dispatch through the listener registered by the layout effect, without flushing DOM scroll events.
trace.length = 0;
gridElements.clear();
persistentHooks = { refs: [], effectDeps: [], memos: [] };
Object.assign(y, { scrollHeight: 300, clientHeight: 100, scrollLimit: Infinity, scrollTop: 0 });
x.scrollLeft = 0;
const subList = frame({ isSubList: true }, gridElements);
measureCache = subList.grids[0]?.props['cache'];
const subCleanups = subList.effectCallbacks.map(callback => callback()).filter(value => typeof value === 'function');
const listener = trace.find(entry => Array.isArray(entry) && entry[0] === 'listen' && entry[1] === 'wheel');
assert.ok(Array.isArray(listener));
assert.deepEqual(listener[3], { passive: false });
const wheel = callable(listener[2]);
function dispatchWheel(deltaY: number, consumed = true, deltaX = 0, shiftKey = false) {
  const calls: string[] = [];
  wheel({
    target: y,
    deltaX,
    deltaY,
    shiftKey,
    preventDefault: () => calls.push('prevent'),
    stopPropagation: () => calls.push('stop'),
  });
  assert.deepEqual(calls, consumed ? ['prevent', 'stop'] : []);
}

// A native scroll has already moved the viewport beyond the cached position.
scrollTable(subList, 0);
callable(subList.handle['setScroll'])(undefined, 40);
dispatchWheel(25);
assertSynced(65);
dispatchWheel(35);
assertSynced(100);
x.scrollLeft = 60;
dispatchWheel(0, true, 40);
assertSynced(100, 100);
const gridWrites = () => ['main-left', 'main-center', 'main-right'].map(name => gridElements.get(name)?.topWrites);
const writes = gridWrites();
const subVertical = subList.nodes.find(node => node.type === 'ScrollBar' && node.props['type'] === 'y');
assert.ok(subVertical);
const scrollView = ScrollBar(subVertical.props);
assert.ok(isTree(scrollView));
callable(scrollView.props['customScroll'])({ elements: () => ({ scrollOffsetElement: y }) });
assert.deepEqual(gridWrites(), writes, 'A delayed customScroll must not rewrite synchronized grids');

const hammerCount = hammerInstances.length;
frame({ isSubList: true }, gridElements).effectCallbacks.forEach(callback => callback());
assert.equal(hammerInstances.length, hammerCount, 'Changed offsets must not remount Hammer');
assert.equal(trace.filter(entry => Array.isArray(entry) && entry[0] === 'listen').length, 1);

dispatchWheel(150);
assertSynced(200, 100);
const bottomWrites = y.topWrites;
dispatchWheel(1, false);
assert.equal(y.topWrites, bottomWrites, 'Pass through before writing at the bottom');
dispatchWheel(-250);
assertSynced(0, 100);
const topWrites = y.topWrites;
dispatchWheel(-1, false);
assert.equal(y.topWrites, topWrites, 'Pass through before writing at the top');

y.scrollLimit = 85; // The DOM may apply a smaller offset than the one requested.
dispatchWheel(100);
assertSynced(85, 100);
windowFixture['isWindows'] = true;
dispatchWheel(125, true, 0, true);
windowFixture['isWindows'] = false;
assertSynced(85, 200);
const pan = hammerInstances.at(-1);
assert.ok(pan);
callable(pan.callbacks.get('panmove'))({ deltaX: 0, deltaY: 30 });
assertSynced(55, 200);
callable(pan.callbacks.get('panend'))();
callable(pan.callbacks.get('panmove'))({ deltaX: 40, deltaY: 0 });
assertSynced(55, 160);
subCleanups.forEach(callback => callable(callback)());
assert.ok(
  trace.some(
    entry => Array.isArray(entry) && entry[0] === 'remove' && entry[1] === 'wheel' && entry[2] === listener[2],
  ),
);
console.log(
  'PASS FixedTable immediate wheel and pan synchronization, sublist boundaries and delayed scroll deduplication',
);

let rowHeightReads = 0;
const getRowHeight = (index: number) => {
  rowHeightReads++;
  return index % 2 === 0 ? 32 : 34;
};
persistentHooks = { refs: [], effectDeps: [], memos: [] };
frame({ rowCount: 10_000, getRowHeight, width: 500 });
assert.equal(rowHeightReads, 10_000);
frame({ rowCount: 10_000, getRowHeight, width: 480, sheetColumnWidths: { title: 260 } });
assert.equal(rowHeightReads, 10_000, 'Changing column widths must not rescan variable row heights');
frame({ rowCount: 10_001, getRowHeight, width: 480 });
assert.equal(rowHeightReads, 20_001, 'Changing row count must remeasure variable heights');
