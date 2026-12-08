import type { ReactNode } from 'react';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { readFileSync }: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');

const { test }: typeof import('node:test') = require('node:test');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const browser = new Window();
const { document } = browser;
Object.assign(globalThis, {
  window: browser,
  document,
  HTMLElement: browser.HTMLElement,
  SVGElement: browser.SVGElement,
  ShadowRoot: browser.ShadowRoot,
  MutationObserver: browser.MutationObserver,
  getComputedStyle: browser.getComputedStyle.bind(browser),
  IS_REACT_ACT_ENVIRONMENT: true,
});

const { act, createElement, useContext, useEffect, useSyncExternalStore }: typeof import('react') = require('react');
const { createPortal }: typeof import('react-dom') = require('react-dom');
const { renderToStaticMarkup }: typeof import('react-dom/server') = require('react-dom/server');
const { ConfigProvider, theme }: typeof import('antd') = require('antd');
const {
  transformFileSync,
}: import('../../../scripts/spec-harness').SpecHarness = require('../../../scripts/spec-harness.ts');

const { antdTheme, PLATFORM_PRIMARY }: typeof import('./palette') = require('./palette');
const themeStore: typeof import('./applyThemeVars') = require('./applyThemeVars');
const { registerHooks }: typeof import('node:module') = require('node:module');
const localeHook = registerHooks({
  resolve(specifier, context, nextResolve) {
    return nextResolve(
      specifier.replace(/^antd\/es\/locale\//, 'antd/lib/locale/').replace(/^ming-ui\//, 'src/ming-ui/'),
      context,
    );
  },
});
const roots: {
  default: (
    container: import('happy-dom').HTMLElement,
    options?: { seed?: string | null } | { theme: import('antd').ThemeConfig },
  ) => { render: (children: ReactNode) => void; unmount: () => void };
} = require('./createRootWithAntdConfig');
localeHook.deregister();
const host: typeof import('./standaloneRootHost') = require('./standaloneRootHost');
const {
  hasStandaloneRootWrapper,
  notifyThemeAccountContextChanged,
  registerStandaloneRootAdapter,
  resolveStandaloneAntdTheme,
  StandaloneCssVarsContext,
  subscribeThemeAccountContext,
  wrapStandaloneRootTree,
} = host;

const seedA = '#e91e63';
const seedB = '#00b96b';
function ReadPrimary() {
  return createElement('span', null, theme.useToken().token.colorPrimary);
}
const child = createElement(ReadPrimary);
assert.equal(hasStandaloneRootWrapper(), false);
assert.equal(wrapStandaloneRootTree(child, seedA), child);
for (const seed of [undefined, null, '', seedA]) {
  assert.deepEqual(resolveStandaloneAntdTheme(seed), antdTheme(seed || PLATFORM_PRIMARY));
}

let activeSeed = seedA;
const uninstallFirst = registerStandaloneRootAdapter({ resolveAntdTheme: () => antdTheme(seedB) });
assert.equal(hasStandaloneRootWrapper(), false);
assert.deepEqual(resolveStandaloneAntdTheme(seedA), antdTheme(seedB));
assert.equal(wrapStandaloneRootTree(child, seedA), child);

const resolveAntdTheme = (seed?: string | null) => antdTheme(seed || activeSeed);
const uninstallSecond = registerStandaloneRootAdapter({
  resolveAntdTheme,
  wrapStandaloneTree: (children, seed) => createElement(ConfigProvider, { theme: resolveAntdTheme(seed) }, children),
});
try {
  uninstallFirst();
  assert.equal(hasStandaloneRootWrapper(), true);
  const openedOnA = wrapStandaloneRootTree(child, activeSeed);
  assert.equal(renderToStaticMarkup(openedOnA), `<span>${seedA}</span>`);
  activeSeed = seedB;
  assert.deepEqual(resolveStandaloneAntdTheme(), antdTheme(seedB));
  assert.equal(renderToStaticMarkup(wrapStandaloneRootTree(child, activeSeed)), `<span>${seedB}</span>`);
  assert.equal(renderToStaticMarkup(openedOnA), `<span>${seedA}</span>`);
} finally {
  uninstallSecond();
}
assert.equal(hasStandaloneRootWrapper(), false);
assert.deepEqual(resolveStandaloneAntdTheme(), antdTheme(PLATFORM_PRIMARY));
assert.equal(wrapStandaloneRootTree(child), child);

const uninstall = registerStandaloneRootAdapter({ resolveAntdTheme });
registerStandaloneRootAdapter(null);
uninstall();
assert.deepEqual(resolveStandaloneAntdTheme(), antdTheme(PLATFORM_PRIMARY));

const contextCalls: string[] = [];
const unsubscribeA = subscribeThemeAccountContext(() => contextCalls.push('A'));
const unsubscribeB = subscribeThemeAccountContext(() => contextCalls.push('B'));
notifyThemeAccountContextChanged();
unsubscribeA();
notifyThemeAccountContextChanged();
unsubscribeB();
notifyThemeAccountContextChanged();
assert.deepEqual(contextCalls, ['A', 'B', 'B']);

function ReadSnapshot() {
  const vars = useContext(StandaloneCssVarsContext);
  const { colorPrimary } = theme.useToken().token;
  return createElement('span', { 'data-snapshot': vars?.['--test-accent'] }, colorPrimary);
}
const snapshotChild = createElement(ReadSnapshot);
assert.doesNotMatch(renderToStaticMarkup(snapshotChild), /data-snapshot=/);
const expectedSnapshot = (seed: string) => `<span data-snapshot="${seed}">${seed}</span>`;
let adapterActive = false;
let wrapperCalls = 0;
const unregister = registerStandaloneRootAdapter({
  isActive: () => adapterActive,
  resolveAntdTheme,
  wrapStandaloneTree: (children, seed) => {
    wrapperCalls++;
    const captured = seed || activeSeed;
    return createElement(
      StandaloneCssVarsContext.Provider,
      { value: { '--test-accent': captured } },
      createElement(ConfigProvider, { theme: resolveAntdTheme(captured) }, children),
    );
  },
});
assert.equal(hasStandaloneRootWrapper(), false);
assert.deepEqual(resolveStandaloneAntdTheme(seedA), antdTheme(seedA));
assert.deepEqual(resolveStandaloneAntdTheme(), antdTheme(PLATFORM_PRIMARY));
assert.equal(wrapStandaloneRootTree(snapshotChild, seedA), snapshotChild);

const messageTypes = ['success', 'info', 'warning', 'error', 'loading'] as const;
const notificationTypes = ['open', 'success', 'info', 'warning', 'error'] as const;
const messageCalls: { type: string; args: unknown[] }[] = [];
const notificationCalls: { type: string; args: unknown[] }[] = [];
const closed = Promise.resolve(true);
const closeHandle = Object.assign(() => {}, { then: closed.then.bind(closed) });
function recordMessage(type: string) {
  return (...args: unknown[]) => {
    messageCalls.push({ type, args });
    return closeHandle;
  };
}
function recordNotification(type: string) {
  return (...args: unknown[]) => {
    notificationCalls.push({ type, args });
  };
}
const mockMessage: Pick<typeof import('antd').message, 'open' | (typeof messageTypes)[number]> = {
  open: recordMessage('open'),
  success: recordMessage('success'),
  info: recordMessage('info'),
  warning: recordMessage('warning'),
  error: recordMessage('error'),
  loading: recordMessage('loading'),
};
const mockNotification: Pick<typeof import('antd').notification, (typeof notificationTypes)[number]> = {
  open: recordNotification('open'),
  success: recordNotification('success'),
  info: recordNotification('info'),
  warning: recordNotification('warning'),
  error: recordNotification('error'),
};

type MessageArgs = Parameters<typeof mockMessage.open>[0];
type NotificationArgs = Parameters<typeof mockNotification.open>[0];
let holderRender: ((children: ReactNode) => ReactNode) | undefined;
const compiled = transformFileSync(path.join(__dirname, 'staticHolderTheme.tsx'));
assert.ok(compiled?.code);
const staticModule: { exports: { installStaticHolderTheme?: () => void } } = { exports: {} };
// eslint-disable-next-line no-new-func
new Function('module', 'exports', 'require', compiled.code)(staticModule, staticModule.exports, (id: string) => {
  if (id === 'antd') {
    return {
      ConfigProvider: {
        config: (config: { holderRender: typeof holderRender }) => (holderRender = config.holderRender),
      },
      message: mockMessage,
      notification: mockNotification,
    };
  }
  if (id === './applyThemeVars') return { currentThemeSeed: () => activeSeed };
  if (id === './createRootWithAntdConfig') return roots;
  return require(id);
});

try {
  const install = staticModule.exports.installStaticHolderTheme;
  assert.ok(install);
  install();
  const firstOpen = mockMessage.open;
  const firstSuccess = mockMessage.success;
  const notificationOpen = mockNotification.open;
  install();
  assert.equal(mockMessage.open, firstOpen);
  assert.equal(mockMessage.success, firstSuccess);
  assert.equal(mockNotification.open, notificationOpen);
  assert.ok(holderRender);
  const onClose = () => {};
  const messageConfig = { content: snapshotChild, icon: snapshotChild, key: 'message', onClose };
  const notificationConfig = {
    message: snapshotChild,
    title: snapshotChild,
    description: snapshotChild,
    actions: snapshotChild,
    btn: snapshotChild,
    icon: snapshotChild,
    closeIcon: snapshotChild,
    onClose,
  };
  assert.equal(mockMessage.open(messageConfig), closeHandle);
  const classicMessage = messageCalls.pop()?.args[0] as MessageArgs;
  assert.equal(classicMessage.onClose, onClose);
  assert.equal(classicMessage.key, messageConfig.key);
  assert.equal(mockMessage.success(snapshotChild, 30, onClose), closeHandle);
  const classicTyped = messageCalls.pop()?.args;
  assert.deepEqual(classicTyped?.slice(1), [30, onClose]);
  mockNotification.open(notificationConfig);
  const classicNotice = notificationCalls.pop()?.args[0] as NotificationArgs;
  assert.equal(classicNotice.onClose, onClose);
  const classicModal = holderRender(snapshotChild);
  const classicSeed = activeSeed;
  activeSeed = seedA;
  for (const node of [classicMessage.content, classicTyped?.[0] as ReactNode, classicNotice.title, classicModal]) {
    assert.equal(renderToStaticMarkup(node), `<span>${classicSeed}</span>`);
  }
  assert.equal(renderToStaticMarkup(holderRender(snapshotChild)), `<span>${seedA}</span>`);
  assert.equal(wrapperCalls, 0);

  adapterActive = true;
  activeSeed = seedA;
  assert.equal(hasStandaloneRootWrapper(), true);
  const modalA = holderRender(snapshotChild);
  assert.equal(mockMessage.open(messageConfig), closeHandle);
  const messageA = messageCalls.pop()?.args[0] as MessageArgs;
  assert.notEqual(messageA, messageConfig);
  assert.equal(messageA.onClose, onClose);
  assert.equal(messageA.key, messageConfig.key);
  const typedMessageA = messageTypes.map(type => {
    assert.equal(mockMessage[type](messageConfig, onClose), closeHandle);
    const call = messageCalls.pop();
    assert.equal(call?.type, type);
    assert.equal(call?.args[1], onClose);
    return (call?.args[0] as MessageArgs).content;
  });
  const noticesA = notificationTypes.map(type => {
    mockNotification[type](notificationConfig);
    const call = notificationCalls.pop();
    assert.equal(call?.type, type);
    const config = call?.args[0] as NotificationArgs;
    assert.notEqual(config, notificationConfig);
    assert.equal(config.onClose, onClose);
    return config;
  });
  assert.equal(messageConfig.content, snapshotChild);
  assert.equal(notificationConfig.title, snapshotChild);

  activeSeed = seedB;
  assert.equal(mockMessage.info(snapshotChild, 30, onClose), closeHandle);
  const typedB = messageCalls.pop()?.args;
  assert.deepEqual(typedB?.slice(1), [30, onClose]);
  const containerB = typedB?.[0] as ReactNode;
  mockNotification.warning({ description: snapshotChild, icon: true, closeIcon: false });
  const noticeB = notificationCalls.pop()?.args[0] as NotificationArgs;
  assert.equal('message' in noticeB, false);
  assert.equal('title' in noticeB, false);
  assert.equal(noticeB.icon, true);
  assert.equal(noticeB.closeIcon, false);
  for (const node of [containerB, noticeB.description, holderRender(snapshotChild)]) {
    assert.equal(renderToStaticMarkup(node), expectedSnapshot(seedB));
  }
  for (const node of [
    modalA,
    messageA.content,
    messageA.icon,
    ...typedMessageA,
    ...noticesA.flatMap(config => [
      config.message,
      config.title,
      config.description,
      config.actions,
      config.btn,
      config.icon,
      config.closeIcon,
    ]),
  ]) {
    assert.equal(renderToStaticMarkup(node), expectedSnapshot(seedA));
  }
} finally {
  unregister();
}

test('standalone roots keep their seed policy through changes, nested portals and reopen', async t => {
  t.after(() => browser.happyDOM.close());
  const mode = () => themeStore.getThemeSnapshot().mode;
  for (const modern of [false, true]) {
    // The production desktop adapter is exercised separately by scope.spec.ts.
    // This stand-in exposes the seed passed across the registered adapter boundary.
    function TestAdapter({ seed, children }: { seed: string; children?: ReactNode }) {
      const currentMode = useSyncExternalStore(themeStore.subscribeThemeSnapshot, mode, mode);
      return createElement(
        StandaloneCssVarsContext.Provider,
        { value: { '--test-accent': seed } },
        createElement(ConfigProvider, { theme: antdTheme(seed, currentMode) }, children),
      );
    }
    const uninstall = modern
      ? registerStandaloneRootAdapter({
          resolveAntdTheme: seed => antdTheme(seed || PLATFORM_PRIMARY, mode()),
          wrapStandaloneTree: (children, seed) => createElement(TestAdapter, { seed: seed || PLATFORM_PRIMARY }, children),
        })
      : () => {};
    const container = document.createElement('div');
    const outerPortal = document.createElement('div');
    const innerPortal = document.createElement('div');
    document.body.append(container, outerPortal, innerPortal);
    let mounts = 0;
    let unmounts = 0;
    function PortalProbe() {
      useEffect(() => {
        mounts++;
        return () => {
          unmounts++;
        };
      }, []);
      return createPortal(
        createElement('i', null, createPortal(createElement(ReadSnapshot), innerPortal)),
        outerPortal,
      );
    }
    try {
      await act(() => {
        document.documentElement.setAttribute('data-theme', 'light');
        themeStore.applyAppTheme(seedA);
      });
      for (const lockSeed of [false, true]) {
        await act(() => {
          document.documentElement.setAttribute('data-theme', 'light');
          themeStore.applyAppTheme(seedA);
        });
        const root = roots.default(container, lockSeed ? { seed: seedA } : undefined);
        await act(() => {
          root.render(createElement('section', null, createElement(ReadPrimary), createElement(PortalProbe)));
        });
        assert.equal(container.firstElementChild?.tagName, 'SECTION');
        assert.equal(innerPortal.textContent, seedA);
        if (modern) assert.equal(innerPortal.firstElementChild?.getAttribute('data-snapshot'), seedA);

        await act(() => themeStore.applyAppTheme(seedB));
        const seed = lockSeed ? seedA : seedB;
        assert.equal(container.textContent, seed);
        assert.equal(innerPortal.textContent, seed);
        if (modern) assert.equal(innerPortal.firstElementChild?.getAttribute('data-snapshot'), seed);

        await act(async () => {
          document.documentElement.setAttribute('data-theme', 'dark');
          await browser.happyDOM.waitUntilComplete();
        });
        const dark = theme.getDesignToken(antdTheme(seed, 'dark')).colorPrimary;
        assert.equal(container.textContent, dark);
        assert.equal(innerPortal.textContent, dark);
        assert.equal(mounts, lockSeed ? 2 : 1);
        await act(root.unmount);
        assert.equal(unmounts, mounts);
        assert.equal(container.childNodes.length, 0);
        assert.equal(outerPortal.childNodes.length, 0);
        assert.equal(innerPortal.childNodes.length, 0);
      }
    } finally {
      await act(() => {
        document.documentElement.setAttribute('data-theme', 'light');
        themeStore.resetToPlatformTheme();
      });
      uninstall();
      container.remove();
      outerPortal.remove();
      innerPortal.remove();
    }
  }
});

assert.doesNotMatch(
  readFileSync(path.join(__dirname, 'standaloneRootHost.ts'), 'utf8'),
  /desktopModern|desktop-modern|data-pd-desktop|__PD_(?:SYNC_)?DESKTOP/i,
);
console.log(
  'PASS root activation, account subscriptions, portal variables and static feedback snapshots across app switches',
);
