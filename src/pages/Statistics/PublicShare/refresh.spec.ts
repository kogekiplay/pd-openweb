const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const {
  deferred,
  transformFileSync,
}: import('../../../../scripts/spec-harness').SpecHarness = require('../../../../scripts/spec-harness.ts');

type Reply = { resultCode: number; data: { appId: string; projectId: string; clientId: string } };
const reply = (id: string): Reply => ({
  resultCode: 1,
  data: { appId: id, projectId: `project-${id}`, clientId: `client-${id}` },
});

async function main() {
  const entityCalls: Array<ReturnType<typeof deferred<Reply>>> = [];
  const languageCalls: Array<ReturnType<typeof deferred<void>>> = [];
  const effects: unknown[][] = [];
  const window = {
    appInfo: { id: 'initial' },
    get clientId() {
      return 'prior-client';
    },
    set clientId(value: string) {
      effects.push(['client', value]);
    },
  };
  const code = transformFileSync(path.join(__dirname, 'index.tsx'))?.code;
  assert.ok(code);
  const moduleLike = { exports: {} };
  const imports: Record<string, unknown> = {
    'src/api/appManagement': {
      getEntityShareById: (options: object) => {
        effects.push(['request', options]);
        const call = deferred<Reply>();
        entityCalls.push(call);
        return call.promise;
      },
    },
    'src/common/preall': (_type: unknown, config: object) => effects.push(['preall', config]),
    'src/utils/app': {
      shareGetAppLangDetail: (config: object) => {
        effects.push(['language', config]);
        const call = deferred<void>();
        languageCalls.push(call);
        return call.promise;
      },
    },
    'src/utils/common': { getRequest: () => ({}) },
    'react-dom/client': { createRoot: () => ({ render() {} }) },
  };
  new Function(
    'module',
    'exports',
    'require',
    'window',
    'location',
    'document',
    'sessionStorage',
    'safeLocalStorageSetItem',
    code,
  )(
    moduleLike,
    moduleLike.exports,
    (name: string) =>
      Object.hasOwn(imports, name)
        ? imports[name]
        : ['react', 'react/jsx-runtime', 'lodash', 'classnames'].includes(name)
          ? require(name)
          : {},
    window,
    { pathname: '/share/id' },
    { getElementById: () => ({}) },
    { getItem: () => 'stored-client', setItem: (...args: unknown[]) => effects.push(['session', ...args]) },
    (...args: unknown[]) => effects.push(['storage', ...args]),
  );
  const { default: PublicShare } = moduleLike.exports as {
    default: new (props: object) => {
      state: { data?: Reply; loading: boolean; errorCode?: number };
      setState: (patch: object) => void;
      refreshShareInfo: (options?: { showLoading: boolean }) => Promise<void> | undefined;
      componentWillUnmount: () => void;
    };
  };
  const view = new PublicShare({});
  view.setState = patch => {
    effects.push(['state', patch]);
    view.state = { ...view.state, ...patch };
  };
  const a = view.refreshShareInfo();
  const b = view.refreshShareInfo({ showLoading: true });
  const [requestA, requestB] = entityCalls;
  assert.ok(requestA && requestB);
  requestB.resolve(reply('B'));
  await Promise.resolve();
  const [languageB] = languageCalls;
  assert.ok(languageB);
  assert.deepEqual(effects.slice(-5), [
    ['storage', 'currentProjectId', 'project-B'],
    ['preall', { allowNotLogin: true, requestParams: { projectId: 'project-B' } }],
    ['client', 'client-B'],
    ['session', 'id', 'client-B'],
    ['language', { appId: 'B', projectId: 'project-B' }],
  ]);
  languageB.resolve();
  await b;
  assert.equal(view.state.loading, false);
  const beforeStale = effects.length;
  requestA.resolve(reply('A'));
  await a;
  assert.equal(effects.length, beforeStale);
  assert.equal(view.state.data?.data.appId, 'B');
  assert.equal(window.appInfo.id, 'B');

  const c = view.refreshShareInfo();
  const d = view.refreshShareInfo();
  const [, , requestC, requestD] = entityCalls;
  assert.ok(requestC && requestD);
  requestD.resolve(reply('D'));
  await Promise.resolve();
  const languageD = languageCalls.at(-1);
  assert.ok(languageD && languageD !== languageB);
  view.componentWillUnmount();
  const beforeLate = effects.length;
  requestC.resolve(reply('late'));
  languageD.resolve();
  await Promise.all([c, d]);
  assert.equal(effects.length, beforeLate);
  assert.equal(window.appInfo.id, 'D');
  assert.equal(view.state.data?.data.appId, 'B');
  assert.equal(view.refreshShareInfo(), undefined);
  assert.equal(entityCalls.length, 4);
  console.log('Public chart applies only the current response and discards all late writes after unmount');
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
