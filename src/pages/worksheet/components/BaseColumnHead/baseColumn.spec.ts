import type { ReactElement, ReactNode } from 'react';
import type { SpecHarness } from '../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const { execFileSync }: typeof import('node:child_process') = require('node:child_process');
const React: typeof import('react') = require('react');
const ReactDOM: typeof import('react-dom/server') = require('react-dom/server');
const harness: SpecHarness = require('../../../../../scripts/spec-harness.ts');
const root = path.resolve(__dirname, '../../../../..');
const directory = 'src/pages/worksheet/components/BaseColumnHead';
const beforeRevision = process.env['BASE_COLUMN_BEFORE_REV'];
const menuBeforeRevision = process.env['COLUMN_MENU_BEFORE_REV'];
function object(value: unknown): value is Record<PropertyKey, unknown> {
  return value !== null && (typeof value === 'object' || typeof value === 'function');
}
function read(value: unknown, key: PropertyKey): unknown {
  if (!object(value)) throw new TypeError('Invalid fixture receiver');
  return Reflect.get(value, key);
}
function invoke(value: unknown, key: PropertyKey, args: unknown[] = []): unknown {
  const fn = read(value, key);
  if (typeof fn !== 'function') throw new TypeError('Invalid fixture method');
  return Reflect.apply(fn, value, args);
}
function renderable(value: unknown): ReactNode {
  if (value === null) return null;
  if (value === undefined) return undefined;
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint')
    return value;
  if (React.isValidElement(value)) return value;
  if (Array.isArray(value)) return value.map(renderable);
  throw new TypeError('Invalid render node');
}
function walk(value: unknown): Array<ReactElement<Record<string, unknown>>> {
  if (Array.isArray(value)) return value.flatMap(walk);
  if (!React.isValidElement<Record<string, unknown>>(value)) return [];
  return [value, ...walk(value.props['children']), ...walk(value.props['popup'])];
}
function elementProps(value: unknown): Record<string, unknown> {
  if (!React.isValidElement<Record<string, unknown>>(value)) throw new TypeError('Missing actual React element');
  return value.props;
}
class NativeParent {
  className = 'sheetViewTable id-table-id';
  scrollLeft = 0;
  getBoundingClientRect() {
    return { left: 10 };
  }
  querySelector() {
    return this;
  }
}
class HtmlNode {
  style: Record<string, string | number> = {};
  children: HtmlNode[] = [];
  get firstElementChild() {
    return this.children[0] ?? null;
  }
  offsetWidth = 0;
  innerText = '';
  parentElement: { closest: () => NativeParent } | null = null;
  listeners = new Map<string, unknown>();
  removed = false;
  addEventListener(name: string, handler: unknown) {
    this.listeners.set(name, handler);
  }
  removeEventListener(name: string, handler: unknown) {
    if (this.listeners.get(name) === handler) this.listeners.delete(name);
  }
  appendChild(node: HtmlNode) {
    this.children.push(node);
    return node;
  }
  remove() {
    this.removed = true;
  }
}
const body = new HtmlNode();
Object.assign(globalThis, {
  HTMLElement: HtmlNode,
  document: { body, querySelector: () => null, createElement: () => new HtmlNode() },
  window: { dragclicktimer: undefined, isFirefox: false, shareState: {}, isPublicApp: false },
  _l: (key: string) => key,
  $: (node: unknown) => ({
    parents: () => {
      const parent = read(node, 'parentElement');
      return parent ? [invoke(parent, 'closest')] : [];
    },
    find: () => [node],
  }),
});
function fixture(old = false, revision = beforeRevision) {
  const events: unknown[][] = [];
  const copied: unknown[] = [];
  const timers: Array<() => void> = [];
  const draws: Record<string, unknown>[] = [];
  const measurementRoots: Array<{ node: HtmlNode; theme: unknown; unmounts: number }> = [];
  const measurementTheme = { token: { colorPrimary: '#e91e63' } };
  const createMeasurementRoot = (node: HtmlNode, options?: unknown) => {
    const root = { node, theme: options && read(options, 'theme'), unmounts: 0 };
    measurementRoots.push(root);
    return {
      render: (element: unknown) => {
        const props = elementProps(element);
        draws.push(props);
        const row = read(props, 'row');
        const child = new HtmlNode();
        child.offsetWidth = Number(read(row, 'measurement') || 0);
        node.children = [child];
      },
      unmount: () => {
        assert.equal(node.removed, false, 'Unmount the measurement root before removing its container');
        root.unmounts++;
      },
    };
  };
  const shell = (name: string) => (props: Record<string, unknown>) =>
    React.createElement('div', { 'data-fixture': name }, renderable(props['children']));
  const Trigger = shell('Trigger'),
    Menu = shell('Menu'),
    MenuItem = shell('MenuItem'),
    Tooltip = shell('Tooltip'),
    Cell = shell('Cell');
  const cache = new Map<string, unknown>();
  function load(file: string): unknown {
    file = harness.resolveSpecTarget(path.resolve(root, file));
    file = path.relative(root, file);
    if (cache.has(file)) return cache.get(file);
    const source =
      old && revision
        ? execFileSync('git', ['show', revision + ':' + file], { cwd: root, encoding: 'utf8' })
        : fs.readFileSync(path.join(root, file), 'utf8');
    const output: { exports: unknown } = { exports: {} };
    const compiled = harness.transformSync(source, {
      filename: path.join(root, file),
      presets: [['@babel/preset-env', { targets: { chrome: '103' } }]],
      comments: false,
    });
    if (!compiled?.code) throw new TypeError('Missing actual Babel output');
    new Function('module', 'exports', 'require', 'setTimeout', 'clearTimeout', compiled.code)(
      output,
      output.exports,
      (name: string): unknown => {
        if (name.endsWith('.less')) return {};
        if (name === 'react') return React;
        if (name === 'react-redux') return { connect: () => (component: unknown) => component };
        if (name === 'redux') return { bindActionCreators: (actions: unknown) => actions };
        if (name === 'react/jsx-runtime') return require(name);
        if (name === 'react-dom') return { flushSync: (fn: () => void) => fn() };
        if (name === 'react-dom/client') return { createRoot: createMeasurementRoot };
        if (name === 'src/common/theme/createRootWithAntdConfig') return createMeasurementRoot;
        if (name === 'src/common/theme/applyThemeVars') return { currentThemeSeed: () => '#e91e63' };
        if (name === 'src/common/theme/standaloneRootHost')
          return {
            resolveStandaloneAntdTheme: (seed: string) => {
              assert.equal(seed, measurementTheme.token.colorPrimary);
              return measurementTheme;
            },
          };
        if (['lodash', 'prop-types', 'classnames'].includes(name) || name.startsWith('@babel/runtime/'))
          return require(name);
        if (name === 'copy-to-clipboard')
          return (text: unknown) => {
            copied.push(text);
            return true;
          };
        if (name === '@rc-component/trigger') return { __esModule: true, default: Trigger };
        if (name === 'styled-components' || name === 'src/utils/typedStyled')
          return { __esModule: true, default: { div: () => shell('RowHeadColumn') } };
        if (name === 'ming-ui/antd-components') return { Tooltip };
        if (name === 'ming-ui')
          return { Menu, MenuItem, Tooltip, Icon: shell('Icon'), Input: shell('Input'), Dialog: { confirm: () => {} } };
        if (name.startsWith('ming-ui/components/'))
          return {
            __esModule: true,
            default: name.endsWith('/MenuItem')
              ? MenuItem
              : name.endsWith('/Menu')
                ? Menu
                : name.endsWith('/Tooltip')
                  ? Tooltip
                  : shell(name),
          };
        if (name === 'worksheet/components/CellControls') return { __esModule: true, default: Cell };
        if (name === 'worksheet/components/BaseColumnHead')
          return { __esModule: true, default: shell('BaseColumnHead') };
        if (name === 'worksheet/components/BaseColumnHead/getTableColumnWidth')
          return { __esModule: true, default: () => 100 };
        if (name === 'worksheet/common/Sheet/SheetContext')
          return { __esModule: true, default: React.createContext({}) };
        if (name === 'worksheet/common/WorkSheetFilter/enum')
          return { CONTROL_FILTER_WHITELIST: { text: { keys: [2] } } };
        if (name.endsWith('/WorkSheetFilter/filterControlEvents'))
          return { publishFilterControl: (...args: unknown[]) => events.push(args) };
        if (name.endsWith('/WorkSheetFilter/filterPanelBoundary')) return { headerContext: (value: unknown) => value };
        if (name === 'worksheet/constants/enum')
          return { CONTROL_EDITABLE_WHITELIST: [2], WORKSHEET_ALLOW_SET_ALIGN_CONTROLS: [2] };
        if (name === 'worksheet/redux/actions/sheetview')
          return {
            clearHiddenColumn() {},
            frozenColumn() {},
            hideColumn() {},
            saveColumnStylesToLocal() {},
            sortByControl() {},
            updateColumnStyles() {},
          };
        if (name.endsWith('/widgetConfig/config/widget') || name.endsWith('/widgetConfig/config/widget.js'))
          return {
            SYS: [],
            WIDGETS_TO_API_TYPE_ENUM: { ATTACHMENT: 14, FLAT_MENU: 11, DROP_DOWN: 9, MULTI_SELECT: 10 },
          };
        if (name === 'src/pages/worksheet/common/ViewConfig/components/BatchSet') return { showTypeData: [] };
        if (name === 'src/pages/worksheet/common/ViewConfig/config.js') return { COVER_DISPLAY_FILL: [] };
        if (name === 'worksheet/common/WorkSheetFilter/util')
          return { redefineComplexControl: (control: unknown) => control };
        if (name === 'src/pages/widgetConfig/util') return { isOtherShowFeild: () => false };
        if (name === 'src/utils/common')
          return { emitter: { emit: (...args: unknown[]) => events.push(args) }, saveLRUWorksheetConfig: () => {} };
        if (name === 'src/utils/control')
          return {
            fieldCanSort: () => true,
            controlBatchCanEdit: () => true,
            getSortData: () => [
              { value: 1, text: 'descending' },
              { value: 2, text: 'ascending' },
            ],
            controlState: () => ({ editable: true }),
            controlIsNumber: () => false,
            checkIsTextControl: () => false,
          };
        if (name.startsWith('.'))
          return load(path.relative(root, path.resolve(path.dirname(path.join(root, file)), name)));
        throw new Error('Unexpected base-column fixture dependency ' + name);
      },
      (fn: () => void) => {
        timers.push(fn);
        return timers.length;
      },
      () => {},
    );
    cache.set(file, output.exports);
    return output.exports;
  }
  const source = load(directory + '/BaseColumnHead.tsx'),
    Klass = read(source, 'default');
  function create(props: Record<string, unknown>) {
    if (typeof Klass !== 'function') throw new TypeError('Missing actual class');
    const result: unknown = Reflect.construct(Klass, [props]);
    if (!object(result)) throw new TypeError('Missing instance');
    result['setState'] = (update: unknown) => {
      const state = read(result, 'state');
      if (!object(state) || !object(update)) throw new TypeError('Invalid state');
      Object.assign(state, update);
    };
    return result;
  }
  return { create, load, Trigger, MenuItem, events, copied, timers, draws, measurementRoots, measurementTheme };
}
function exercise(old = false) {
  const f = fixture(old),
    observations: unknown[] = [];
  for (const isAsc of [undefined, false, true])
    for (const disabled of [false, true])
      for (const width of [60, 200, '240']) {
        const sorts: unknown[] = [];
        const p = {
          control: { controlId: 'field', controlName: 'Field', type: 2, required: true, desc: 'Description' },
          style: { width, height: 34 },
          className: 'headAlignCenter',
          isAsc,
          disabled,
          showDropdown: true,
          showRequired: true,
          changeSort: (value: unknown) => sorts.push(value),
          updateSheetColumnWidths: () => {},
        };
        const instance = f.create(p),
          tree = invoke(instance, 'render');
        invoke(instance, 'handleChangeSort');
        observations.push({ isAsc, disabled, width, sorts, html: ReactDOM.renderToStaticMarkup(renderable(tree)) });
      }
  const widthModule = f.load(directory + '/getTableColumnWidth.tsx'),
    widthFn = read(widthModule, 'default');
  assert.equal(typeof widthFn, 'function');
  for (const measurement of [0, 30, 60, 100, 601, 1000]) {
    if (typeof widthFn !== 'function') throw new Error();
    const row = { field: { opaque: true }, measurement };
    const width = Reflect.apply(widthFn, undefined, [
      body,
      [row],
      { controlId: 'field', type: 2 },
      undefined,
      'worksheet',
    ]);
    assert.equal(
      read(read(f.draws[f.draws.length - 1], 'cell'), 'value'),
      row.field,
      'Renderer receives exact cell value reference',
    );
    observations.push({ measurement, width });
  }
  if (!old && typeof widthFn === 'function') {
    f.measurementRoots.length = 0;
    const rows = [{ measurement: 120 }, { measurement: 250 }, { measurement: 200 }];
    assert.equal(Reflect.apply(widthFn, undefined, [body, rows, { type: 29 }]), 265);
    assert.equal(f.measurementRoots.length, 1);
    const [measurement] = f.measurementRoots;
    assert.ok(measurement);
    assert.equal(measurement.theme, f.measurementTheme);
    assert.equal(measurement.node.style['width'], '200px');
    assert.equal(measurement.unmounts, 1);
    assert.equal(measurement.node.removed, true);
  }
  for (const isLast of [false, true])
    for (const specialNumber of [false, true])
      for (const width of [100, '240']) {
        const changes: unknown[] = [];
        const parent = new NativeParent();
        const drag = new HtmlNode();
        drag.parentElement = { closest: () => parent };
        const instance = f.create({
          control: {
            controlId: 'field',
            type: specialNumber ? 6 : 2,
            appendWidth: 5,
            advancedSetting: { showtype: '2' },
          },
          columnIndex: 3,
          isLast,
          style: { width },
          updateSheetColumnWidths: (value: unknown) => changes.push(value),
        });
        instance['drag'] = drag;
        invoke(instance, 'resizeColumn', [{ clientX: 310 }]);
        const event = f.events[f.events.length - 1];
        assert.ok(event);
        const payload = event[1];
        const callback = read(payload, 'callback');
        assert.equal(read(payload, 'target'), parent);
        if (typeof callback !== 'function') throw new TypeError('Missing actual resize callback');
        callback(350);
        f.timers.splice(0).forEach(fn => fn());
        observations.push({
          isLast,
          specialNumber,
          width,
          event: event[0],
          columnWidth: read(payload, 'columnWidth'),
          defaultLeft: read(payload, 'defaultLeft'),
          maskMinLeft: read(payload, 'maskMinLeft'),
          changes,
          scrollLeft: parent.scrollLeft,
        });
      }
  const rowHead = read(f.load(directory + '/RowHeadColumn.tsx'), 'default');
  if (typeof rowHead !== 'function') throw new TypeError('Missing actual row head');
  for (const rowIndex of [0, 9])
    for (const showNumber of [false, true])
      for (const required of [false, true]) {
        const tree: unknown = rowHead({
          control: { controlName: 'Field', required },
          style: { width: 100, height: 34 },
          rowIndex,
          showNumber,
          showRequired: true,
        });
        observations.push({ rowIndex, showNumber, required, html: ReactDOM.renderToStaticMarkup(renderable(tree)) });
      }
  const after = f.create({
    control: { type: 2, controlName: 'Field' },
    style: { width: 100, height: 34 },
    className: 'x',
  });
  const node = new HtmlNode();
  if (!object(after)) throw new Error();
  after['drag'] = node;
  invoke(after, 'componentDidMount');
  assert.ok(node.listeners.has('mousedown'));
  if (!old) {
    invoke(after, 'componentWillUnmount');
    assert.ok(!node.listeners.has('mousedown'), 'Actual React lifecycle removes resize listener');
  }
  return observations;
}
const current = exercise();
if (beforeRevision)
  assert.deepEqual(
    current,
    exercise(true),
    'Actual normal BaseColumnHead rendering/sort/width results match old source',
  );
