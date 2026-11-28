const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const {
  ROOT,
  readSource,
  transformFileSync,
}: import('../../../../scripts/spec-harness').SpecHarness = require('../../../../scripts/spec-harness.ts');
const { runRecordDeletion } =
  require('../components/RecordInfo/RecordAction/deleteRequest.ts') as typeof import('../components/RecordInfo/RecordAction/deleteRequest');

function load<T>(path: string, imports: Record<string, unknown>): T {
  const code = transformFileSync(`${ROOT}/${path}`)?.code;
  assert.ok(code);
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', code)(mod, mod.exports, (name: string) =>
    name in imports ? imports[name] : require(name),
  );
  return mod.exports as T;
}

test('share, builder and help routes parse with a tenant prefix', () => {
  const { getInitialSessionId, isHelpRoute } = load<{
    getInitialSessionId(input: { pathname: string; search: string }): string;
    isHelpRoute(path: string): boolean;
  }>('src/pages/Mobile/Mingo/core/utils.ts', { 'src/utils/project': {} });
  assert.equal(
    getInitialSessionId({ pathname: '/tenant/mobile/mingo/hello%2Fworld', search: '?key=ignored' }),
    'hello/world',
  );
  assert.equal(getInitialSessionId({ pathname: '/mobile/mingo/create-app/key1', search: '' }), 'key1');
  assert.equal(getInitialSessionId({ pathname: '/mobile/mingo/create-app', search: '?key=query-id' }), 'query-id');
  assert.equal(getInitialSessionId({ pathname: '/mobile/mingo', search: '?sessionId=query-id' }), 'query-id');
  assert.equal(getInitialSessionId({ pathname: '/mobile/mingo/%BA', search: '' }), '%BA');
  assert.equal(isHelpRoute('/tenant/embed/mingo/help/'), true);
  const routes = readSource(ROOT, 'src/pages/Mobile/config.ts');
  assert.match(routes, /path: '\/mobile\/mingo\/:sessionId\?'/);
  assert.match(routes, /path: '\/embed\/mingo\/help'/);
});

test('native app selection accepts both object shapes and reports when H5 must fall back', () => {
  type Chosen = { id: string; name: string; projectId?: string };
  let nativeAvailable = true;
  let chosen: Chosen | undefined;
  let finished = 0;
  const { normalizeSelectedApp, chooseMingoApp } = load<{
    normalizeSelectedApp(value: unknown): Chosen | null;
    chooseMingoApp(projectId: string, onChoose: (app: Chosen) => void, onFinish: () => void): boolean;
  }>('src/pages/Mobile/Mingo/services/chooseImage.ts', {
    'src/utils/services/project': {
      compatibleMDJS(
        method: string,
        options: { showAppList: number; projectId: string; success(value: unknown): void },
        _fallback: unknown,
        app: () => void,
      ) {
        assert.equal(method, 'chooseImage');
        assert.equal(options.showAppList, 2);
        assert.equal(options.projectId, 'org');
        if (nativeAvailable) {
          app();
          options.success({ app: { appId: 'selected', appName: 'App', projectId: 'org' } });
        }
      },
    },
  });
  assert.equal(
    chooseMingoApp(
      'org',
      app => {
        chosen = app;
      },
      () => {
        finished += 1;
      },
    ),
    true,
  );
  assert.deepEqual(chosen, { id: 'selected', name: 'App', projectId: 'org' });
  assert.equal(finished, 1);
  assert.equal(normalizeSelectedApp({ id: 'id', name: 'Name' })?.name, 'Name');
  assert.equal(normalizeSelectedApp({ id: 'id' }), null);
  nativeAvailable = false;
  assert.equal(
    chooseMingoApp(
      'org',
      () => assert.fail('No native result'),
      () => {},
    ),
    false,
  );
});

test('deleting the same record is single-flight through a rejection and other records remain independent', async () => {
  let calls = 0;
  let rejectRequest = (_error: Error) => {};
  const first = runRecordDeletion('sheet', 'row', () => {
    calls += 1;
    return new Promise((_, reject) => {
      rejectRequest = reject;
    });
  });
  const retry = async () => {
    calls += 1;
  };
  await runRecordDeletion('sheet', 'row', retry);
  assert.equal(calls, 1);
  await runRecordDeletion('sheet', 'different', retry);
  assert.equal(calls, 2);
  rejectRequest(new Error('offline'));
  await assert.rejects(first, /offline/);
  await runRecordDeletion('sheet', 'row', retry);
  assert.equal(calls, 3);
});
