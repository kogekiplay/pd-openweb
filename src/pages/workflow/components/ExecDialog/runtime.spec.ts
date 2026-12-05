const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const {
  transformFileSync,
  deferred,
}: import('../../../../../scripts/spec-harness.ts').SpecHarness = require('../../../../../scripts/spec-harness.ts');

interface DialogFixture {
  state: { worksheetLoading: boolean; worksheetId?: string; data: { app?: { id: string } } };
  setState(change: object): void;
  componentDidMount(): void;
  componentDidUpdate(): void;
  componentWillUnmount(): void;
}

function loadDialog(mocks: Record<string, unknown>, window: Record<string, unknown> = {}) {
  const code = transformFileSync(`${__dirname}/index.tsx`)?.code;
  assert.ok(code);
  const moduleLike = { exports: {} };
  new Function('module', 'exports', 'require', 'window', 'md', 'alert', code)(
    moduleLike,
    moduleLike.exports,
    (name: string) =>
      Object.hasOwn(mocks, name)
        ? { __esModule: true, default: mocks[name] }
        : name === './config'
          ? { STATUS_ERROR_MESSAGE: { 30006: 'Forbidden' } }
          : name === 'src/utils/app'
            ? { getTranslateInfo: () => ({}) }
            : name === 'src/utils/project'
              ? { addBehaviorLog: () => {} }
              : ['react', 'react/jsx-runtime', 'lodash', 'prop-types'].includes(name)
                ? require(name)
                : {},
    window,
    { global: { Account: { lang: 'en' } } },
    () => {},
  );
  return (moduleLike.exports as { default: new (props: object) => DialogFixture }).default;
}

function mount(Dialog: ReturnType<typeof loadDialog>, identity = 'A') {
  const events: string[] = [];
  const props = (id: string) => ({
    id,
    workId: `work-${id}`,
    onRead: () => events.push(`read:${id}`),
    onSave: () => events.push(`save:${id}`),
    onError: () => events.push(`error:${id}`),
    onClose: () => events.push(`close:${id}`),
  });
  const dialog = new Dialog(props(identity));
  dialog.setState = change => Object.assign(dialog.state, change);
  dialog.componentDidMount();
  return { dialog, events, props };
}
const tick = () => new Promise<void>(resolve => setImmediate(resolve));
const detail = (id: string) => ({
  status: 1,
  app: { id, name: id },
  flowNode: { id: 'node', name: id },
  backFlowNodes: [],
  works: [],
  currentWork: {},
  currentWorkItem: { operationTime: 'today' },
});

test('permission rejection leaves loading and reports the error once', async () => {
  const permit = deferred<unknown>();
  const Dialog = loadDialog(
    {
      '../../api/instanceVersion': { get: () => Promise.resolve(detail('A')) },
      'src/api/worksheet': { getWorkItem: async () => ({ worksheetId: 'A' }), getSwitchPermit: () => permit.promise },
    },
    { 'langData-A': [] },
  );
  const { dialog, events } = mount(Dialog);
  await tick();
  assert.equal(dialog.state.worksheetLoading, true);
  permit.reject(new Error('permit unavailable'));
  await tick();
  assert.equal(dialog.state.worksheetLoading, false);
  assert.deepEqual(events, ['read:A', 'save:A', 'error:A']);
});

test('switching work IDs invalidates language awaits and worksheet lookups', async () => {
  const language = deferred<{ items: unknown[] }>();
  const worksheet = deferred<unknown>();
  const Dialog = loadDialog(
    {
      '../../api/instanceVersion': { get: ({ id }: { id: string }) => Promise.resolve(detail(id)) },
      'src/api/homeApp': { getAppLangInfo: async () => ({ appLangId: 'lang', version: 1 }) },
      'src/api/appManagement': { getAppLangDetail: () => language.promise },
      'src/api/worksheet': {
        getWorkItem: ({ instanceId }: { instanceId: string }) =>
          instanceId === 'A' ? worksheet.promise : Promise.resolve({ worksheetId: 'B' }),
        getSwitchPermit: async () => [],
      },
    },
    { 'langData-B': [] },
  );
  const { dialog, events, props } = mount(Dialog);
  await tick();
  Object.assign(dialog, { props: props('B') });
  dialog.componentDidUpdate();
  await tick();
  language.resolve({ items: [] });
  worksheet.resolve({});
  await tick();
  assert.deepEqual(events, ['read:B', 'save:B']);
  assert.equal(dialog.state.data.app?.id, 'B');
  assert.equal(dialog.state.worksheetId, 'B');
});

test('unmount prevents late denial, read, and permission error callbacks', async () => {
  const node = deferred<unknown>();
  const permit = deferred<unknown>();
  const Dialog = loadDialog({
    '../../api/instanceVersion': { get: () => node.promise },
    'src/api/worksheet': { getWorkItem: async () => ({ worksheetId: 'A' }), getSwitchPermit: () => permit.promise },
  });
  const { dialog, events } = mount(Dialog);
  await tick();
  dialog.componentWillUnmount();
  node.resolve({ status: 30006 });
  permit.reject(new Error('late'));
  await tick();
  assert.deepEqual(events, []);
});
