const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { test } = require('node:test');
const { transformSync } = require('../../../../../scripts/spec-harness.ts');

const filename = path.join(__dirname, 'index.tsx');
const source = fs.readFileSync(filename, 'utf8');
const boundary = '  const renderStepItem = () => {';
assert.ok(source.includes(boundary));
const instrumented = source.replace(boundary, `  return { getList, refreshList };\n${boundary}`);
const { code } = transformSync(instrumented, { filename });
const execute = new Function('exports', 'require', 'md', 'alert', '_l', code);

function fixture(getTodoList2: (args: { complete?: boolean }) => Promise<unknown[]>) {
  const detail: string[] = [];
  const errors: string[] = [];
  const loading: unknown[] = [];
  let stateIndex = 0;
  const modules: Record<string, unknown> = {
    react: {
      lazy: () => null,
      useState: (value: unknown) => [value, stateIndex++ === 0 ? (next: unknown) => loading.push(next) : () => {}],
      useRef: () => ({ current: null }),
      useEffect: () => {},
    },
    'src/pages/workflow/api/instanceVersion': {
      getTodoList2,
      get2({ id }: { id: string }) {
        detail.push(id);
        return Promise.resolve({ works: [], backFlowNodes: [] });
      },
    },
    'src/utils/app': { getTranslateInfo: () => ({}) },
    'src/utils/common': { browserIsMobile: () => false },
    lodash: require('lodash'),
  };
  const exports: {
    default?: (props: object) => { getList(): Promise<unknown[]>; refreshList(id?: string): Promise<void> };
  } = {};
  execute(
    exports,
    (name: string) => modules[name] || {},
    { global: { Account: { accountId: 'account' } } },
    (error: string) => errors.push(error),
    (text: string) => text,
  );
  assert.ok(exports.default);
  return { ...exports.default({ worksheetId: 'sheet', recordId: 'record' }), loading, detail, errors };
}

test('a single pending workflow resolves the list and opens its detail once', async () => {
  const pending = {
    id: 'pending',
    process: { id: 'process', name: 'Process' },
    flowNode: { id: 'step', name: 'Step' },
  };
  const { getList, refreshList, loading, detail } = fixture(async ({ complete }) => (complete ? [] : [pending]));
  assert.deepEqual(await getList(), [pending]);
  assert.deepEqual(loading, [true, false]);
  await refreshList('pending');
  assert.deepEqual(detail, ['pending']);
});

test('either list request can reject and releases the loading state', async () => {
  for (const failingCompleted of [false, true]) {
    const issue = new Error('network');
    const { getList, refreshList, loading, detail, errors } = fixture(async ({ complete }) => {
      if (Boolean(complete) === failingCompleted) throw issue;
      return [];
    });
    await assert.rejects(getList(), issue);
    await refreshList();
    assert.deepEqual(loading, [true, false, true, false]);
    assert.deepEqual(detail, []);
    assert.equal(errors.length, 1);
  }
});
