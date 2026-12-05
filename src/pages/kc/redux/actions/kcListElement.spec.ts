import type { SpecHarness } from '../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const harness: SpecHarness = require('../../../../../scripts/spec-harness.ts');
function load(file: string) {
  const code = harness.transformFileSync(path.join(__dirname, file))?.code;
  assert.ok(code);
  const module = { exports: {} };
  new Function('module', 'exports', 'require', '$', '_l', code)(
    module, module.exports,
    (name: string) => name.endsWith('constant/enum') ? load('../../constant/enum.ts') : name.startsWith('.') || name.startsWith('src/') ? {} : require(name),
    (element: { height: number }) => ({ height: () => element.height }),
    (text: string) => text,
  );
  return module.exports;
}

const { default: reducer } = load('../reducers.ts') as { default: (state: unknown, action: object) => object };
const state = reducer(undefined, { type: 'init' });
assert.equal(Object.hasOwn(state, 'kcListElement'), false);
const viewport = { scrollTop: 60, scrollHeight: 200, height: 100 };
const element = {
  querySelector(selector: string) {
    assert.equal(selector, '.kclistScrollContent .scroll-viewport');
    return viewport;
  },
};
type ViewportContainer = typeof element;
const list = Array.from({ length: 10 }, (_, index) => ({ id: String(index) }));
const getState = () => ({ kc: { list, totalCount: 20 } });
const anotherGetState = () => getState();
let loads = 0;
const dispatch = (value: unknown) => {
  assert.equal(typeof value, 'function');
  loads++;
};
type Thunk<T> = (send: typeof dispatch, state: typeof getState) => T;
type Register = (value: ViewportContainer) => Thunk<() => void>;
const { registerKcListElement, triggerLoadMoreNodes } = load('kcAction.ts') as {
  registerKcListElement: Register;
  triggerLoadMoreNodes: () => Thunk<void>;
};
const check = triggerLoadMoreNodes();
const unregister = registerKcListElement(element)(dispatch, getState);
check(dispatch, getState);
assert.equal(loads, 0, 'at exactly 40 px from the bottom, no next page');
viewport.scrollTop++;
check(dispatch, getState);
assert.equal(loads, 1);
check(dispatch, anotherGetState);
assert.equal(loads, 1);
const unregisterReplacement = registerKcListElement({ ...element })(dispatch, getState);
unregister();
check(dispatch, getState);
assert.equal(loads, 2, 'old ref cleanup keeps the replacement');
unregisterReplacement();
check(dispatch, getState);
assert.equal(loads, 2);
