const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { join }: typeof import('node:path') = require('node:path');
const { after, test }: typeof import('node:test') = require('node:test');
const { setImmediate: nextTurn }: typeof import('node:timers/promises') = require('node:timers/promises');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const less: typeof import('less') = require('less');
const postcss: typeof import('postcss') = require('postcss');
const {
  deferred,
  readSource,
  transformFileSync,
}: import('../../../../../scripts/spec-harness').SpecHarness = require('../../../../../scripts/spec-harness.ts');

const {
  createChatPanelPrefetcher,
}: {
  createChatPanelPrefetcher: (
    loaders: Record<'chatPanel' | 'inbox' | 'chatSession', () => Promise<unknown>>,
  ) => (isInbox?: boolean) => void;
} = require('../../utils/prefetchChatPanel.ts');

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

for (const [isInbox, first, second] of [
  [true, 'inbox', 'chatSession'],
  [undefined, 'chatSession', 'inbox'],
] as const) {
  test(`prefetch starts the panel and ${first} together and deduplicates each loader`, async () => {
    const panel = deferred<void>();
    const content = deferred<void>();
    const calls: string[] = [];
    const prefetch = createChatPanelPrefetcher({
      chatPanel: () => {
        calls.push('chatPanel');
        return panel.promise;
      },
      inbox: () => {
        calls.push('inbox');
        return content.promise;
      },
      chatSession: () => {
        calls.push('chatSession');
        return content.promise;
      },
    });

    prefetch(isInbox);
    assert.deepEqual(calls, ['chatPanel', first]);
    prefetch(isInbox);
    prefetch(!isInbox);
    prefetch(!isInbox);
    assert.deepEqual(calls, ['chatPanel', first, second]);

    panel.resolve();
    content.resolve();
    await nextTurn();
    prefetch(true);
    prefetch();
    assert.deepEqual(calls, ['chatPanel', first, second]);
  });
}

test('only failed prefetch slots are retried and their rejections stay handled', async t => {
  const firstPanelAttempt = deferred<void>();
  const firstInboxAttempt = deferred<void>();
  const chatPanel = t.mock.fn(() => firstPanelAttempt.promise);
  const inbox = t.mock.fn(() => firstInboxAttempt.promise);
  const chatSession = t.mock.fn(async () => {});
  const prefetch = createChatPanelPrefetcher({ chatPanel, inbox, chatSession });

  prefetch(true);
  firstInboxAttempt.reject(new Error('Inbox chunk unavailable'));
  await nextTurn();

  inbox.mock.mockImplementationOnce(async () => {});
  prefetch(true);
  assert.equal(inbox.mock.callCount(), 2);
  assert.equal(chatPanel.mock.callCount(), 1);

  firstPanelAttempt.reject(new Error('ChatPanel chunk unavailable'));
  await nextTurn();

  chatPanel.mock.mockImplementationOnce(async () => {});
  prefetch(true);
  assert.equal(chatPanel.mock.callCount(), 2);
  assert.equal(inbox.mock.callCount(), 2);
  assert.equal(chatSession.mock.callCount(), 0);
});

test('a synchronous loader failure still lets the other prefetch start and can be retried', t => {
  const chatPanel = t.mock.fn(async () => {});
  chatPanel.mock.mockImplementationOnce(() => {
    throw new Error('Loader unavailable');
  });
  const chatSession = t.mock.fn(async () => {});
  const prefetch = createChatPanelPrefetcher({ chatPanel, inbox: async () => {}, chatSession });
  prefetch();
  prefetch();
  assert.equal(chatPanel.mock.callCount(), 2);
  assert.equal(chatSession.mock.callCount(), 1);
});

test('panel animations use a short offset and reduced motion overrides both transition states', async () => {
  const filename = join(__dirname, 'index.less');
  const source = readSource(filename);
  assert.doesNotMatch(source, /translateY\(\s*800px\s*\)/);

  const { css } = await less.render(source, { filename });
  const stylesheet = postcss.parse(css);
  const media = stylesheet.nodes.find(
    node => node.type === 'atrule' && node.name === 'media' && node.params === '(prefers-reduced-motion: reduce)',
  );
  assert.ok(media?.type === 'atrule');

  const declaration = (
    selector: string,
    property: string,
    scope: import('postcss').Root | import('postcss').AtRule = stylesheet,
  ) => {
    const rule = scope.nodes?.find(node => node.type === 'rule' && node.selectors.includes(selector));
    assert.ok(rule?.type === 'rule', `Missing rule for ${selector}`);
    const decl = rule.nodes.find(node => node.type === 'decl' && node.prop === property);
    assert.ok(decl?.type === 'decl', `Missing ${property} on ${selector}`);
    return decl.value;
  };

  const wrapper = '.ChatPanel-wrapper';
  const closed = '.ChatPanel-close';
  assert.equal(declaration(wrapper, 'will-change'), 'transform, opacity');
  assert.equal(declaration(wrapper, 'transform-origin'), 'bottom right');
  assert.match(declaration(closed, 'transform'), /translate3d\(0, 20px, 0\) scale\(0\.985\)/);
  assert.equal(declaration(closed, 'visibility'), 'hidden');
  assert.equal(declaration(closed, 'pointer-events'), 'none');
  for (const selector of [wrapper, `${wrapper}${closed}`]) {
    assert.doesNotMatch(declaration(selector, 'transition'), /\bbox-shadow\b/);
    assert.equal(declaration(selector, 'transition', media), 'none');
    assert.equal(declaration(`html[data-pd-motion='reduced'] ${selector}`, 'transition'), 'none');
  }
});
