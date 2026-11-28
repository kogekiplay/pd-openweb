const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { jsxRuntimeFrom, transformFileSync } = require('../../../scripts/spec-harness.ts');

interface VNode {
  type: unknown;
  props: Record<string, unknown>;
  children: unknown[];
}

function findNodes(node: unknown, predicate: (n: VNode) => boolean, out: VNode[] = []): VNode[] {
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node)) {
    for (const item of node) findNodes(item, predicate, out);
    return out;
  }
  const vnode = node as VNode;
  if ('type' in vnode && 'props' in vnode) {
    if (predicate(vnode)) out.push(vnode);
    findNodes(vnode.children, predicate, out);
    if (vnode.props['footer']) findNodes(vnode.props['footer'], predicate, out);
    if (vnode.props['children']) findNodes(vnode.props['children'], predicate, out);
  }
  return out;
}

const createElement = (type: unknown, props: Record<string, unknown> | null, ...children: unknown[]): VNode => ({
  type,
  props: props || {},
  children,
});

function createHarness() {
  const states: unknown[] = [];
  const refs: Array<{ current: unknown }> = [];
  let stateIdx = 0;
  let refIdx = 0;

  const fakeReact = {
    Fragment: 'Fragment',
    createElement,
    useState: (initial: unknown) => {
      const idx = stateIdx++;
      if (idx >= states.length) states.push(initial);
      return [
        states[idx],
        (next: unknown) => {
          states[idx] = typeof next === 'function' ? (next as (prev: unknown) => unknown)(states[idx]) : next;
        },
      ];
    },
    useRef: (initial: unknown) => {
      const idx = refIdx++;
      if (idx >= refs.length) refs.push({ current: initial });
      return refs[idx];
    },
  };

  (globalThis as Record<string, unknown>)['_l'] = (s: string) => s;

  const mod: { exports: Record<string, unknown> } = { exports: {} };
  const transformed = transformFileSync(path.join(__dirname, 'DeleteReconfirm.tsx'), {
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(transformed && typeof transformed.code === 'string');

  const localRequire = (req: string): unknown => {
    if (req === 'react') return fakeReact;
    if (req === 'react/jsx-runtime') return jsxRuntimeFrom(createElement, 'Fragment');
    if (req === 'react-dom/client') return { createRoot: () => ({ render: () => {}, unmount: () => {} }) };
    if (req === 'ming-ui') {
      return {
        Button: 'Button',
        Checkbox: 'Checkbox',
        Dialog: 'Dialog',
        RadioGroup: 'RadioGroup',
      };
    }
    if (req.endsWith('.less')) return {};
    return require(req);
  };

  // eslint-disable-next-line no-new-func
  new Function('module', 'exports', 'require', transformed.code)(mod, mod.exports, localRequire);
  const DeleteReconfirmDialog = mod.exports['DeleteReconfirmDialog'] as (props: Record<string, unknown>) => VNode;

  const render = (props: Record<string, unknown>): VNode => {
    stateIdx = 0;
    refIdx = 0;
    return DeleteReconfirmDialog(props);
  };

  return { render };
}

// 1. Repeated check -> uncheck -> re-check must call onOk strictly ONCE and never onCancel
{
  const { render } = createHarness();
  const okValues: unknown[] = [];
  let cancelCount = 0;
  let closeCount = 0;

  const props = {
    title: '删除应用',
    data: [{ text: '我已知晓风险', value: 'confirm-app' }],
    onOk: (v: unknown) => okValues.push(v),
    onCancel: () => {
      cancelCount += 1;
    },
    onClose: () => {
      closeCount += 1;
    },
  };

  // Initial render: OK button is disabled
  let tree = render(props);
  let okBtn = findNodes(tree, n => n.type === 'Button' && n.props['type'] === 'danger')[0];
  let checkbox = findNodes(tree, n => n.type === 'Checkbox')[0];
  assert.ok(okBtn && checkbox);
  assert.equal(okBtn.props['disabled'], true);

  // Toggle check -> uncheck -> check -> uncheck -> check
  (checkbox.props['onClick'] as (checked: boolean, val: string) => void)(true, 'confirm-app');
  tree = render(props);
  okBtn = findNodes(tree, n => n.type === 'Button' && n.props['type'] === 'danger')[0];
  assert.equal(okBtn?.props['disabled'], false);

  checkbox = findNodes(tree, n => n.type === 'Checkbox')[0];
  (checkbox?.props['onClick'] as (checked: boolean, val: string) => void)(false, 'confirm-app');
  tree = render(props);
  okBtn = findNodes(tree, n => n.type === 'Button' && n.props['type'] === 'danger')[0];
  assert.equal(okBtn?.props['disabled'], true);

  checkbox = findNodes(tree, n => n.type === 'Checkbox')[0];
  (checkbox?.props['onClick'] as (checked: boolean, val: string) => void)(true, 'confirm-app');
  tree = render(props);
  okBtn = findNodes(tree, n => n.type === 'Button' && n.props['type'] === 'danger')[0];
  assert.ok(okBtn);
  assert.equal(okBtn.props['disabled'], false);

  // Click OK twice rapidly — pre-flight one-shot lock ensures strictly 1 onOk and 0 onCancel
  (okBtn.props['onClick'] as () => void)();
  (okBtn.props['onClick'] as () => void)();
  // Even if Dialog.onCancel fires during teardown, onCancel must not run
  (tree.props['onCancel'] as () => void)();

  assert.deepEqual(okValues, ['confirm-app']);
  assert.equal(cancelCount, 0, 'Confirming must never call onCancel');
  assert.equal(closeCount, 1);
}

// 2. Clicking Cancel button calls onCancel strictly ONCE (not twice via handleClick + closeLayer)
{
  const { render } = createHarness();
  let okCount = 0;
  let cancelCount = 0;
  let closeCount = 0;

  const props = {
    title: '删除工作表',
    data: [{ text: '确认删除', value: 'ws-1' }],
    onOk: () => {
      okCount += 1;
    },
    onCancel: () => {
      cancelCount += 1;
    },
    onClose: () => {
      closeCount += 1;
    },
  };

  const tree = render(props);
  const cancelBtn = findNodes(tree, n => n.type === 'Button' && n.props['type'] === 'link')[0];
  assert.ok(cancelBtn);
  (cancelBtn.props['onClick'] as () => void)();
  (tree.props['onCancel'] as () => void)();

  assert.equal(okCount, 0);
  assert.equal(cancelCount, 1, 'Cancel must call onCancel strictly once');
  assert.equal(closeCount, 1);
}

console.log('DeleteReconfirm spec passed');
