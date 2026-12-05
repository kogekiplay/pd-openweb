import type { Deferred } from '../../../scripts/spec-fixtures/deferred';

// React.act is available in the development build, including when invoked by release.
process.env['NODE_ENV'] = 'development';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const React: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const {
  transformFileSync,
}: import('../../../scripts/spec-harness').SpecHarness = require('../../../scripts/spec-harness.ts');
const { deferred }: { deferred: <T>() => Deferred<T> } = require('../../../scripts/spec-fixtures/deferred.ts');

test('mention queries invalidate at input time and failed chat pagination can retry', async () => {
  const browser = new Window();
  const { document } = browser;
  const globals = { window: browser, document, IS_REACT_ACT_ENVIRONMENT: true };
  Object.assign(globalThis, globals);
  const input = document.createElement('textarea');
  const target = document.createElement('div');
  document.body.append(input, target);
  const root = createRoot(target as unknown as HTMLElement);
  type Popup = import('react').ReactElement<{
    onScroll(event: { target: { scrollTop: number; clientHeight: number; scrollHeight: number } }): void;
  }>;
  let latestPopup: Popup | undefined;
  let scheduled: (() => void) | undefined;
  const deferredSearches: (() => void)[] = [];
  let mentions: import('react').ComponentType<Record<string, unknown>> | undefined;
  type GroupUsers = { groupUsers: { accountId: string; fullname: string }[] };
  const calls: { query: string; page: number; result: Deferred<GroupUsers>; aborted: boolean }[] = [];
  const modules: Record<string, unknown> = {
    'ming-ui/hooks/useFunctionWrapComponent': () => {},
    'ming-ui/components/FunctionWrap': (component: typeof mentions) => {
      mentions = component;
    },
    '@rc-component/trigger': ({ popupVisible, popup }: { popupVisible: boolean; popup: Popup }) => {
      latestPopup = popup;
      return popupVisible ? popup : null;
    },
    'src/api/group': {
      getGroupUsers({ keywords, pageIndex }: { keywords: string; pageIndex: number }) {
        const result = deferred<GroupUsers>();
        const call = { query: keywords, page: pageIndex, result, aborted: false };
        calls.push(call);
        return Object.assign(result.promise, {
          abort: () => {
            call.aborted = true;
          },
        });
      },
    },
    lodash: {
      ...require('lodash'),
      defer(callback: () => void) {
        deferredSearches.push(callback);
      },
      debounce(callback: (...args: unknown[]) => void) {
        return Object.assign(
          (...args: unknown[]) => {
            scheduled = () => callback(...args);
          },
          {
            cancel: () => {
              scheduled = undefined;
            },
          },
        );
      },
    },
    'ming-ui': { Icon: () => null },
    'src/components/comment/config': { SOURCE_TYPE: { CHAT: 1, POST: 2 }, AT_ALL_TEXT: {} },
    'src/utils/common': { getCaretPosition: () => input.selectionStart, htmlEncodeReg: (value: string) => value },
  };
  const compiled = transformFileSync(path.join(__dirname, 'index.tsx'));
  assert.ok(compiled?.code);
  const module = { exports: {} };
  new Function('module', 'exports', 'require', '_l', 'md', compiled.code)(
    module,
    module.exports,
    (name: string) =>
      modules[name] ?? (['react', 'react/jsx-runtime', 'classnames'].includes(name) ? require(name) : {}),
    (value: string) => value,
    { global: { Account: { accountId: 'self', isPortal: true } } },
  );
  (module.exports as { default(props: object): void }).default({});
  assert.ok(mentions);
  const component = mentions;
  const type = (value: string) =>
    React.act(async () => {
      input.value = value;
      input.setSelectionRange(value.length, value.length);
      input.dispatchEvent(new browser.Event('input'));
    });
  const runSearch = () =>
    React.act(async () => {
      const run = scheduled;
      scheduled = undefined;
      run?.();
    });
  const nextPage = () =>
    React.act(async () => {
      latestPopup?.props.onScroll({ target: { scrollTop: 100, clientHeight: 100, scrollHeight: 200 } });
    });
  try {
    await React.act(async () =>
      root.render(React.createElement(component, { input, sourceType: 1, chatParas: { groupId: 'group' } })),
    );
    await type('@');
    await type('@a');
    await React.act(async () => {
      for (const run of deferredSearches.splice(0)) run();
    });
    await runSearch();
    assert.equal(calls[0]?.query, 'a');
    await type('@ab');
    await React.act(async () => calls[0]?.result.resolve({ groupUsers: [{ accountId: 'old', fullname: 'old' }] }));
    assert.doesNotMatch(target.textContent, /old/);
    assert.equal(calls.length, 1, 'the debounce has not yet fired');
    await runSearch();
    assert.equal(calls[1]?.query, 'ab');
    const groupUsers = Array.from({ length: 15 }, (_, index) => ({
      accountId: String(index),
      fullname: `new ${index}`,
    }));
    await React.act(async () => calls[1]?.result.resolve({ groupUsers }));
    assert.match(target.textContent, /new 0/);
    await nextPage();
    assert.equal(calls[2]?.page, 2);
    await React.act(async () => calls[2]?.result.reject(new Error('offline')));
    await nextPage();
    assert.equal(calls[3]?.page, 2);
    await React.act(async () => root.unmount());
    assert.equal(calls[3]?.aborted, true);
    calls[3]?.result.resolve({ groupUsers: [{ accountId: 'late', fullname: 'late' }] });
    await Promise.resolve();
    assert.equal(target.textContent, '');
  } finally {
    await React.act(async () => root.unmount());
    for (const key of Object.keys(globals)) Reflect.deleteProperty(globalThis, key);
    await browser.happyDOM.close();
  }
});