console.log(
  'base-column: ' +
    current.length +
    ' actual source render/sort/measurement cases passed' +
    (beforeRevision ? ' with historical production Babel A/B' : ''),
);

function textContent(value: unknown): string {
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (Array.isArray(value)) return value.map(textContent).join('');
  if (React.isValidElement<Record<string, unknown>>(value)) return textContent(value.props['children']);
  return '';
}
function exerciseMenus(old = false) {
  const f = fixture(old, menuBeforeRevision);
  const observations: unknown[] = [];
  const files = [
    'src/pages/worksheet/components/RelateRecordTable/RelateRecordTableColumnHead.tsx',
    'src/pages/worksheet/components/WorksheetTable/components/ColumnHead/ColumnHead.tsx',
  ];
  for (const file of files) {
    const Component = read(f.load(file), 'default');
    if (typeof Component !== 'function') throw new TypeError('Missing actual publisher');
    for (const columnIndex of [undefined, 0, 1, 10, 11])
      for (const fixedColumnCount of [undefined, 0, 2])
        for (const hideFrozen of [false, true]) {
          const calls: unknown[][] = [];
          const control = { controlId: 'field', controlName: 'Field', type: 2, hideFrozen, advancedSetting: {} };
          const props = {
            control,
            columnIndex,
            fixedColumnCount,
            style: { width: 100, height: 34 },
            worksheetId: 'worksheet',
            viewId: 'view',
            tableId: 'table',
            sortControls: [],
            readonly: true,
            changeSort: (value: unknown) => calls.push(['sort', value]),
            sortByControl: (value: unknown) => calls.push(['sort', value]),
            updateDefaultScrollLeft: () => calls.push(['scroll']),
            frozen: (value: unknown) => calls.push(['freeze', value]),
            frozenColumn: (value: unknown) => calls.push(['freeze', value]),
            hideColumn: (value: unknown) => calls.push(['hide', value]),
            clearHiddenColumn: () => calls.push(['clear']),
            updateSheetColumnWidths: () => {},
            saveColumnStylesToLocal: () => {},
            updateColumnStyles: () => {},
          };
          let tree: unknown;
          if (file.includes('RelateRecordTable')) {
            tree = Reflect.apply(Component, undefined, [props]);
          } else {
            const instance: unknown = Reflect.construct(Component, [props]);
            if (!object(instance)) throw new TypeError('Missing actual worksheet header');
            instance['context'] = { hideColumnFilter: false, isSingleView: false };
            tree = invoke(instance, 'render');
          }
          const renderPopup = read(elementProps(tree), 'renderPopup');
          if (typeof renderPopup !== 'function') throw new TypeError('Missing actual popup');
          const menu: unknown = renderPopup({ closeMenu: () => calls.push(['close']) });
          const items = walk(menu).filter(item => item.type === f.MenuItem);
          const labels = items.map(textContent);
          if (columnIndex === undefined) {
            assert.ok(!labels.includes('冻结'), 'A missing index must not offer an invalid freeze action');
            assert.ok(!labels.includes('解冻所有列') && !labels.includes('解冻'));
          }
          for (const item of items) {
            if (!['冻结', '解冻', '解冻所有列', '筛选', '隐藏', 'descending', 'ascending'].includes(textContent(item)))
              continue;
            const onClick = read(item.props, 'onClick');
            if (typeof onClick !== 'function') throw new TypeError('Missing actual action');
            onClick();
          }
          assert.ok(calls.every(call => call[0] !== 'freeze' || (typeof call[1] === 'number' && call[1] >= 0)));
          observations.push({
            file,
            columnIndex,
            fixedColumnCount,
            hideFrozen,
            labels,
            calls,
            html: ReactDOM.renderToStaticMarkup(renderable(menu)),
          });
        }
  }
  return observations;
}
const menus = exerciseMenus();
if (menuBeforeRevision)
  assert.deepEqual(menus, exerciseMenus(true), 'Actual publisher menus and callbacks match pre-default source');
