process.env['NODE_ENV'] = 'development';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const React: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { transformFileSync }: import('../../../scripts/spec-harness.ts').SpecHarness = require('../../../scripts/spec-harness.ts');
const code = transformFileSync(`${__dirname}/Signature.tsx`)?.code;
assert.ok(code?.includes("import('signature_pad')"));

const browser = new Window();
Reflect.set(globalThis, 'window', browser);
Reflect.set(globalThis, 'document', browser.document);
Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true);

test('loads the signature pad when a canvas mounts, preserves the thumbnail and drops late canvas loads', async () => {
  let initialized = 0;
  let cleared = 0;
  let detached = 0;
  let begins = 0;
  let draws: (() => void) | undefined;
  const loads: ((module: { default: typeof Pad }) => void)[] = [];
  class Pad {
    constructor() { initialized++; }
    off() { detached++; }
    clear() { cleared++; }
    addEventListener(_name: string, callback: () => void) { draws = callback; }
  }
  const target = { exports: {} };
  new Function('exports', 'require', 'loadPad', '_l', 'md', code!.replace("import('signature_pad')", 'loadPad()'))(
    target.exports, (request: string) => {
      if (request === 'react' || request === 'react/jsx-runtime' || request === 'lodash') return require(request);
      if (request === 'styled-components') return { __esModule: true, default: { div: () => 'div' } };
      if (request === 'src/api/accountSetting') return { getSign: () => Promise.resolve({ url: '/last.png', key: 'last.png' }) };
      return () => null;
    }, () => new Promise(resolve => loads.push(resolve)), (v: string) => v, { global: { Account: {} } },
  );
  const container = browser.document.createElement('div');
  browser.document.body.appendChild(container);
  const root = createRoot(container as unknown as HTMLElement);
  const Signature = (target.exports as { default: import('react').ComponentType<{ onBegin: () => void }> }).default;
  assert.equal(loads.length, 0);
  await React.act(async () => root.render(React.createElement(Signature, { onBegin: () => { begins++; } })));
  assert.equal(loads.length, 1);
  await React.act(async () => loads[0]!({ default: Pad }));
  await React.act(async () => draws!());
  assert.equal(begins, 1);
  assert.equal(initialized, 1);
  assert.equal(cleared, 0);
  const find = (text: string) => Array.from(container.querySelectorAll('span')).find(span => span.textContent === text)!;
  await React.act(async () => find('使用上次签名').click());
  assert.ok(container.querySelector('img'));
  assert.equal(container.querySelector('canvas'), null);
  assert.equal(detached, 1);
  assert.equal(loads.length, 1);
  await React.act(async () => find('重新签名').click());
  assert.ok(container.querySelector('canvas'));
  assert.equal(loads.length, 2);
  await React.act(async () => root.unmount());
  await React.act(async () => loads[1]!({ default: Pad }));
  assert.equal(initialized, 1);
  container.remove();
});
