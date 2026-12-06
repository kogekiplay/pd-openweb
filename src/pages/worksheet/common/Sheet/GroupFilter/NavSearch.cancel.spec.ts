const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const {
  transformFileSync,
}: import('../../../../../../scripts/spec-harness').SpecHarness = require('../../../../../../scripts/spec-harness.ts');

const compiled = transformFileSync(`${__dirname}/NavSearch.tsx`);
assert.ok(compiled?.code);

function mount(keywords: string) {
  const commits: string[] = [];
  const updates: string[] = [];
  const cleanups: (() => void)[] = [];
  const input = { value: 'queued' };
  const controls: {
    onChange?: (event: { target: typeof input }) => void;
    clear?: () => void;
  } = {};
  const jsx = (tag: unknown, props: { icon?: string; onChange?: typeof controls.onChange; onClick?: () => void }) => {
    if (tag === 'input' && props.onChange) controls.onChange = props.onChange;
    if (props.icon === 'cancel' && props.onClick) controls.clear = props.onClick;
  };
  const mocks: Record<string, unknown> = {
    react: {
      useCallback: (callback: unknown) => callback,
      useMemo: (factory: () => unknown) => factory(),
      useEffect: (effect: () => () => void) => cleanups.push(effect()),
      useRef: () => ({ current: input }),
    },
    'react/jsx-runtime': { jsx, jsxs: jsx },
    'ming-ui': { Icon: 'icon' },
  };
  const exports = {} as { default: (props: object) => void };
  new Function('exports', 'require', '_l', compiled.code!)(exports, (id: string) => mocks[id] || require(id), String);
  exports.default({
    isOpenGroup: true,
    keywords,
    setKeywords: (value: string) => commits.push(value),
    updateFilter: (id: string) => updates.push(id),
  });

  return {
    input,
    commits,
    updates,
    queue: () => controls.onChange!({ target: input }),
    clear: () => controls.clear!(),
    unmount: () => cleanups.forEach(cleanup => cleanup()),
  };
}

test('unmount cancels a queued search', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'] });
  const search = mount('');
  search.queue();
  search.unmount();
  t.mock.timers.tick(500);
  assert.deepEqual(search.commits, []);
  assert.deepEqual(search.updates, []);
});

test('clearing a search cancels its queued update', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'] });
  const search = mount('previous');
  search.queue();
  search.clear();
  t.mock.timers.tick(500);
  assert.equal(search.input.value, '');
  assert.deepEqual(search.commits, ['']);
  assert.deepEqual(search.updates, ['']);
});
