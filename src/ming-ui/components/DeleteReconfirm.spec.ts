(() => {
  const assert: typeof import('node:assert/strict') = require('node:assert/strict');
  const path: typeof import('node:path') = require('node:path');
  const { jsxRuntimeFrom, transformFileSync } = require('../../../scripts/spec-harness.ts') as {
    jsxRuntimeFrom: (h: unknown, frag: unknown) => unknown;
    transformFileSync: (file: string, opts: Record<string, unknown>) => { code: string };
  };

  interface VNode {
    type: unknown;
    props: Record<string, unknown>;
    children: unknown[];
  }

  interface RealCheckboxInstance {
    render: () => VNode;
  }

  type RealCheckboxCtor = new (props: Record<string, unknown>) => RealCheckboxInstance;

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

  function loadRealCheckbox(fakeReact: Record<string, unknown>): RealCheckboxCtor {
    const mod: { exports: Record<string, unknown> } = { exports: {} };
    const transformed = transformFileSync(path.join(__dirname, 'Checkbox.tsx'), {
      plugins: ['@babel/plugin-transform-modules-commonjs'],
    });
    assert.ok(transformed && typeof transformed.code === 'string');

    const localRequire = (req: string): unknown => {
      if (req === 'react') return fakeReact;
      if (req === 'react/jsx-runtime') return jsxRuntimeFrom(createElement, 'Fragment');
      if (req === 'antd') return { Checkbox: 'AntdCheckbox', ConfigProvider: 'ConfigProvider' };
      return require(req);
    };

    new Function('module', 'exports', 'require', transformed.code)(mod, mod.exports, localRequire);
    return mod.exports['default'] as RealCheckboxCtor;
  }

  function createHarness() {
    const states: unknown[] = [];
    const refs: Array<{ current: unknown }> = [];
    let stateIdx = 0;
    let refIdx = 0;

    class FakeComponent {
      props: Record<string, unknown>;
      state: Record<string, unknown> = {};
      constructor(props: Record<string, unknown>) {
        this.props = props;
      }
      setState(next: Record<string, unknown>) {
        Object.assign(this.state, next);
      }
    }

    const fakeReact = {
      Component: FakeComponent,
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

    const RealCheckbox = loadRealCheckbox(fakeReact);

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
          Checkbox: RealCheckbox,
          Dialog: 'Dialog',
          RadioGroup: 'RadioGroup',
        };
      }
      if (req.endsWith('.less')) return {};
      return require(req);
    };

    new Function('module', 'exports', 'require', transformed.code)(mod, mod.exports, localRequire);
    const DeleteReconfirmDialog = mod.exports['DeleteReconfirmDialog'] as (props: Record<string, unknown>) => VNode;

    const render = (props: Record<string, unknown>): VNode => {
      stateIdx = 0;
      refIdx = 0;
      return DeleteReconfirmDialog(props);
    };

    const clickRealCheckbox = (checkboxNode: VNode) => {
      const { checked, value, onClick } = checkboxNode.props;
      assert.equal(typeof checked, 'boolean');
      assert.ok(typeof onClick === 'function');
      const calls: unknown[][] = [];
      const instance = new RealCheckbox({
        ...checkboxNode.props,
        onClick: (...args: unknown[]) => {
          calls.push(args);
          Reflect.apply(onClick, undefined, args);
        },
      });
      const nativeCheckbox = instance.render();
      assert.equal(nativeCheckbox.type, 'AntdCheckbox');
      assert.equal(nativeCheckbox.props['checked'], checked);
      const click = nativeCheckbox.props['onClick'];
      assert.ok(typeof click === 'function');

      const label = {};
      const nativeEvent = { stopImmediatePropagation() {} };
      click({
        currentTarget: { closest: (selector: string) => (selector === 'label' ? label : null) },
        nativeEvent,
        stopPropagation() {},
        isPropagationStopped: () => false,
        preventDefault() {},
        isDefaultPrevented: () => false,
      });
      assert.equal(calls.length, 1, 'the callback runs synchronously on the Antd click event');
      assert.deepEqual(calls[0]?.slice(0, 2), [checked, value], 'controlled Checkbox reports its pre-click value');
      const event = calls[0]?.[2];
      assert.ok(event && typeof event === 'object' && 'currentTarget' in event);
      assert.equal(event.currentTarget, label);
      assert.equal(instance.render().props['checked'], checked, 'the parent owns the controlled checked state');
    };

    return { render, RealCheckbox, clickRealCheckbox };
  }

  // 1. Both clickOmitText=false and clickOmitText=true must toggle via REAL controlled Checkbox (which passes PRE-click checked)
  for (const clickOmitText of [false, true]) {
    const { render, RealCheckbox, clickRealCheckbox } = createHarness();
    const okValues: unknown[] = [];
    let cancelCount = 0;
    let closeCount = 0;

    const props = {
      title: '删除应用',
      clickOmitText,
      data: [{ text: '我已知晓风险', value: 'confirm-app' }],
      onOk: (v: unknown) => okValues.push(v),
      onCancel: () => {
        cancelCount += 1;
      },
      onClose: () => {
        closeCount += 1;
      },
    };

    // Initial render: unchecked, OK button disabled
    let tree = render(props);
    let okBtn = findNodes(tree, n => n.type === 'Button' && n.props['type'] === 'danger')[0];
    let checkbox = findNodes(tree, n => n.type === RealCheckbox)[0];
    assert.ok(okBtn && checkbox);
    assert.equal(checkbox.props['checked'], false);
    assert.equal(checkbox.props['text'], clickOmitText ? null : '我已知晓风险');
    assert.equal(okBtn.props['disabled'], true);

    // 1st real Checkbox click (passes pre-click checked=false) -> enables OK button
    clickRealCheckbox(checkbox);
    tree = render(props);
    okBtn = findNodes(tree, n => n.type === 'Button' && n.props['type'] === 'danger')[0];
    checkbox = findNodes(tree, n => n.type === RealCheckbox)[0];
    assert.equal(checkbox?.props['checked'], true, `clickOmitText=${clickOmitText}: 1st click must check`);
    assert.equal(okBtn?.props['disabled'], false, `clickOmitText=${clickOmitText}: 1st click must enable OK`);

    // 2nd real Checkbox click (passes pre-click checked=true) -> unchecks & disables OK button
    assert.ok(checkbox);
    clickRealCheckbox(checkbox);
    tree = render(props);
    okBtn = findNodes(tree, n => n.type === 'Button' && n.props['type'] === 'danger')[0];
    checkbox = findNodes(tree, n => n.type === RealCheckbox)[0];
    assert.equal(checkbox?.props['checked'], false, `clickOmitText=${clickOmitText}: 2nd click must uncheck`);
    assert.equal(okBtn?.props['disabled'], true, `clickOmitText=${clickOmitText}: 2nd click must disable OK`);

    // 3rd real Checkbox click -> re-enables OK button
    assert.ok(checkbox);
    clickRealCheckbox(checkbox);
    tree = render(props);
    okBtn = findNodes(tree, n => n.type === 'Button' && n.props['type'] === 'danger')[0];
    assert.ok(okBtn);
    assert.equal(okBtn.props['disabled'], false);

    // Rapid double-click OK + teardown Dialog.onCancel -> strictly 1 onOk, 0 onCancel, 1 onClose
    (okBtn.props['onClick'] as () => void)();
    (okBtn.props['onClick'] as () => void)();
    (tree.props['onCancel'] as () => void)();

    assert.deepEqual(okValues, ['confirm-app']);
    assert.equal(cancelCount, 0, 'Confirming must never call onCancel');
    assert.equal(closeCount, 1);
  }

  // 2. Cancel path must invoke onCancel strictly ONCE
  {
    const { render } = createHarness();
    let okCount = 0;
    let cancelCount = 0;
    let closeCount = 0;

    const props = {
      title: '删除记录',
      data: [{ text: '确认删除', value: 'confirm-row' }],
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
    assert.equal(cancelCount, 1);
    assert.equal(closeCount, 1);
  }

  console.log('DeleteReconfirm tests passed (with real Checkbox)');
})();
