const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const { transformSync } = require('@babel/core');

const filename = join(__dirname, 'FillWorksheet.tsx');
const { code } = transformSync(readFileSync(filename, 'utf8'), {
  filename,
  babelrc: false,
  configFile: false,
  presets: ['@babel/preset-typescript', ['@babel/preset-react', { development: false }]],
  plugins: ['@babel/plugin-transform-modules-commonjs'],
})!;

test('leaving the form removes its navigation guard and cancels submit readiness', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const window = Object.assign(new EventTarget(), { onbeforeunload: null as (() => void) | null });
  const document = new EventTarget();
  const hostListener = t.mock.fn();
  window.onbeforeunload = hostListener;
  const listenerAdded = t.mock.method(window, 'addEventListener');
  const listenerRemoved = t.mock.method(window, 'removeEventListener');
  const writes = t.mock.fn();
  const sourceExports = {} as {
    default: new (props: object) => {
      componentDidMount: () => void;
      componentWillUnmount: () => void;
    };
  };
  class Component {
    readonly props: object;
    constructor(props: object) {
      this.props = props;
    }
    setState = writes;
  }
  const localRequire = (id: string) => {
    if (id === 'react') return { Component, lazy: () => null, createRef: () => ({ current: null }) };
    if (id === 'styled-components') return { div: () => null };
    if (id === 'prop-types') return require(id);
    if (id === 'src/utils/common') return { getRequest: () => ({}) };
    if (id === 'src/utils/retryableComponent') return () => () => null;
    return {};
  };
  new Function('require', 'exports', 'window', 'document', code!)(localRequire, sourceExports, window, document);
  const form = new sourceExports.default({});
  form.componentDidMount();
  const beforeUnload = new Event('beforeunload', { cancelable: true });
  Object.defineProperty(beforeUnload, 'returnValue', { writable: true });
  const wasBlocked = !window.dispatchEvent(beforeUnload);
  form.componentWillUnmount();
  t.mock.timers.tick(100);

  assert.deepEqual(
    {
      wasBlocked,
      hostListenerRetained: window.onbeforeunload === hostListener,
      unloadAllowed: window.dispatchEvent(new Event('beforeunload', { cancelable: true })),
      lateWrites: writes.mock.callCount(),
    },
    { wasBlocked: true, hostListenerRetained: true, unloadAllowed: true, lateWrites: 0 },
  );
  assert.equal(listenerAdded.mock.callCount(), 1);
  assert.equal(listenerRemoved.mock.callCount(), 1);
  assert.deepEqual(listenerRemoved.mock.calls[0].arguments, listenerAdded.mock.calls[0].arguments);
});
