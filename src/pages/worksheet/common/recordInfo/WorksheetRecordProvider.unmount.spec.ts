const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const {
  transformFileSync,
  deferred,
}: import('../../../../../scripts/spec-harness').SpecHarness = require('../../../../../scripts/spec-harness.ts');

const compiled = transformFileSync(`${__dirname}/WorksheetRecordProvider.tsx`);
assert.ok(compiled?.code);

async function runRequests(unmount: boolean) {
  const metadata = deferred<{ appId: string; entityName: string }>();
  const record = deferred<{ appId: string; formData: { value: string }[] }>();
  const mocks: Record<string, unknown> = {
    'src/api/worksheet': { getWorksheetInfo: () => metadata.promise },
    'worksheet/api': { getRowDetail: () => record.promise },
  };
  type Provider = {
    setState: (state: unknown) => void;
    componentDidMount: () => void;
    componentWillUnmount?: () => void;
  };
  const exports = {} as { default: (wrapped: () => null) => new (props: object) => Provider };
  new Function('exports', 'require', compiled.code!)(exports, (id: string) => mocks[id] || require(id));
  const Provider = exports.default(() => null);
  const writes: unknown[] = [];
  for (const props of [{ loadWorksheetInfo: true }, { loadWorksheetRecord: true }]) {
    const instance = new Provider({ ...props, worksheetId: 'sheet', rowId: 'row' });
    instance.setState = state => {
      writes.push(state);
    };
    instance.componentDidMount();
    if (unmount) instance.componentWillUnmount?.();
  }
  metadata.resolve({ appId: 'app', entityName: 'Sheet' });
  record.resolve({ appId: 'app', formData: [{ value: 'record' }] });
  await Promise.all([metadata.promise, record.promise]);
  return writes;
}

test('unmount invalidates both worksheet metadata and record detail responses', async () => {
  assert.deepEqual(await runRequests(true), []);
});

test('mounted providers still commit each response', async () => {
  assert.deepEqual(await runRequests(false), [
    { loading: false, worksheetinfo: { appId: 'app', entityName: 'Sheet' } },
    { loading: false, worksheetinfo: { appId: 'app', formData: [{ value: 'record' }] } },
  ]);
});
