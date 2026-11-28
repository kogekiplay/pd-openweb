const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { jsxRuntimeFrom, transformFileSync } = require('../../../scripts/spec-harness.ts');

interface VNode {
  type: unknown;
  props: Record<string, unknown>;
  children: unknown[];
}

const createElement = (type: unknown, props: Record<string, unknown> | null, ...children: unknown[]): VNode => ({
  type,
  props: props || {},
  children,
});

interface MenuItemSpec {
  key: string;
  label: unknown;
  onClick?: () => void;
}

function loadDateFilterModule() {
  (globalThis as Record<string, unknown>)['_l'] = (s: string) => s;
  (globalThis as Record<string, unknown>)['getCookie'] = () => 'zh-Hans';
  (globalThis as Record<string, unknown>)['window'] = {
    getDefaultLangKey: () => 'zh-Hans',
    feedSelectDate: null,
    feedCustomDate: [],
  };

  let currentStates: unknown[] = [];
  let stateIdx = 0;

  const fakeReact = {
    Fragment: 'Fragment',
    createElement,
    forwardRef: (renderFn: (props: Record<string, unknown>, ref: unknown) => VNode) => ({ render: renderFn }),
    useState: (initial: unknown) => {
      const idx = stateIdx++;
      if (idx >= currentStates.length) currentStates.push(initial);
      const statesRef = currentStates;
      return [
        statesRef[idx],
        (next: unknown) => {
          statesRef[idx] = typeof next === 'function' ? (next as (prev: unknown) => unknown)(statesRef[idx]) : next;
        },
      ];
    },
  };

  const mod: { exports: Record<string, unknown> } = { exports: {} };
  const transformed = transformFileSync(path.join(__dirname, 'index.tsx'), {
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(transformed && typeof transformed.code === 'string');

  const localRequire = (req: string): unknown => {
    if (req === 'react') return fakeReact;
    if (req === 'react/jsx-runtime') return jsxRuntimeFrom(createElement, 'Fragment');
    if (req === 'antd') return { Dropdown: 'Dropdown' };
    if (req.startsWith('antd/es/date-picker/locale/')) return {};
    if (req === 'src/ming-ui/components/mdAntPickers') {
      return { DatePicker: { RangePicker: 'RangePicker' } };
    }
    return require(req);
  };

  // eslint-disable-next-line no-new-func
  new Function('module', 'exports', 'require', transformed.code)(mod, mod.exports, localRequire);
  const DateFilter = mod.exports['default'] as { render: (props: Record<string, unknown>, ref: unknown) => VNode };

  function mountInstance(props: Record<string, unknown>) {
    const states: unknown[] = [];
    return {
      render() {
        currentStates = states;
        stateIdx = 0;
        return DateFilter.render(props, null);
      },
    };
  }

  return { mountInstance };
}

const { mountInstance } = loadDateFilterModule();

// 1. Two independent mounted instances picking the SAME preset BOTH fire their own onChange
const callsA: unknown[][] = [];
const callsB: unknown[][] = [];

const instA = mountInstance({ onChange: (...args: unknown[]) => callsA.push(args), children: 'A' });
const instB = mountInstance({ onChange: (...args: unknown[]) => callsB.push(args), children: 'B' });

const treeA1 = instA.render();
const menuA1 = (treeA1.props['menu'] as { items: MenuItemSpec[] }).items;
const todayA = menuA1.find(item => item.key === '1');
assert.ok(todayA && todayA.onClick);
todayA.onClick();
assert.equal(callsA.length, 1, 'Instance A receives callback on preset click');

const treeB1 = instB.render();
const menuB1 = (treeB1.props['menu'] as { items: MenuItemSpec[] }).items;
const todayB = menuB1.find(item => item.key === '1');
assert.ok(todayB && todayB.onClick);
todayB.onClick();
assert.equal(callsB.length, 1, 'Instance B must ALSO receive callback when clicking the same preset');

// 2. Re-clicking the already selected preset in instance A still fires onChange and closes dropdown
const treeA2 = instA.render();
const todayA2 = (treeA2.props['menu'] as { items: MenuItemSpec[] }).items.find(item => item.key === '1');
todayA2?.onClick?.();
assert.equal(callsA.length, 2);
assert.equal(instA.render().props['open'], false);

// 3. Clicking 'custom' opens the controlled RangePicker panel instead of firing onChange immediately
const treeA3 = instA.render();
const customItem = (treeA3.props['menu'] as { items: MenuItemSpec[] }).items.find(item => item.key === 'custom');
assert.ok(customItem);
const customLabelNode = customItem.label as VNode;
(customLabelNode.props['onClick'] as (e: { stopPropagation: () => void }) => void)({ stopPropagation: () => {} });
assert.equal(callsA.length, 2, 'Opening custom picker does not trigger onChange yet');

const treeA4 = instA.render();
const customLabelAfter = (
  (treeA4.props['menu'] as { items: MenuItemSpec[] }).items.find(item => item.key === 'custom')?.label as VNode
);
const pickerWrap = customLabelAfter.children[1] as VNode;
const rangePicker = pickerWrap.children[0] as VNode;
assert.equal(rangePicker.props['open'], true, 'Controlled RangePicker panel is open');

console.log('DateFilter spec passed');
