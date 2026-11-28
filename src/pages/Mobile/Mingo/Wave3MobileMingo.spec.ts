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

test('the same mobile Mingo shell loads the new route session and updates the history selection', () => {
  const React: typeof import('react') = require('react');
  const slots: unknown[] = [];
  const effects: (() => void)[] = [];
  let cursor = 0;
  let route = { pathname: '/tenant/mobile/mingo/first', search: '' };
  let pageMounts = 0;
  const classList = {
    add: () => {
      pageMounts += 1;
    },
    remove: () => {},
  };
  window = {
    location: route,
    matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }),
  };
  document = { documentElement: { classList }, body: { classList: { add() {}, remove() {} } } };
  md = { global: { Account: { projects: [] } } };
  localStorage = { getItem: () => null };

  function useSlot<T>(create: () => T): { current: T } {
    const index = cursor++;
    if (!(index in slots)) slots[index] = { current: create() };
    return slots[index] as { current: T };
  }
  function changed(previous: readonly unknown[] | undefined, next: readonly unknown[]): boolean {
    return (
      !previous || previous.length !== next.length || next.some((value, index) => !Object.is(value, previous[index]))
    );
  }

  const Leaf = () => null;
  const AgentBusProvider = () => null;
  const SessionHistory = () => null;
  const Welcome = () => null;
  const utils = load<unknown>('src/pages/Mobile/Mingo/core/utils.ts', {
    'src/utils/project': { getCurrentProject: () => ({}) },
  });
  const { default: Mingo } = load<{ default: () => import('react').ReactElement }>('src/pages/Mobile/Mingo/index.tsx', {
    react: {
      useState<T>(initial: T | (() => T)) {
        const slot = useSlot(() => (typeof initial === 'function' ? (initial as () => T)() : initial));
        return [
          slot.current,
          (value: T | ((old: T) => T)) => {
            slot.current = typeof value === 'function' ? (value as (old: T) => T)(slot.current) : value;
          },
        ];
      },
      useRef<T>(initial: T) {
        return useSlot(() => initial);
      },
      useCallback<T>(callback: T, deps: readonly unknown[]) {
        const slot = useSlot(() => ({ callback, deps }));
        if (changed(slot.current.deps, deps)) slot.current = { callback, deps };
        return slot.current.callback;
      },
      useEffect(effect: () => void, deps: readonly unknown[]) {
        const slot = useSlot<readonly unknown[] | undefined>(() => undefined);
        if (changed(slot.current, deps)) effects.push(effect);
        slot.current = deps;
      },
    },
    'react-router': { useLocation: () => route },
    'antd-mobile': {},
    'ming-ui': { Icon: Leaf, LoadDiv: Leaf },
    'src/components/Agent/agentBus': { AgentBusProvider },
    'src/components/Agent/agentService': {},
    'src/components/Agent/anonymous': {},
    'src/components/Agent/ChatPanel': Leaf,
    'src/components/Mingo/ChatBot/components/buildRecommender': {
      useDailyBuildSuggestions: () => ({ nextSuggestion: '', randomSamples: [] }),
    },
    'src/components/Mingo/ChatBot/components/tryTryList': { TRY_TRY_LIST: [{ id: 1, text: 'Help' }] },
    'src/utils/common': {},
    './components/Header': Leaf,
    './components/OverviewPopup': { __esModule: true, default: Leaf, OverviewController: Leaf },
    './components/SessionHistory': SessionHistory,
    './components/Welcome': Welcome,
    './core/style': { __esModule: true, default: Leaf, MobileMingoGlobalStyle: Leaf },
    './core/utils': utils,
    './services/chooseImage': {},
  });
  Reflect.set(globalThis, '_l', (text: string) => text);
  const shell = Mingo().type as () => import('react').ReactElement;
  function render() {
    cursor = 0;
    const tree = shell();
    for (const effect of effects.splice(0)) effect();
    return tree;
  }
  type Props = { children?: unknown; currentSessionId?: string };
  function element(tree: unknown, type: unknown): import('react').ReactElement<Props> | undefined {
    if (Array.isArray(tree)) return tree.map(child => element(child, type)).find(Boolean);
    if (!React.isValidElement<Props>(tree)) return undefined;
    return tree.type === type ? tree : element(tree.props.children, type);
  }

  const first = render();
  assert.equal(window.mingoInitialSessionId, 'first');
  assert.equal(element(first, SessionHistory)?.props.currentSessionId, 'first');
  assert.equal(element(first, AgentBusProvider)?.key, '0');
  delete window.mingoInitialSessionId; // ChatPanel consumes the session handoff when it mounts.

  route = { pathname: '/tenant/mobile/mingo/second%2Fsession', search: '' };
  render();
  const second = render();
  assert.equal(window.mingoInitialSessionId, 'second/session');
  assert.equal(element(second, SessionHistory)?.props.currentSessionId, 'second/session');
  assert.equal(element(second, AgentBusProvider)?.key, '1');

  route = { pathname: '/tenant/mobile/mingo', search: '?sessionId=third' };
  render();
  assert.equal(element(render(), SessionHistory)?.props.currentSessionId, 'third');
  assert.equal(window.mingoInitialSessionId, 'third');

  route = { pathname: '/tenant/mobile/mingo', search: '' };
  render();
  const home = render();
  assert.ok(element(home, Welcome));
  assert.equal(element(home, SessionHistory)?.props.currentSessionId, '');
  assert.equal(window.mingoInitialSessionId, undefined);
  assert.equal(pageMounts, 1);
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
