const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const {
  transformFileSync,
  deferred,
}: import('../../../../../../../../../scripts/spec-harness').SpecHarness = require('../../../../../../../../../scripts/spec-harness.ts');

const compiled = transformFileSync(`${__dirname}/useSheetList.ts`);
assert.ok(compiled?.code);

const { setImmediate: flush }: typeof import('node:timers/promises') = require('node:timers/promises');
type Worksheet = { workSheetId: string; workSheetName: string };

function mount() {
  const requests = new Map<string, ReturnType<typeof deferred<Worksheet[]>>>();
  const writes: unknown[] = [];
  let cleanup: (() => void) | undefined;
  const dispatch = (action: unknown) => writes.push(action);
  const mocks: Record<string, unknown> = {
    react: {
      useMemo: (factory: () => unknown) => factory(),
      useEffect: (effect: () => (() => void) | undefined) => {
        cleanup?.();
        cleanup = effect();
      },
    },
    'src/api/homeApp': {
      getWorksheetsByAppId: ({ appId }: { appId: string }) => {
        const request = deferred<Worksheet[]>();
        requests.set(appId, request);
        return request.promise;
      },
    },
    'src/utils/app': { getTranslateInfo: () => ({}) },
    '../../store/actions': {
      setAllWorksheetList: (send: typeof dispatch, list: { worksheetId: string }[]) =>
        send(['worksheets', list.map(sheet => sheet.worksheetId)]),
      setWorksheetIsLoaded: (send: typeof dispatch, { loaded }: { loaded: boolean }) => send(['loaded', loaded]),
    },
  };
  const exports = {} as { useSheetList: (props: { appId: string; dispatch: typeof dispatch }) => void };
  new Function('exports', 'require', compiled.code!)(exports, (id: string) => mocks[id]);
  return { render: (appId: string) => exports.useSheetList({ appId, dispatch }), requests, writes };
}

test('switching apps prevents an older successful request from replacing the current worksheets', async () => {
  const { render, requests, writes } = mount();
  render('A');
  render('B');
  requests.get('B')!.resolve([{ workSheetId: 'B', workSheetName: 'B' }]);
  await flush();
  requests.get('A')!.resolve([{ workSheetId: 'A', workSheetName: 'A' }]);
  await flush();
  assert.deepEqual(writes, [
    ['worksheets', ['B']],
    ['loaded', true],
  ]);
});

test('only the current failure clears the worksheet list and ends loading', async () => {
  const { render, requests, writes } = mount();
  render('A');
  render('B');
  requests.get('A')!.reject(new Error('stale request failed'));
  await flush();
  assert.deepEqual(writes, []);
  requests.get('B')!.reject(new Error('active request failed'));
  await flush();
  assert.deepEqual(writes, [
    ['worksheets', []],
    ['loaded', true],
  ]);
});
