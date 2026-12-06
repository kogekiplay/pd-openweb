const { Component }: typeof import('react') = require('react');
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { readFileSync }: typeof import('node:fs') = require('node:fs');
const { test }: typeof import('node:test') = require('node:test');
const ts: typeof import('typescript') = require('typescript');

const source = readFileSync(`${__dirname}/EditDes.tsx`, 'utf8');
const { outputText } = ts.transpileModule(source, {
  fileName: 'EditDes.tsx',
  compilerOptions: {
    esModuleInterop: false,
    jsx: ts.JsxEmit.ReactJSX,
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
  },
});

function loadModule(dependencies: Record<string, unknown>, globals: Record<string, unknown> = {}) {
  const exports = {};
  const requireDependency = (id: string) => {
    assert.ok(Object.hasOwn(dependencies, id), `Unexpected dependency: ${id}`);
    return dependencies[id];
  };
  new Function('exports', 'require', ...Object.keys(globals), outputText)(
    exports,
    requireDependency,
    ...Object.values(globals),
  );
  return exports as Record<string, Function>;
}

test('unmount leaves the peer editor and other delegated editor handlers registered', () => {
  const eventName = 'click.editor';
  const linkSelector = '.mdEditorContent a';
  const listeners: { event: string; selector: string; handler: Function }[] = [];
  const body = {
    on(event: string, selector: string, handler: Function) {
      listeners.push({ event, selector, handler });
    },
    off(event: string, selector?: string, handler?: Function) {
      for (let i = listeners.length - 1; i >= 0; i--) {
        const listener = listeners[i];
        const eventMatches = event.startsWith('.') ? listener.event.endsWith(event) : listener.event === event;
        if (
          eventMatches &&
          (!selector || selector === listener.selector) &&
          (!handler || handler === listener.handler)
        ) {
          listeners.splice(i, 1);
        }
      }
    },
  };
  const { default: EditDes } = loadModule(
    {
      react: { Component },
      'react/jsx-runtime': {},
      classnames: {},
      'styled-components': { default: { div: () => null } },
      'ming-ui': {},
    },
    { $: () => body },
  );
  const editorA = Reflect.construct(EditDes, [{ summary: 'A' }]);
  const editorB = Reflect.construct(EditDes, [{ summary: 'B' }]);
  editorA.setState = editorB.setState = () => {};
  editorA.componentDidMount();
  editorB.componentDidMount();
  assert.equal(listeners.length, 2);
  const [, peer] = listeners;
  assert.equal(peer.event, eventName);
  assert.equal(peer.selector, linkSelector);
  const unrelated = { event: eventName, selector: 'button', handler: () => {} };
  body.on(unrelated.event, unrelated.selector, unrelated.handler);

  editorA.componentWillUnmount();
  const remainingAfterA = listeners.slice();
  editorB.componentWillUnmount();

  assert.deepEqual(
    { remainingAfterA, remainingAfterB: listeners },
    {
      remainingAfterA: [peer, unrelated],
      remainingAfterB: [unrelated],
    },
  );
});