console.log(
  'column-menus: ' +
    menus.length +
    ' actual popup/action cases passed' +
    (menuBeforeRevision ? ' with historical production Babel A/B' : ''),
);

function exerciseCopyName() {
  const f = fixture();
  const alerts: unknown[] = [];
  const previousAlert = Object.getOwnPropertyDescriptor(globalThis, 'alert');
  Object.defineProperty(globalThis, 'alert', {
    configurable: true,
    writable: true,
    value: (message: unknown) => alerts.push(message),
  });
  try {
    const sorts: unknown[] = [];
    const baseInstance = f.create({
      control: { controlId: 'eq_name', controlName: '设备名称', type: 2 },
      style: { width: 160, height: 34 },
      showDropdown: true,
      changeSort: (value: unknown) => sorts.push(value),
      updateSheetColumnWidths: () => {},
    });
    let setStateCalls = 0;
    const originalSetState = read(baseInstance, 'setState');
    if (typeof originalSetState !== 'function') throw new TypeError('Missing setState');
    baseInstance['setState'] = (update: unknown) => {
      setStateCalls++;
      Reflect.apply(originalSetState, baseInstance, [update]);
    };

    const tree = invoke(baseInstance, 'render');
    const copyBtn = walk(tree).find(
      el => typeof el.props['className'] === 'string' && el.props['className'].split(/\s+/).includes('copyNameIcon'),
    );
    assert.ok(copyBtn, 'BaseColumnHead renders .copyNameIcon for valid controlName');
    const dropBtn = walk(tree).find(
      el => typeof el.props['className'] === 'string' && el.props['className'].split(/\s+/).includes('dropIcon'),
    );
    assert.ok(dropBtn, 'BaseColumnHead preserves .dropIcon');

    let mouseDownStopped = false;
    const onMouseDown = read(copyBtn.props, 'onMouseDown');
    assert.equal(typeof onMouseDown, 'function');
    if (typeof onMouseDown === 'function') {
      onMouseDown({
        stopPropagation: () => {
          mouseDownStopped = true;
        },
      });
    }
    assert.equal(mouseDownStopped, true, 'copyNameIcon onMouseDown stops propagation');

    let stopped = false;
    let prevented = false;
    const onClick = read(copyBtn.props, 'onClick');
    assert.equal(typeof onClick, 'function');
    if (typeof onClick === 'function') {
      onClick({
        stopPropagation: () => {
          stopped = true;
        },
        preventDefault: () => {
          prevented = true;
        },
      });
    }
    assert.equal(stopped, true, 'copy click must call stopPropagation');
    assert.equal(prevented, true, 'copy click must call preventDefault');
    assert.deepEqual(f.copied, ['设备名称']);
    assert.deepEqual(alerts, ['复制成功']);
    assert.deepEqual(sorts, [], 'copy click must not trigger changeSort');
    assert.equal(read(read(baseInstance, 'state'), 'listVisible'), undefined);
    assert.equal(setStateCalls, 0, 'listVisible undefined must not trigger setState');

    const stateObj = read(baseInstance, 'state');
    if (!object(stateObj)) throw new TypeError('Missing state');
    stateObj['listVisible'] = true;
    stopped = false;
    prevented = false;
    if (typeof onClick === 'function') {
      onClick({
        stopPropagation: () => {
          stopped = true;
        },
        preventDefault: () => {
          prevented = true;
        },
      });
    }
    assert.equal(stopped, true);
    assert.equal(prevented, true);
    assert.equal(read(stateObj, 'listVisible'), false, 'open menu closes when copy icon is clicked');
    assert.equal(setStateCalls, 1);

    const onKeyDown = read(copyBtn.props, 'onKeyDown');
    assert.equal(typeof onKeyDown, 'function');
    if (typeof onKeyDown === 'function') {
      for (const key of ['Enter', ' ']) {
        let keyStopped = false;
        let keyPrevented = false;
        onKeyDown({
          key,
          stopPropagation: () => {
            keyStopped = true;
          },
          preventDefault: () => {
            keyPrevented = true;
          },
        });
        assert.equal(keyStopped, true);
        assert.equal(keyPrevented, true);
      }
    }
    assert.equal(f.copied.length, 4);
    assert.equal(alerts.length, 4);

    const disabledTree = invoke(
      f.create({
        control: { controlId: 'ro', controlName: '只读字段', type: 2 },
        style: { width: 120, height: 34 },
        disabled: true,
        showDropdown: false,
      }),
      'render',
    );
    const disabledCopyBtn = walk(disabledTree).find(
      el => typeof el.props['className'] === 'string' && el.props['className'].split(/\s+/).includes('copyNameIcon'),
    );
    assert.ok(disabledCopyBtn, 'disabled/readonly header still renders .copyNameIcon');

    for (const badControl of [
      { controlId: 'op', controlName: '操作', type: 'operates' },
      { controlId: 'empty', controlName: '占位', type: 'emptyForResize' },
      { controlId: 'rh', controlName: '行头', type: 'rowHead' },
      { controlId: 'no_name', controlName: '', type: 2 },
      { controlId: 'blank_name', controlName: '   ', type: 2 },
      { controlId: 'undef_name', type: 2 },
    ]) {
      const badTree = invoke(
        f.create({
          control: badControl,
          style: { width: 120, height: 34 },
          showDropdown: true,
        }),
        'render',
      );
      const found = walk(badTree).find(
        el => typeof el.props['className'] === 'string' && el.props['className'].split(/\s+/).includes('copyNameIcon'),
      );
      assert.equal(found, undefined, 'Pseudo-column or empty controlName must not render .copyNameIcon');
    }

    const menuFiles = [
      'src/pages/worksheet/components/WorksheetTable/components/ColumnHead/ColumnHead.tsx',
      'src/pages/worksheet/components/RelateRecordTable/RelateRecordTableColumnHead.tsx',
    ];
    for (const file of menuFiles) {
      const Component = read(f.load(file), 'default');
      if (typeof Component !== 'function') throw new TypeError('Missing column menu component');
      const closed: number[] = [];
      f.copied.length = 0;
      alerts.length = 0;
      const props = {
        control: { controlId: 'eq_name', controlName: '设备名称', type: 2, advancedSetting: {} },
        columnIndex: 1,
        fixedColumnCount: 0,
        style: { width: 140, height: 34 },
        worksheetId: 'worksheet',
        viewId: 'view',
        tableId: 'table',
        sortControls: [],
        readonly: true,
        changeSort: () => {},
        sortByControl: () => {},
        updateDefaultScrollLeft: () => {},
        frozen: () => {},
        frozenColumn: () => {},
        hideColumn: () => {},
        clearHiddenColumn: () => {},
        updateSheetColumnWidths: () => {},
        saveColumnStylesToLocal: () => {},
        updateColumnStyles: () => {},
      };
      let menuHostTree: unknown;
      if (file.includes('RelateRecordTable')) {
        menuHostTree = Reflect.apply(Component, undefined, [props]);
      } else {
        const instance: unknown = Reflect.construct(Component, [props]);
        if (!object(instance)) throw new TypeError('Missing worksheet ColumnHead instance');
        instance['context'] = { hideColumnFilter: false, isSingleView: false };
        menuHostTree = invoke(instance, 'render');
      }
      const renderPopup = read(elementProps(menuHostTree), 'renderPopup');
      if (typeof renderPopup !== 'function') throw new TypeError('Missing renderPopup');
      const menuTree: unknown = renderPopup({ closeMenu: () => closed.push(1) });
      const items = walk(menuTree).filter(item => item.type === f.MenuItem);
      const copyItem = items.find(item => textContent(item) === '复制字段名称');
      assert.ok(copyItem, `${file} menu must contain 复制字段名称`);
      const itemOnClick = read(copyItem.props, 'onClick');
      assert.equal(typeof itemOnClick, 'function');
      if (typeof itemOnClick === 'function') {
        itemOnClick();
      }
      assert.deepEqual(f.copied, ['设备名称'], `${file} menu click copies controlName`);
      assert.deepEqual(alerts, ['复制成功'], `${file} menu click alerts 复制成功`);
      assert.deepEqual(closed, [1], `${file} menu click calls closeMenu`);

      const emptyProps = { ...props, control: { ...props.control, controlName: '  ' } };
      let emptyHostTree: unknown;
      if (file.includes('RelateRecordTable')) {
        emptyHostTree = Reflect.apply(Component, undefined, [emptyProps]);
      } else {
        const instance: unknown = Reflect.construct(Component, [emptyProps]);
        if (!object(instance)) throw new TypeError('Missing worksheet ColumnHead instance');
        instance['context'] = { hideColumnFilter: false, isSingleView: false };
        emptyHostTree = invoke(instance, 'render');
      }
      const emptyRenderPopup = read(elementProps(emptyHostTree), 'renderPopup');
      if (typeof emptyRenderPopup !== 'function') throw new TypeError('Missing renderPopup');
      const emptyMenuTree: unknown = emptyRenderPopup({ closeMenu: () => {} });
      const emptyLabels = walk(emptyMenuTree)
        .filter(item => item.type === f.MenuItem)
        .map(textContent);
      assert.ok(!emptyLabels.includes('复制字段名称'), `${file} omits 复制字段名称 when controlName is blank`);
    }
  } finally {
    if (previousAlert) {
      Object.defineProperty(globalThis, 'alert', previousAlert);
    } else {
      Reflect.deleteProperty(globalThis, 'alert');
    }
  }
}

