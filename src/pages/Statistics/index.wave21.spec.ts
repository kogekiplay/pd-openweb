import type { SpecHarness } from '../../../scripts/spec-harness';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { transformFileSync, deferred }: SpecHarness = require('../../../scripts/spec-harness.ts');

const compiled = transformFileSync(path.join(__dirname, 'index.tsx'));
assert.ok(compiled?.code);
const compiledModule = { exports: {} };
const load = new Function('require', 'module', 'exports', compiled.code);
function loadComponent<T>(stubs: Record<string, unknown>): T {
  load(
    (request: string): unknown => {
      if (Object.hasOwn(stubs, request)) return stubs[request];
      if (/\.(css|less)$/.test(request)) return {};
      return require(request);
    },
    compiledModule,
    compiledModule.exports,
  );
  return compiledModule.exports as T;
}

type Statistics = {
  props: object;
  state: Record<string, unknown>;
  componentDidMount(): void;
  componentWillUnmount(): void;
};
const timers = new Map<number, () => void>();
let timerId = 0;
let calls = 0;
let aborts = 0;
const { default: Statistics } = loadComponent<{ default: new (props: object) => Statistics }>({
  'ming-ui': {},
  'ming-ui/antd-components': {},
  'ming-ui/components/ClickAway': {},
  './Card': {},
  './api/report': {
    list() {
      calls++;
      return Object.assign(deferred<{ reports: unknown[] }>().promise, { abort: () => aborts++ });
    },
  },
  './api/reportSort': {},
  'src/pages/FormSet/config.js': { permitList: {} },
  'src/pages/FormSet/util.js': { isOpenPermit: () => true },
});
Reflect.set(globalThis, 'md', { global: { Account: {} } });
Reflect.set(globalThis, '_l', (text: string) => text);

function mount() {
  const props = { worksheetId: 'worksheet', isFullScreen: true };
  const component = new Statistics(props);
  Object.assign(component, { props });
  Object.assign(component, {
    setState(patch: Record<string, unknown>, done?: () => void) {
      Object.assign(component.state, patch);
      done?.();
    },
  });
  component.componentDidMount();
  return component;
}

function runTimers() {
  for (const [id, callback] of timers) {
    timers.delete(id);
    callback();
  }
}

const { setTimeout: realSetTimeout, clearTimeout: realClearTimeout } = globalThis;
try {
  Reflect.set(globalThis, 'setTimeout', (callback: () => void, delay: number) => {
    assert.equal(delay, 250);
    timers.set(++timerId, callback);
    return timerId;
  });
  Reflect.set(globalThis, 'clearTimeout', (id: number) => timers.delete(id));

  const early = mount();
  assert.equal(timers.size, 1);
  early.componentWillUnmount();
  const remainingTimers = timers.size;
  runTimers();
  assert.deepEqual({ remainingTimers, calls }, { remainingTimers: 0, calls: 0 });

  const mounted = mount();
  assert.equal(calls, 0);
  runTimers();
  runTimers();
  assert.equal(calls, 1);
  mounted.componentWillUnmount();
  assert.equal(aborts, 1);
} finally {
  Reflect.set(globalThis, 'setTimeout', realSetTimeout);
  Reflect.set(globalThis, 'clearTimeout', realClearTimeout);
}
