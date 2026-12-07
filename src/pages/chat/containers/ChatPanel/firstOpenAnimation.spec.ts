const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { join }: typeof import('node:path') = require('node:path');
const { after, test }: typeof import('node:test') = require('node:test');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const {
  transformFileSync,
}: import('../../../../../scripts/spec-harness').SpecHarness = require('../../../../../scripts/spec-harness.ts');

process.env['NODE_ENV'] = 'development';
const browser = new Window();
const { document } = browser;
Object.assign(globalThis, { window: browser, document, IS_REACT_ACT_ENVIRONMENT: true });
after(() => browser.happyDOM.close());

const { act, createElement: h, createRef }: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const code = transformFileSync(join(__dirname, 'index.tsx'))?.code;
assert.ok(code);

type PanelProps = {
  currentSession: { value: string; iconType: string; isRender: boolean };
  currentSessionList: unknown[];
  currentInboxList: unknown[];
  toolbarConfig: Record<string, unknown>;
  dispatch: (action: unknown) => void;
  embed?: boolean;
};

type PanelState = { entering: boolean };
type MountOptions = {
  embed?: boolean;
  reducedSetting?: boolean;
  reducedMedia?: boolean;
  noRaf?: boolean;
  isRender?: boolean;
};

async function mount(t: import('node:test').TestContext, options: MountOptions = {}) {
  const frames = new Map<number, () => void>();
  let nextId = 0;
  const requestAnimationFrame = t.mock.fn((callback: () => void) => {
    const id = nextId++;
    frames.set(id, callback);
    return id;
  });
  const cancelAnimationFrame = t.mock.fn((id: number) => frames.delete(id));
  const matchMedia = t.mock.fn((query: string) => ({
    matches: query === '(prefers-reduced-motion: reduce)' && !!options.reducedMedia,
  }));
  const siteWindow = {
    innerHeight: 900,
    requestAnimationFrame: options.noRaf ? undefined : requestAnimationFrame,
    cancelAnimationFrame,
    matchMedia,
  };
  if (options.reducedSetting) document.documentElement.setAttribute('data-pd-motion', 'reduced');

  const Leaf = () => null;
  const stubs: Record<string, unknown> = {
    'ming-ui': { Icon: Leaf },
    'ming-ui/components/ClickAway': ({
      className,
      children,
    }: {
      className: string;
      children: import('react').ReactNode;
    }) => h('div', { className }, children),
    'ming-ui/components/ErrorBoundary': Leaf,
    'ming-ui/components/LoadDiv': Leaf,
    '../../components/Inbox/identity': {},
    '../../redux/actions': { addCurrentInbox: (session: PanelProps['currentSession']) => ({ session }) },
    '../../utils/ajax': {},
    './index.less': {},
  };
  const module = { exports: {} };
  new Function('module', 'exports', 'require', 'window', code)(
    module,
    module.exports,
    (id: string) => (Object.hasOwn(stubs, id) ? stubs[id] : require(id)),
    siteWindow,
  );
  const Panel = (
    module.exports as { default: { WrappedComponent: import('react').ComponentClass<PanelProps, PanelState> } }
  ).default.WrappedComponent;
  const ref = createRef<import('react').Component<PanelProps, PanelState>>();
  const host = document.createElement('div');
  const root = createRoot(host as unknown as Parameters<typeof createRoot>[0]);
  let mounted = true;
  const unmount = async () => {
    if (!mounted) return;
    mounted = false;
    await act(() => root.unmount());
  };
  t.after(async () => {
    await unmount();
    if (options.reducedSetting) document.documentElement.removeAttribute('data-pd-motion');
  });
  await act(() =>
    root.render(
      h(Panel, {
        ref,
        currentSession: { value: 'workflow', iconType: 'workflow', isRender: options.isRender ?? true },
        currentSessionList: [],
        currentInboxList: [],
        toolbarConfig: {},
        dispatch: () => {},
        embed: options.embed,
      }),
    ),
  );
  const panel = ref.current;
  const wrapper = host.querySelector('.ChatPanel-wrapper');
  assert.ok(panel && wrapper);

  async function advanceFrame() {
    const callbacks = [...frames.values()];
    frames.clear();
    await act(() => callbacks.forEach(callback => callback()));
  }

  return { wrapper, panel, frames, requestAnimationFrame, cancelAnimationFrame, advanceFrame, unmount };
}

for (const isRender of [true, false]) {
  test(`first open removes the close class after two frames (isRender=${isRender})`, async t => {
    const { wrapper, frames, requestAnimationFrame, advanceFrame } = await mount(t, { isRender });
    assert.ok(wrapper.classList.contains('ChatPanel-close'));
    assert.equal(requestAnimationFrame.mock.callCount(), 1);

    await advanceFrame();
    assert.ok(wrapper.classList.contains('ChatPanel-close'));
    assert.equal(requestAnimationFrame.mock.callCount(), 2);

    await advanceFrame();
    assert.equal(wrapper.classList.contains('ChatPanel-close'), false);
    assert.equal(frames.size, 0);
  });
}

for (const [name, options] of [
  ['embedded panel', { embed: true }],
  ['reduced motion setting', { reducedSetting: true }],
  ['reduced motion media query', { reducedMedia: true }],
  ['missing requestAnimationFrame', { noRaf: true }],
] as const) {
  test(`${name} opens without waiting for a frame`, async t => {
    const { wrapper, requestAnimationFrame } = await mount(t, options);
    assert.equal(wrapper.classList.contains('ChatPanel-close'), false);
    assert.equal(requestAnimationFrame.mock.callCount(), 0);
  });
}

for (const pendingFrame of [1, 2]) {
  test(`unmount cancels pending frame ${pendingFrame} before it can update state`, async t => {
    const { panel, frames, cancelAnimationFrame, advanceFrame, unmount } = await mount(t);
    if (pendingFrame === 2) await advanceFrame();
    const [pendingId] = frames.keys();
    assert.equal(typeof pendingId, 'number');
    const setState = t.mock.method(panel, 'setState');

    await unmount();
    assert.deepEqual(
      cancelAnimationFrame.mock.calls.map(call => call.arguments),
      [[pendingId]],
    );
    assert.equal(frames.size, 0);
    await advanceFrame();
    assert.equal(setState.mock.callCount(), 0);
  });
}