exerciseCopyName();
console.log('copy-control-name: hover icon and column menu cases passed');

function exerciseMaskData() {
  const f = fixture();
  const maskClicks: number[] = [];
  const sorts: unknown[] = [];

  const clickableInstance = f.create({
    control: {
      controlId: 'pwd',
      controlName: '密码',
      type: 2,
      advancedSetting: { datamask: '1', isdecrypt: '1' },
    },
    style: { width: 160, height: 34 },
    showDropdown: true,
    changeSort: (value: unknown) => sorts.push(value),
    updateSheetColumnWidths: () => {},
    onMaskClick: () => maskClicks.push(1),
  });
  let setStateCalls = 0;
  const originalSetState = read(clickableInstance, 'setState');
  if (typeof originalSetState !== 'function') throw new TypeError('Missing setState');
  clickableInstance['setState'] = (update: unknown) => {
    setStateCalls++;
    Reflect.apply(originalSetState, clickableInstance, [update]);
  };

  const clickableTree = invoke(clickableInstance, 'render');
  const clickableNodes = walk(clickableTree);
  const innerEl = clickableNodes.find(
    el => typeof el.props['className'] === 'string' && el.props['className'].split(/\s+/).includes('inner'),
  );
  assert.ok(innerEl, 'BaseColumnHead renders .inner');
  assert.ok(
    typeof innerEl.props['className'] === 'string' && innerEl.props['className'].split(/\s+/).includes('hasMask'),
    'Masked column adds .hasMask to .inner for flex layout',
  );

  const maskBtn = clickableNodes.find(
    el => typeof el.props['className'] === 'string' && el.props['className'].split(/\s+/).includes('maskData'),
  );
  assert.ok(maskBtn, 'BaseColumnHead renders .maskData when datamask is 1');
  const maskBtnClasses = String(maskBtn.props['className']).split(/\s+/);
  assert.ok(maskBtnClasses.includes('maskDataAction'), 'Clickable mask icon has .maskDataAction');
  assert.ok(maskBtnClasses.includes('Hand'), 'Clickable mask icon has .Hand');
  assert.equal(maskBtn.props['role'], 'button');
  assert.equal(maskBtn.props['tabIndex'], 0);
  assert.equal(maskBtn.props['aria-label'], '解码');

  const headActionsIndex = clickableNodes.findIndex(
    el => typeof el.props['className'] === 'string' && el.props['className'].split(/\s+/).includes('headActions'),
  );
  const maskBtnIndex = clickableNodes.indexOf(maskBtn);
  assert.ok(
    headActionsIndex >= 0 && maskBtnIndex > headActionsIndex,
    '.maskData follows .headActions so it stays anchored without jumping on hover',
  );

  let mouseDownStopped = false;
  const onMouseDown = read(maskBtn.props, 'onMouseDown');
  assert.equal(typeof onMouseDown, 'function');
  if (typeof onMouseDown === 'function') {
    onMouseDown({
      stopPropagation: () => {
        mouseDownStopped = true;
      },
    });
  }
  assert.equal(mouseDownStopped, true, 'maskDataAction onMouseDown stops propagation');

  let stopped = false;
  let prevented = false;
  let blurred = false;
  const onClick = read(maskBtn.props, 'onClick');
  assert.equal(typeof onClick, 'function');
  if (typeof onClick === 'function') {
    onClick({
      type: 'click',
      detail: 1,
      stopPropagation: () => {
        stopped = true;
      },
      preventDefault: () => {
        prevented = true;
      },
      currentTarget: {
        blur: () => {
          blurred = true;
        },
      },
    });
  }
  assert.equal(stopped, true, 'mask click must call stopPropagation');
  assert.equal(prevented, true, 'mask click must call preventDefault');
  assert.equal(blurred, true, 'mouse mask click must blur to clear :focus-within');
  assert.equal(maskClicks.length, 1, 'mask click invokes onMaskClick');
  assert.deepEqual(sorts, [], 'mask click must not trigger changeSort');
  assert.equal(read(read(clickableInstance, 'state'), 'listVisible'), undefined);
  assert.equal(setStateCalls, 0, 'listVisible undefined must not trigger setState');

  const clickableState = read(clickableInstance, 'state');
  if (!object(clickableState)) throw new TypeError('Missing state');
  clickableState['listVisible'] = true;
  if (typeof onClick === 'function') {
    onClick({
      type: 'click',
      detail: 1,
      stopPropagation: () => {},
      preventDefault: () => {},
      currentTarget: { blur: () => {} },
    });
  }
  assert.equal(read(clickableState, 'listVisible'), false, 'open menu closes when mask icon is clicked');
  assert.equal(setStateCalls, 1);
  assert.equal(maskClicks.length, 2);

  const onKeyDown = read(maskBtn.props, 'onKeyDown');
  assert.equal(typeof onKeyDown, 'function');
  if (typeof onKeyDown === 'function') {
    for (const key of ['Enter', ' ']) {
      let keyStopped = false;
      let keyPrevented = false;
      let keyBlurred = false;
      onKeyDown({
        type: 'keydown',
        key,
        stopPropagation: () => {
          keyStopped = true;
        },
        preventDefault: () => {
          keyPrevented = true;
        },
        currentTarget: {
          blur: () => {
            keyBlurred = true;
          },
        },
      });
      assert.equal(keyStopped, true, `mask ${JSON.stringify(key)} stops propagation`);
      assert.equal(keyPrevented, true, `mask ${JSON.stringify(key)} prevents default`);
      assert.equal(keyBlurred, false, `mask ${JSON.stringify(key)} preserves keyboard focus`);
    }
    onKeyDown({
      type: 'keydown',
      key: 'Escape',
      stopPropagation: () => {},
      preventDefault: () => {},
    });
  }
  assert.equal(maskClicks.length, 4, 'Enter and Space invoke onMaskClick while other keys do not');
  assert.deepEqual(sorts, [], 'keyboard mask trigger must not trigger changeSort');

  for (const readonlyProps of [
    {
      control: { controlId: 'pwd', controlName: '密码', type: 2, advancedSetting: { datamask: '1', isdecrypt: '0' } },
      style: { width: 160, height: 34 },
      showDropdown: true,
    },
    {
      control: { controlId: 'pwd', controlName: '密码', type: 2, advancedSetting: { datamask: '1', isdecrypt: '1' } },
      style: { width: 160, height: 34 },
      disabled: true,
      onMaskClick: () => maskClicks.push(99),
    },
  ]) {
    const roTree = invoke(f.create(readonlyProps), 'render');
    const roMask = walk(roTree).find(
      el => typeof el.props['className'] === 'string' && el.props['className'].split(/\s+/).includes('maskData'),
    );
    assert.ok(roMask, 'Readonly/disabled masked column still renders .maskData indicator');
    const roClasses = String(roMask.props['className']).split(/\s+/);
    assert.ok(!roClasses.includes('maskDataAction'), 'Non-decryptable mask icon omits .maskDataAction');
    assert.ok(!roClasses.includes('Hand'), 'Non-decryptable mask icon omits .Hand');
    assert.equal(roMask.props['role'], undefined);
    assert.equal(roMask.props['tabIndex'], undefined);
    assert.equal(roMask.props['onClick'], undefined);
    assert.equal(roMask.props['aria-label'], '掩码显示');
  }

  const hiddenMaskTree = invoke(
    f.create({
      control: { controlId: 'pwd', controlName: '密码', type: 2, advancedSetting: { datamask: '1', isdecrypt: '1' } },
      style: { width: 160, height: 34 },
      hideMaskIcon: true,
      onMaskClick: () => {},
    }),
    'render',
  );
  assert.equal(
    walk(hiddenMaskTree).find(
      el => typeof el.props['className'] === 'string' && el.props['className'].split(/\s+/).includes('maskData'),
    ),
    undefined,
    'hideMaskIcon omits .maskData',
  );
  const hiddenInner = walk(hiddenMaskTree).find(
    el => typeof el.props['className'] === 'string' && el.props['className'].split(/\s+/).includes('inner'),
  );
  assert.ok(
    hiddenInner && !String(hiddenInner.props['className']).split(/\s+/).includes('hasMask'),
    'hideMaskIcon omits .hasMask on .inner',
  );

  const callerFiles = [
    'src/pages/worksheet/components/WorksheetTable/components/ColumnHead/ColumnHead.tsx',
    'src/pages/worksheet/components/RelateRecordTable/RelateRecordTableColumnHead.tsx',
    'src/pages/worksheet/common/WorkSheetTrash/TrashColumnHead.tsx',
  ];
  for (const file of callerFiles) {
    const Component = read(f.load(file), 'default');
    if (typeof Component !== 'function') throw new TypeError('Missing mask caller component');
    const onShowFullValue = () => {};
    for (const isdecrypt of ['1', '0']) {
      const props = {
        control: {
          controlId: 'pwd',
          controlName: '密码',
          type: 2,
          advancedSetting: { datamask: '1', isdecrypt },
        },
        columnIndex: 1,
        fixedColumnCount: 0,
        style: { width: 140, height: 34 },
        worksheetId: 'worksheet',
        viewId: 'view',
        tableId: 'table',
        sortControls: [],
        readonly: true,
        changeSort: () => {},
        sortByControl: () => {},
        updateDefaultScrollLeft: () => {},
        frozen: () => {},
        frozenColumn: () => {},
        hideColumn: () => {},
        clearHiddenColumn: () => {},
        updateSheetColumnWidths: () => {},
        saveColumnStylesToLocal: () => {},
        updateColumnStyles: () => {},
        onShowFullValue,
      };
      let hostTree: unknown;
      if (file.includes('ColumnHead/ColumnHead.tsx')) {
        const instance: unknown = Reflect.construct(Component, [props]);
        if (!object(instance)) throw new TypeError('Missing worksheet ColumnHead instance');
        instance['context'] = { hideColumnFilter: false, isSingleView: false };
        hostTree = invoke(instance, 'render');
      } else {
        hostTree = Reflect.apply(Component, undefined, [props]);
      }
      const baseProps = elementProps(hostTree);
      if (isdecrypt === '1') {
        assert.equal(baseProps['onMaskClick'], onShowFullValue, `${file} passes onShowFullValue as onMaskClick`);
      } else {
        assert.equal(baseProps['onMaskClick'], undefined, `${file} omits onMaskClick when isdecrypt !== '1'`);
      }
      const renderPopup = read(baseProps, 'renderPopup');
      if (typeof renderPopup !== 'function') throw new TypeError('Missing renderPopup');
      const labels = walk(renderPopup({ closeMenu: () => {} }))
        .filter(item => item.type === f.MenuItem)
        .map(textContent);
      assert.equal(
        labels.includes('解码'),
        isdecrypt === '1',
        `${file} preserves 解码 dropdown item iff decryptable`,
      );
    }
  }

  const styleLess = fs.readFileSync(path.join(root, directory, 'style.less'), 'utf8');
  assert.ok(
    !/\.maskData\s*\{[^}]*visibility\s*:\s*hidden/s.test(styleLess),
    'style.less must never set visibility: hidden on .maskData',
  );
  assert.ok(
    /@media\s+print\s*\{[\s\S]*\.maskDataAction[\s\S]*display\s*:\s*none/s.test(styleLess),
    'style.less hides .maskDataAction in @media print',
  );
}

exerciseMaskData();
console.log('mask-data: clickable eye_off icon, callers, and style regression cases passed');
