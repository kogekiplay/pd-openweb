const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const {
  transformFileSync,
}: import('../../../../scripts/spec-harness').SpecHarness = require('../../../../scripts/spec-harness.ts');

const compiled = transformFileSync(__filename.replace('.wave20.spec.ts', '.tsx'))?.code;
assert.ok(compiled);
type Owner = { writes: boolean[]; cleanup?: (() => void) | undefined };

function fixture() {
  const listeners = new Set<() => void>();
  const window: Record<string, (() => void) | undefined> = {};
  let owner: Owner | undefined;
  const root = {
    querySelector: () => ({ getBoundingClientRect: () => ({ top: 50 }) }),
    getBoundingClientRect: () => ({ bottom: 100 }),
    addEventListener: (_name: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_name: string, fn: () => void) => listeners.delete(fn),
  };
  const stubs: Record<string, unknown> = {
    react: {
      useState(value: boolean) {
        const current = owner!;
        return [value, (next: boolean) => current.writes.push(next)];
      },
      useEffect(effect: () => () => void) {
        owner!.cleanup = effect();
      },
    },
    'react-redux': { connect: () => (component: unknown) => component },
    'antd-mobile': { SpinLoading: () => null },
    'src/pages/customPage/components/editWidget/filter/util': { formatFiltersGroup: () => [] },
    'src/pages/customPage/components/editWidget/view/Preview': { View: () => null },
  };
  const exports = {} as { default: (props: object) => unknown };
  new Function('require', 'exports', 'document', 'window', compiled!)(
    (id: string) => stubs[id] ?? require(id),
    exports,
    { querySelector: () => root },
    window,
  );
  function mount(id: string) {
    const current = { writes: [] } as Owner;
    owner = current;
    exports.default({ setting: { id, config: { objectId: 'shared' } }, filterComponents: [] });
    owner = undefined;
    return { writes: current.writes, unmount: current.cleanup!, refresh: window['refresh-shared']! };
  }
  return { mount, window, listeners };
}

for (const removeLatest of [false, true]) {
  test(`duplicate views keep the live refresh owner when ${removeLatest ? 'B' : 'A'} is removed first`, t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const f = fixture();
    const a = f.mount('A');
    const b = f.mount('B');
    assert.notEqual(a.refresh, b.refresh);
    assert.equal(f.listeners.size, 2);
    const [removed, remaining] = removeLatest ? [b, a] : [a, b];
    removed.refresh();
    removed.unmount();
    assert.equal(f.listeners.size, 1);
    assert.equal(f.window['refresh-shared'], remaining.refresh);
    t.mock.timers.tick(100);
    removed.refresh();
    assert.deepEqual(removed.writes, [true, false]);
    remaining.refresh();
    t.mock.timers.tick(100);
    assert.deepEqual(remaining.writes, [true, false, true]);
    remaining.unmount();
    assert.equal(f.listeners.size, 0);
    assert.equal(f.window['refresh-shared'], undefined);
  });
}

test('successive refreshes hold the view hidden until the latest timer finishes', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const f = fixture();
  const owner = f.mount('A');
  owner.refresh();
  t.mock.timers.tick(75);
  owner.refresh();
  t.mock.timers.tick(25);
  for (const scroll of f.listeners) scroll();
  assert.deepEqual(owner.writes, [true, false, false]);
  t.mock.timers.tick(75);
  assert.deepEqual(owner.writes, [true, false, false, true]);
  owner.unmount();
});
