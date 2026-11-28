const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const {
  ROOT,
  installRequireHook,
  transformFileSync,
}: import('../../scripts/spec-harness.ts').SpecHarness = require('../../scripts/spec-harness.ts');
const { UNSAFE_createMemoryHistory }: typeof import('react-router') = require('react-router');

installRequireHook();
type History = ReturnType<typeof UNSAFE_createMemoryHistory>;
type BrowserHistory = ReturnType<typeof import('react-router').UNSAFE_createBrowserHistory>;
const { createNavigationHistory, guardNavigationHistory } = require('./navigationHistory.ts') as {
  createNavigationHistory(confirm: () => boolean, browser: unknown): BrowserHistory;
  guardNavigationHistory(
    history: History,
    confirm: () => boolean,
    getBrowserEntry?: () => { index: number; key: string },
  ): Pick<History, 'listen' | 'push' | 'replace' | 'go'>;
};

const history = UNSAFE_createMemoryHistory({
  initialEntries: ['/tenant/tasks', { pathname: '/tenant/contacts', state: { tab: 'hidden' } }, '/tenant/dashboard'],
  initialIndex: 1,
  v5Compat: true,
});
let allow = false;
let prompts = 0;
let committed = history.location;
const rendered: string[] = [];
const router = guardNavigationHistory(history, () => {
  prompts += 1;
  return allow;
});
const unlisten = router.listen(({ location }) => {
  committed = location;
  rendered.push(location.pathname);
});

history.go(-1);
assert.equal(history.location.pathname, '/tenant/contacts');
assert.deepEqual(committed.state, { tab: 'hidden' });
history.go(1);
assert.equal(history.location.pathname, '/tenant/contacts');
assert.deepEqual(rendered, []);
assert.equal(prompts, 2);

router.push('/tenant/other');
router.replace('/tenant/other');
assert.equal(history.location.pathname, '/tenant/contacts');
assert.equal(prompts, 4);

allow = true;
history.go(-1);
history.go(2);
assert.deepEqual(rendered, ['/tenant/tasks', '/tenant/dashboard']);
assert.equal(prompts, 6);
unlisten();

const legacyHistory = UNSAFE_createMemoryHistory({
  initialEntries: ['/admin/other', '/admin/contacts'],
  initialIndex: 1,
  v5Compat: true,
});
const withoutRouterIndices: History = {
  ...legacyHistory,
  listen: listener => legacyHistory.listen(update => listener({ ...update, delta: null })),
};
const stableEntry = () => ({ index: legacyHistory.index, key: String(legacyHistory.index) });
const unlistenLegacy = guardNavigationHistory(withoutRouterIndices, () => false, stableEntry).listen(() => {
  assert.fail('A cancelled transition to a legacy entry must never render');
});
legacyHistory.go(-1);
assert.equal(legacyHistory.location.pathname, '/admin/contacts');
unlistenLegacy();

function createLegacyBrowser() {
  const entries: { url: URL; state: unknown }[] = [{ url: new URL('https://example.test/tenant/tasks'), state: null }];
  const events = new EventTarget();
  const pending: number[] = [];
  let index = 0;
  const current = () => {
    const entry = entries[index];
    assert.ok(entry);
    return entry;
  };
  return {
    get location() {
      return current().url;
    },
    history: {
      get state() {
        return current().state;
      },
      pushState(state: unknown, _title: string, url?: string) {
        const next = { state, url: new URL(url ?? current().url.href, current().url) };
        entries.splice(index + 1, entries.length, next);
        index += 1;
      },
      replaceState(state: unknown, _title: string, url?: string) {
        entries[index] = { state, url: new URL(url ?? current().url.href, current().url) };
      },
      go(delta: number) {
        pending.push(delta);
      },
    },
    addEventListener: events.addEventListener.bind(events),
    removeEventListener: events.removeEventListener.bind(events),
    flushPop() {
      const delta = pending.shift();
      assert.notEqual(delta, undefined);
      index += delta ?? 0;
      assert.ok(entries[index]);
      events.dispatchEvent(new Event('popstate'));
    },
  };
}

const browser = createLegacyBrowser();
const promptCode = transformFileSync(`${ROOT}/src/router/NavigationPrompt.tsx`)?.code;
assert.ok(promptCode);
const promptModule = { exports: {} };
const unsavedMessage = 'Unsaved contact visibility settings';
let removePrompt: (() => void) | undefined;
new Function('module', 'exports', 'require', 'window', promptCode)(
  promptModule,
  promptModule.exports,
  (name: string) => {
    assert.equal(name, 'react');
    return {
      useLayoutEffect(effect: () => (() => void) | undefined) {
        removePrompt = effect();
      },
    };
  },
  {
    addEventListener: browser.addEventListener,
    removeEventListener: browser.removeEventListener,
    confirm(message: string) {
      assert.equal(message, unsavedMessage);
      prompts += 1;
      return allow;
    },
  },
);
const { default: NavigationPrompt, confirmNavigation } = promptModule.exports as {
  default: (props: { when: boolean; message: string }) => null;
  confirmNavigation: () => boolean;
};
NavigationPrompt({ when: true, message: unsavedMessage });
const fallbackRouter = createNavigationHistory(confirmNavigation, browser);
allow = true;
prompts = 0;
const fallbackRendered: string[] = [];
const unlistenFallback = fallbackRouter.listen(({ location }) => fallbackRendered.push(location.pathname));
browser.history.pushState({ label: 'legacy' }, '', '/tenant/tasks/one');
assert.deepEqual(browser.history.state, { label: 'legacy', idx: 1 });
browser.history.replaceState({ label: 'edited' }, '', '/tenant/tasks/one/edited');
assert.deepEqual(browser.history.state, { label: 'edited', idx: 1 });
fallbackRouter.push('/tenant/contacts');
allow = false;
prompts = 0;

browser.history.go(-1);
browser.flushPop();
assert.equal(browser.location.pathname, '/tenant/tasks/one/edited');
assert.deepEqual(fallbackRendered, ['/tenant/contacts']);
browser.flushPop();
assert.equal(browser.location.pathname, '/tenant/contacts');
assert.equal(prompts, 1);

allow = true;
browser.history.go(-2);
browser.flushPop();
assert.equal(browser.location.pathname, '/tenant/tasks');
assert.deepEqual(fallbackRendered, ['/tenant/contacts', '/tenant/tasks']);

allow = false;
browser.history.go(1);
browser.flushPop();
browser.flushPop();
assert.equal(browser.location.pathname, '/tenant/tasks');
assert.deepEqual(fallbackRendered, ['/tenant/contacts', '/tenant/tasks']);
assert.equal(prompts, 3);

// A direct write after the last router render also changes the origin of a POP.
browser.history.pushState(null, '', '/tenant/tasks/another');
browser.history.replaceState(null, '', '/tenant/tasks/current');
browser.history.go(-1);
browser.flushPop();
browser.flushPop();
assert.equal(browser.location.pathname, '/tenant/tasks/current');
assert.deepEqual(fallbackRendered, ['/tenant/contacts', '/tenant/tasks']);
assert.equal(prompts, 4);
unlistenFallback();
assert.ok(removePrompt);
removePrompt();
assert.equal(confirmNavigation(), true);
assert.equal(prompts, 4);
