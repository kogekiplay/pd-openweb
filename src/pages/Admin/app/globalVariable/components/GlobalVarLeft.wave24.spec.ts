import type { ComponentType, PropsWithChildren } from 'react';
import type { SpecHarness } from '../../../../../../scripts/spec-harness';

process.env['NODE_ENV'] = 'development';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { deferred, transformFileSync }: SpecHarness = require('../../../../../../scripts/spec-harness.ts');
const code = transformFileSync(`${__dirname}/GlobalVarLeft.tsx`)?.code;
assert.ok(code);

function load<T>(stubs: Record<string, unknown>): T {
  const target = { exports: {} };
  new Function('require', 'module', 'exports', '_l', code!)(
    (request: string) => (Object.hasOwn(stubs, request) ? stubs[request] : require(request)),
    target,
    target.exports,
    (text: string) => text,
  );
  return (target.exports as { default: T }).default;
}

const React: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');

const browser = new Window();
Reflect.set(globalThis, 'window', browser);
Reflect.set(globalThis, 'document', browser.document);
Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true);

test('the latest app search survives a stale response in the rendered list', async () => {
  type Search = (s: string) => void;
  type Apps = { apps: { appId: string; appName: string }[] };
  const calls: { keyword: string; response: ReturnType<typeof deferred<Apps>> }[] = [];
  const search: { change?: Search } = {};
  const GlobalVarLeft = load<ComponentType<{ projectId: string; onSelect(id: string): void }>>({
    lodash: { debounce: (fn: Search) => Object.assign(fn, { cancel() {} }) },
    'ming-ui': {
      Icon: 'span',
      LoadDiv: 'div',
      ScrollView: ({ children }: PropsWithChildren) => children,
      Support: 'span',
      SvgIcon: 'span',
    },
    '../index.less': {},
    'src/pages/AppHomepage/AppCenter/components/SearchInput': ({ onChange }: { onChange: Search }) => {
      search.change = onChange;
      return null;
    },
    'src/api/appManagement': {
      getAppsByProject({ keyword }: { keyword: string }) {
        const response = deferred<Apps>();
        calls.push({ keyword, response });
        return response.promise;
      },
    },
  });
  const container = browser.document.createElement('div');
  browser.document.body.appendChild(container);
  const root = createRoot(container as unknown as Parameters<typeof createRoot>[0]);
  try {
    await React.act(async () => root.render(React.createElement(GlobalVarLeft, { projectId: 'P', onSelect() {} })));
    assert.ok(search.change);
    await React.act(async () => search.change!('new'));
    assert.deepEqual(
      calls.map(call => call.keyword),
      ['', 'new'],
    );
    await React.act(async () => calls[1]!.response.resolve({ apps: [{ appId: 'new', appName: 'NEW-RESULT' }] }));
    assert.match(container.textContent, /NEW-RESULT/);
    await React.act(async () => calls[0]!.response.resolve({ apps: [{ appId: 'old', appName: 'STALE-RESULT' }] }));
    assert.match(container.textContent, /NEW-RESULT/);
    assert.doesNotMatch(container.textContent, /STALE-RESULT/);
  } finally {
    await React.act(async () => root.unmount());
    await browser.close();
  }
});
