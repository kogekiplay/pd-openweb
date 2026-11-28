const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const {
  ROOT,
  transformFileSync,
}: import('../../../../../scripts/spec-harness').SpecHarness = require('../../../../../scripts/spec-harness.ts');
const portal = require('./LoginInfo.util.ts') as typeof import('./LoginInfo.util');
const { normalizeExternalUser } =
  require('../../../../ming-ui/functions/dialogSelectExternalUser/user.ts') as typeof import('../../../../ming-ui/functions/dialogSelectExternalUser/user');
const pat =
  require('../../../Personal/personalAccessToken/apiScope.ts') as typeof import('../../../Personal/personalAccessToken/apiScope');
const { getPersonalDrawerTarget } =
  require('../../../chat/containers/SettingDrawer/personalDrawerTarget.ts') as typeof import('../../../chat/containers/SettingDrawer/personalDrawerTarget');

function load<T>(path: string, imports: Record<string, unknown>): T {
  const code = transformFileSync(`${ROOT}/${path}`)?.code;
  assert.ok(code);
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', '_l', code)(
    (name: string) => (name in imports ? imports[name] : require(name)),
    mod,
    mod.exports,
    (text: string) => text,
  );
  return mod.exports as T;
}

test('portal logs use distinct tabs and clear loading when a request rejects', async () => {
  const query = { ...portal.DEFAULT_LOG_FILTER, searchValue: '  Member ' };
  const login = portal.createActionLogParams('app', 'login', query, 50);
  assert.equal('logType' in login, false);
  assert.equal(login.fullnameOrMobilePhone, 'Member');
  assert.equal(portal.createActionLogParams('app', 'manage', query, 50).logType, 110);
  assert.deepEqual(
    portal.normalizeLogRows([{ date: '2026-11-29' }], 'manage', 2, date => `local:${date}`),
    [{ date: 'local:2026-11-29', rowid: 'manage-2-0' }],
  );
  const effects: (() => (() => void) | undefined)[] = [];
  const loads: boolean[] = [];
  let stateCall = 0;
  const fakeReact = {
    useEffect: (effect: () => (() => void) | undefined) => effects.push(effect),
    useRef: (initial: unknown) => ({ current: initial }),
    useState: (initial: unknown) => {
      const index = stateCall++;
      return [
        initial,
        (value: unknown) => {
          if (index === 1) loads.push(Boolean(value));
        },
      ];
    },
  };
  const identity = <T>(value: T) => value;
  let rejectRequest = (_error: Error) => {};
  let aborted = 0;
  const { default: LoginInfo } = load<{ default(props: { appId: string }): unknown }>(
    'src/pages/Role/PortalCon/components/LoginInfo.tsx',
    {
      react: fakeReact,
      'react-use': { useSetState: (value: unknown) => [value, () => {}] },
      'styled-components': { div: () => 'div' },
      'ming-ui': { Icon: 'i', MdAntDateRangePicker: 'span' },
      'ming-ui/components/AutoSize': identity,
      'src/api/externalPortal': {
        getUserActionLogs: () =>
          Object.assign(
            new Promise((_resolve, reject) => {
              rejectRequest = reject;
            }),
            {
              abort: () => {
                aborted += 1;
              },
            },
          ),
      },
      'src/pages/Role/PortalCon/tabCon/portalComponent/PortalTable': 'table',
      'src/utils/platform/runtime/timeZone': { dateConvertToUserZone: identity },
      '../tabCon/util': { pageSize: 50 },
      './LoginInfo.util': portal,
      './LoginInfoColumns': { getLogColumns: () => [] },
    },
  );
  LoginInfo({ appId: 'app' });
  const cleanup = effects[0]?.();
  assert.deepEqual(loads, [true]);
  rejectRequest(new Error('offline'));
  await new Promise<void>(resolve => setImmediate(resolve));
  assert.deepEqual(loads, [true, false]);
  cleanup?.();
  assert.equal(aborted, 0);
});

test('external portal users preserve accountId and log select forwards organization and app', () => {
  assert.deepEqual(normalizeExternalUser({ accountId: 'external', name: 'External', mobilePhone: '123' }), {
    accountId: 'external',
    name: 'External',
    mobilePhone: '123',
    fullname: 'External',
    phone: '123',
  });
  const requests: unknown[] = [];
  const { default: SelectUser } = load<{ default(props: object): { props: { onChange(value: string): void } } }>(
    'src/pages/Admin/components/SelectUser/index.tsx',
    {
      antd: { Select: 'select' },
      'styled-components': { div: () => 'div' },
      'ming-ui': { Icon: 'i' },
      'ming-ui/functions': { dialogSelectUser: () => assert.fail('Expected external selector') },
      'ming-ui/functions/dialogSelectExternalUser': (options: unknown) => requests.push(options),
    },
  );
  const element = SelectUser({ projectId: 'org', appId: 'app', containExternalUser: true, unique: true });
  element.props.onChange('externalUser');
  assert.equal(requests.length, 1);
  assert.match(JSON.stringify(requests[0]), /"projectId":"org","appId":"app","unique":true/);
});

test('PAT scope normalizes explicit and legacy all scopes and preserves restricted scope codes', () => {
  const full = [10, 11, 12];
  const leaves = [11, 12];
  assert.deepEqual(pat.getApiScopeFormData({ apiScopeType: 1, scopeCodes: [] }, full, leaves), {
    apiScopeType: 1,
    scopeCodes: full,
  });
  assert.equal(pat.getApiScopeFormData({ scopeCodes: [11, 12] }, full, leaves).apiScopeType, 1);
  assert.deepEqual(pat.getApiScopeSubmitData({ apiScopeType: 1, scopeCodes: full }), {
    apiScopeType: 1,
    scopeCodes: [],
  });
  assert.deepEqual(pat.getApiScopeSubmitData(pat.getApiScopeFormData({ scopeCodes: [11] }, full, leaves)), {
    apiScopeType: 2,
    scopeCodes: [11],
  });
});

test('inbox links resolve drawer targets only on this deployment personal route', () => {
  const base = 'https://example.test/tenant/personal';
  assert.equal(getPersonalDrawerTarget('/tenant/personal?type=enterprise', base), 'enterprise');
  assert.equal(getPersonalDrawerTarget('/tenant/personal?type=authorizedApp', base), 'authorizedApp');
  assert.equal(getPersonalDrawerTarget('/tenant/personal/?type=pat', base), 'pat');
  assert.equal(getPersonalDrawerTarget('https://external.test/tenant/personal?type=enterprise', base), undefined);
  assert.equal(getPersonalDrawerTarget('/tenant/personal?type=information', base), undefined);
  assert.equal(getPersonalDrawerTarget(undefined, base), undefined);
});
