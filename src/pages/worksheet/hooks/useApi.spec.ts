process.env['NODE_ENV'] = 'development';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const React: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { deferred, transformFileSync }: import('../../../../scripts/spec-harness').SpecHarness = require('../../../../scripts/spec-harness.ts');

test('only the active worksheet can publish fields or errors', async () => {
  const window = new Window();
  Object.assign(globalThis, { window, document: window.document, IS_REACT_ACT_ENVIRONMENT: true });
  const compiled = transformFileSync(`${__dirname}/useApi.ts`);
  assert.ok(compiled?.code);
  const exports = {} as { default: typeof import('./useApi').default };
  let writes = 0;
  const observedReact = { ...React, useState(initial: unknown) {
    const [state, setState] = React.useState(initial);
    return [state, (next: unknown) => { writes++; setState(next); }];
  } };
  new Function('exports', 'require', compiled.code)(exports, (name: string) => name === 'react' ? observedReact : require(name));
  const requests = new Map(['A', 'B', 'C', 'D'].map(id => [id, deferred<string>()]));
  const fetchWorksheet = (id: string) => requests.get(id)!.promise;
  const renders: string[] = [];
  function Worksheet({ id }: { id: string }) {
    const [loading, error, data] = exports.default(fetchWorksheet, id);
    const text = error instanceof Error ? `${loading}:${error.message}` : loading ? 'loading' : data ?? '';
    renders.push(text);
    return text;
  }
  const target = window.document.createElement('div');
  const root = createRoot(target as unknown as HTMLElement);
  const render = (id: string) => React.act(async () => root.render(React.createElement(Worksheet, { id })));
  await render('A');
  await render('B');
  await React.act(async () => requests.get('B')!.resolve('B'));
  await React.act(async () => requests.get('A')!.resolve('A'));
  assert.equal(target.textContent, 'B');
  assert.ok(!renders.includes('A'));
  await render('C');
  await React.act(async () => requests.get('C')!.reject(new Error('offline')));
  assert.equal(target.textContent, 'false:offline');
  await render('D');
  assert.equal(target.textContent, 'loading');
  await React.act(async () => root.unmount());
  const writesBefore = writes;
  await React.act(async () => requests.get('D')!.resolve('late'));
  assert.equal(writes, writesBefore);
  await window.happyDOM.close();
});
