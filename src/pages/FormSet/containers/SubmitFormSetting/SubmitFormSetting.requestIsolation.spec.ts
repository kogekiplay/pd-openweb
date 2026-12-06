const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const {
  transformFileSync,
  deferred,
}: import('../../../../../scripts/spec-harness').SpecHarness = require('../../../../../scripts/spec-harness.ts');

const compiled = transformFileSync(`${__dirname}/index.tsx`);
assert.ok(compiled?.code);

test('form settings requests are owned by their effect and stale data cannot write state', async () => {
  type Response = { advancedSetting: { title: string } };
  let scope: { cleanup?: () => void; writes: unknown[] };
  const requests = new Map<string, { response: ReturnType<typeof deferred<Response>>; aborts: number }>();
  const mocks: Record<string, unknown> = {
    react: {
      useEffect: (effect: () => (() => void) | undefined) => {
        const cleanup = effect();
        if (cleanup) scope.cleanup = cleanup;
      },
    },
    'react-use': {
      useSetState: (initial: unknown) => {
        const { writes } = scope;
        return [
          initial,
          (update: { advancedSetting?: unknown }) => {
            if (update.advancedSetting) writes.push(update.advancedSetting);
          },
        ];
      },
    },
    'ming-ui': { LoadDiv: 'loading' },
    'src/api/worksheet': {
      getFormSubmissionSettings: ({ workSheetId }: { workSheetId: string }) => {
        const request = { response: deferred<Response>(), aborts: 0 };
        requests.set(workSheetId, request);
        return Object.assign(request.response.promise, { abort: () => request.aborts++ });
      },
    },
    './OtherSettings': {},
    './style': {},
    './SubmitButtonSettings': {},
  };
  const exports = {} as { default: (props: { worksheetId: string; worksheetInfo: { appId: string } }) => void };
  new Function('exports', 'require', compiled.code!)(exports, (id: string) => mocks[id] || require(id));
  function mount(id: string) {
    scope = { writes: [] };
    exports.default({ worksheetId: id, worksheetInfo: { appId: 'app' } });
    return { ...scope, request: requests.get(id)! };
  }

  const a = mount('A');
  const b = mount('B');
  assert.equal(a.request.aborts, 0, 'mounting B must leave A running');
  b.cleanup?.();
  assert.equal(a.request.aborts, 0);
  assert.equal(b.request.aborts, 1);
  b.request.response.resolve({ advancedSetting: { title: 'B' } });
  a.request.response.resolve({ advancedSetting: { title: 'A' } });
  await Promise.all([a.request.response.promise, b.request.response.promise]);
  assert.deepEqual(a.writes, [{ title: 'A' }]);
  assert.deepEqual(b.writes, []);
  a.cleanup?.();
});
