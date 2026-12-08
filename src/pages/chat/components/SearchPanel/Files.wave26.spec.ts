import type { ComponentType, ReactNode } from 'react';
import type { SpecHarness } from '../../../../../scripts/spec-harness';

process.env['NODE_ENV'] = 'development';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { act, createElement: h }: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { deferred, transformFileSync }: SpecHarness = require('../../../../../scripts/spec-harness.ts');

test('file search keeps the current session and keyword when older responses arrive last', async t => {
  const browser = new Window();
  const { document } = browser;
  Object.assign(globalThis, { window: browser, document, IS_REACT_ACT_ENVIRONMENT: true });
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host as unknown as Parameters<typeof createRoot>[0]);
  t.after(async () => {
    await act(() => root.unmount());
    await browser.happyDOM.close();
  });

  type File = { fileId: string; name: string };
  type Query = { keywords: string; pageIndex: number; groupId?: string; withUser?: string };
  const requests: { query: Query; result: ReturnType<typeof deferred<{ list: File[] }>> }[] = [];
  const stubs: Record<string, unknown> = {
    'ming-ui': {
      LoadDiv: ({ className }: { className: string }) => h('i', { className }),
      ScrollView: ({ children, onScrollEnd }: { children: ReactNode; onScrollEnd: () => void }) =>
        h('section', { onScroll: onScrollEnd }, children),
    },
    '../Files': { FileItem: ({ item }: { item: File }) => h('p', { 'data-file': '' }, item.name) },
    'src/utils/common': { getClassNameByExt: () => '' },
    'src/utils/expression': { getExtOfFileName: () => 'txt' },
    '../../utils/': { formatMsgDate: () => '', formatFileSize: () => '' },
    '../../utils/ajax': {
      getFileList(query: Query) {
        const result = deferred<{ list: File[] }>();
        requests.push({ query, result });
        return result.promise;
      },
    },
  };
  const code = transformFileSync(`${__dirname}/Files.tsx`)?.code;
  assert.ok(code);
  const module = { exports: {} };
  new Function('require', 'exports', '_l', code)(
    (name: string) => stubs[name] ?? require(name),
    module.exports,
    (text: string) => text,
  );
  type Props = { session: { id: string; isGroup: boolean }; searchText: string };
  const { default: Files } = module.exports as { default: ComponentType<Props> };
  const render = (searchText: string, id = 'chat', isGroup = false) =>
    act(() => root.render(h(Files, { session: { id, isGroup }, searchText })));
  const results = () => Array.from(host.querySelectorAll('[data-file]'), file => file.textContent);
  const file = (name: string): File => ({ fileId: name, name: `${name}.txt` });

  await render('A');
  await render('B');
  const pageB = Array.from({ length: 16 }, (_, i) => file(`B${i + 1}`));
  await act(async () => requests[1]!.result.resolve({ list: pageB }));
  await act(async () => requests[0]!.result.resolve({ list: [file('A')] }));
  assert.deepEqual(
    results(),
    pageB.map(f => f.name),
  );
  const list = host.querySelector('section');
  assert.ok(list);
  await act(() => list.dispatchEvent(new browser.Event('scroll')));
  assert.deepEqual(
    requests.map(({ query }) => [query.keywords, query.pageIndex]),
    [
      ['A', 1],
      ['B', 1],
      ['B', 2],
    ],
  );
  await act(async () => requests[2]!.result.resolve({ list: [file('B17')] }));
  assert.deepEqual(results(), pageB.map(f => f.name).concat('B17.txt'));

  await render('B', 'other', true);
  assert.equal(requests[3]?.query.groupId, 'other');
  assert.deepEqual(results(), []);
  await act(async () => requests[3]!.result.resolve({ list: [file('other')] }));
  assert.deepEqual(results(), ['other.txt']);
});
