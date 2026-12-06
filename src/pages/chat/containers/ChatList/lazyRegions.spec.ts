const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const {
  transformFileSync,
}: import('../../../../../scripts/spec-harness').SpecHarness = require('../../../../../scripts/spec-harness.ts');
const React: typeof import('react') = require('react');
const code = transformFileSync(`${__dirname}/index.tsx`, {
  plugins: ['@babel/plugin-transform-modules-commonjs', '@babel/plugin-transform-dynamic-import'],
})?.code;
assert.ok(code);

interface ChatProps {
  dispatch(value: unknown): void;
  toolbarConfig: Record<string, boolean>;
}
interface ChatInstance {
  state: object;
  componentDidMount(): void;
  render(): React.ReactNode;
}
interface Chat {
  new (props: ChatProps): ChatInstance;
  getDerivedStateFromProps(props: ChatProps, state: object): object;
}
const moduleStub = { exports: {} as { default: Chat } };
const requests: string[] = [];
const trace: unknown[] = [];
const loaders = new Map<object, () => Promise<unknown>>();
const mdStub = { global: { Account: { isOpenMessageList: false }, SysSettings: { hideAIBasicFun: true } } };
new Function('module', 'exports', 'require', 'md', 'window', 'location', code)(
  moduleStub,
  moduleStub.exports,
  (name: string) => {
    if (['react', 'react/jsx-runtime', 'classnames', 'lodash'].includes(name)) return require(name);
    if (name === 'react-redux') return { connect: () => (component: Chat) => component };
    if (name === '../../redux/actions') return { setToolbarConfig: (config: unknown) => config };
    if (name === '../../utils/socketEvent')
      return {
        socketInitEvent(this: InstanceType<Chat>) {
          trace.push(this);
        },
      };
    if (name === 'src/utils/retryableComponent')
      return (start: () => Promise<unknown>) => {
        const component = () => null;
        loaders.set(component, start);
        return component;
      };
    if (name.endsWith('.less')) return {};
    requests.push(name);
    return { default: () => null };
  },
  mdStub,
  {},
  { href: '/app' },
);
async function loadVisible(tree: React.ReactNode) {
  if (!React.isValidElement<{ children?: React.ReactNode }>(tree)) return;
  const load = loaders.get(tree.type as object);
  if (load) await load();
  await Promise.all(React.Children.map(tree.props.children, child => loadVisible(child)) || []);
}
async function run() {
  const ChatComponent = moduleStub.exports.default;
  const dispatch = (value: unknown) => trace.push(value);
  const chat = new ChatComponent({ dispatch, toolbarConfig: {} });
  const updateToolbarConfig = (toolbarConfig: ChatProps['toolbarConfig']) => {
    const props = { dispatch, toolbarConfig };
    Reflect.set(chat, 'props', props);
    Reflect.set(chat, 'state', ChatComponent.getDerivedStateFromProps(props, chat.state));
  };
  assert.deepEqual(requests, []);
  chat.componentDidMount();
  assert.equal(trace[0], chat);
  assert.equal(Reflect.get(trace[1] as object, 'isOpenMessageList'), false);
  assert.deepEqual(requests, []);
  await loadVisible(chat.render());
  assert.deepEqual(requests, ['./Toolbar']);

  const toolbarConfig = {
    isOpenMessageList: true,
    isOpenCommonApp: true,
    hideOpenCommonApp: true,
    sessionListVisible: true,
  };
  updateToolbarConfig(toolbarConfig);
  await loadVisible(chat.render());
  assert.deepEqual(requests.slice(1).sort(), ['./Toolbar', './Toolbar/Drawer']);

  requests.length = 0;
  mdStub.global.SysSettings.hideAIBasicFun = false;
  updateToolbarConfig({ ...toolbarConfig, hideOpenCommonApp: false, sessionListVisible: false });
  await loadVisible(chat.render());
  assert.deepEqual(requests.sort(), ['../Apps', '../SessionList', './Mingo', './Toolbar', './Toolbar/Drawer']);

  requests.length = 0;
  updateToolbarConfig(toolbarConfig);
  await loadVisible(chat.render());
  assert.deepEqual(requests.sort(), ['../Apps', '../SessionList', './Mingo', './Toolbar', './Toolbar/Drawer']);
}
void run();
