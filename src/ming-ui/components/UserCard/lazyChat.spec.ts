import type { ReactElement } from 'react';
import type { SpecHarness } from '../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const harness: SpecHarness = require('../../../../scripts/spec-harness.ts');

type Props = Record<string, unknown>;
interface CardInstance {
  props: Props;
  state: Props & { visible: boolean; data: Props };
  promise: Promise<unknown>;
  render(): ReactElement<Props>;
  setState(state: Partial<CardInstance['state']>): void;
  componentDidUpdate(props: Props, state: Props): void;
  openChat(): void | Promise<unknown>;
}

async function main() {
  const location = { pathname: '/public/form/example', href: 'https://example.test/public/form/example' };
  let inRecordDialog = false;
  let unavailable = false;
  const imports: string[] = [];
  const calls: unknown[] = [];
  const Trigger = () => null;
  const Stub = () => null;
  const store = 'src/redux/configureStore';
  const actions = 'src/pages/chat/redux/actions';
  const styled = require('styled-components');
  const load = (filename: string, extra: Props) => {
    const code = harness.transformFileSync(path.join(__dirname, filename), {
      plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'],
    })?.code;
    assert.ok(code);
    const module = { exports: {} as Props };
    new Function('module', 'exports', 'require', code)(module, module.exports, (request: string): unknown => {
      if (request === store || request === actions || request.includes('/reducers')) {
        imports.push(request);
        if (unavailable) throw new Error('Chunk unavailable');
        if (request === store) return { dispatch: (value: unknown) => calls.push(value) };
        if (request === actions) return {
          addUserSession: (id: string) => ['user', id],
          addGroupSession: (id: string) => ['group', id],
        };
      }
      if (Object.hasOwn(extra, request)) return extra[request];
      return require(request);
    });
    return module.exports['default'];
  };
  Reflect.set(globalThis, 'location', location);
  Reflect.set(globalThis, 'document', {
    querySelector: () => inRecordDialog ? {} : null,
    addEventListener() {},
    removeEventListener() {},
  });
  Reflect.set(globalThis, 'window', { open: (url: string) => calls.push(url) });
  Reflect.set(globalThis, 'md', { global: { Account: { accountId: 'viewer' }, SysSettings: { forbidSuites: [] } } });
  Reflect.set(globalThis, '_l', (key: string) => key);
  Reflect.set(globalThis, 'alert', (value: unknown) => calls.push(value));
  const UserCard = load('index.tsx', {
    'styled-components': styled,
    '@rc-component/trigger': Trigger,
    'ming-ui': { LoadDiv: Stub },
    'ming-ui/antd-components': { Tooltip: Stub },
    'src/api/group': {},
    'src/api/user': { getAccountBaseInfo: async ({ accountId }: { accountId: string }) => {
      calls.push(['profile', accountId]);
      return { accountStatus: 1, accountId, fullname: 'Owner', isContact: true };
    } },
    'src/components/UserInfoComponents/DepartmentFullName': Stub,
    'src/components/UserInfoComponents/UserBaseProfile.jsx': Stub,
    'src/pages/Admin/security/account/utils': {},
    'src/pages/chat/components/MyStatus/PersonalStatus': Stub,
    'src/utils/common': {
      browserIsMobile: () => false,
      getPathWithoutSubPath: (value: string) => value,
      pathCompletion: (value: string) => '/pm' + value,
    },
    'src/utils/copyToClipboard': Stub,
    './EnlargeImage': { EnlargeImage: Stub },
    './placements': {},
    './css/userCard.less': {},
  }) as new (props: Props) => CardInstance;
  const UserHead = load('../UserHead.tsx', { 'ming-ui': { Avatar: Stub, UserCard } }) as new (
    props: Props,
  ) => { render(): ReactElement<Props> };
  const makeCard = (props: Props) => {
    const card = new UserCard(props);
    card.setState = state => Object.assign(card.state, state);
    return card;
  };

  const head = new UserHead({ user: { accountId: 'owner', userHead: 'https://example.test/avatar.svg' } });
  const card = makeCard(head.render().props);
  assert.strictEqual(card.render(), card.props['children']);
  assert.deepEqual(imports, []);

  location.pathname = '/worksheet/example';
  location.href = 'https://example.test/worksheet/example';
  const previous = { ...card.state };
  const element = card.render();
  assert.equal(element.type, Trigger);
  (element.props['onPopupVisibleChange'] as (visible: boolean) => void)(true);
  card.componentDidUpdate(card.props, previous);
  await card.promise;
  assert.deepEqual(calls, [['profile', 'owner']]);
  assert.deepEqual(imports, [], 'Rendering and loading a hovered profile cannot load reducers or chat actions');
  assert.equal(card.render().props['popupVisible'], true);

  await card.openChat();
  assert.equal(card.state.visible, false);
  assert.deepEqual(imports, [store, actions]);
  assert.deepEqual(calls.pop(), ['user', 'owner']);

  inRecordDialog = true;
  const group = makeCard({ type: 2 });
  group.state.data = { groupId: 'group-1' };
  assert.equal(group.openChat(), undefined);
  assert.deepEqual(calls.pop(), '/pm/windowChat?id=group-1&type=2');
  const newPage = makeCard({ type: 1, newPageChat: true });
  newPage.state.data = { accountId: 'owner' };
  assert.equal(newPage.openChat(), undefined);
  assert.deepEqual(calls.pop(), '/pm/windowChat?id=owner&type=1');
  assert.deepEqual(imports, [store, actions], 'New-window links do not load the in-page chat');

  const inline = makeCard({ type: 2, newPageChat: false });
  inline.state.data = { groupId: 'group-1' };
  await inline.openChat();
  assert.deepEqual(calls.pop(), ['group', 'group-1']);
  unavailable = true;
  await inline.openChat();
  assert.equal(calls.pop(), '加载失败，请重试');
  console.log('UserHead/UserCard: public render, hover, user/group dispatch, new window and failed chunk passed');
}

main().catch(error => { console.error(error); process.exitCode = 1; });
