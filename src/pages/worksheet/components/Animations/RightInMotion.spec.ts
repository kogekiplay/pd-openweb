const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const {
  transformFileSync,
}: import('../../../../../scripts/spec-harness').SpecHarness = require('../../../../../scripts/spec-harness.ts');

const code = transformFileSync(`${__dirname}/RightInMotion.tsx`)?.code;
assert.ok(code);

test('RightInMotion schedules one update and clears pending work on unmount', () => {
  let nextTimer = 0;
  const timers = new Map<number, { callback: () => void; delay: number; repeat: boolean }>();
  const schedule = (callback: () => void, delay: number, repeat: boolean) => {
    const id = ++nextTimer;
    timers.set(id, { callback, delay, repeat });
    return id;
  };
  const clear = (id: number) => timers.delete(id);
  const fire = () => {
    for (const [id, timer] of [...timers]) {
      if (!timer.repeat) timers.delete(id);
      timer.callback();
    }
  };
  let writes = 0;
  let effect: (() => (() => void) | undefined) | undefined;
  const react = {
    useState: (value: boolean) => [
      value,
      () => {
        writes++;
      },
    ],
    useRef: (current: object) => ({ current }),
    useEffect: (callback: typeof effect) => {
      effect = callback;
    },
  };
  const moduleStub = { exports: {} as { default: (props: { visible: boolean; duration: number }) => unknown } };
  new Function('exports', 'require', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', code)(
    moduleStub.exports,
    (name: string) => {
      if (name === 'react') return react;
      if (name === 'styled-components') return { div: () => 'div' };
      return require(name);
    },
    (callback: () => void, delay: number) => schedule(callback, delay, false),
    clear,
    (callback: () => void, delay: number) => schedule(callback, delay, true),
    clear,
  );
  const render = (visible: boolean) => {
    moduleStub.exports.default({ visible, duration: 300 });
    assert.ok(effect);
    return effect();
  };

  const cleanOpening = render(true);
  assert.deepEqual(
    [...timers.values()].map(timer => timer.delay),
    [0],
  );
  fire();
  assert.equal(writes, 1);
  assert.equal(timers.size, 0);
  cleanOpening?.();

  const cleanClosing = render(false);
  assert.deepEqual(
    [...timers.values()].map(timer => timer.delay),
    [300],
  );
  cleanClosing?.();
  assert.equal(timers.size, 0);
  fire();
  assert.equal(writes, 1, 'the closing timer cannot write after unmount');
});
