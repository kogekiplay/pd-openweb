import type { ComponentType, ReactNode, Ref } from 'react';
import type { HTMLInputElement as BrowserInput } from 'happy-dom';
import type { SpecHarness } from '../../../../../scripts/spec-harness';

process.env['NODE_ENV'] = 'development';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { act, createElement: h }: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { deferred, transformFileSync }: SpecHarness = require('../../../../../scripts/spec-harness.ts');

test('changing the relation query resets pagination and discards old pages and queued queries', async t => {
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

  type Row = { rowid: string };
  type Page = { resultCode: number; count: number; data: Row[] };
  const requests: { query: string; page: number; result: ReturnType<typeof deferred<Page>> }[] = [];
  const code = transformFileSync(`${__dirname}/SearchRelateRecords.tsx`)?.code;
  assert.ok(code);
  const module = { exports: {} };
  const stubs: Record<string, unknown> = {
    'ming-ui': {
      Modal: ({ children }: { children: ReactNode }) => h('section', null, children),
      Icon: () => null,
      Skeleton: () => null,
      Input: ({
        value,
        manualRef,
        onChange,
      }: {
        value: string;
        manualRef: Ref<HTMLInputElement>;
        onChange: (v: string) => void;
      }) =>
        h('input', {
          value,
          ref: manualRef,
          onInput: e => onChange((e.currentTarget as unknown as BrowserInput).value),
        }),
    },
    'src/api/worksheet': {
      getRowRelationRows({ keyWords, pageIndex }: { keyWords: string; pageIndex: number }) {
        const result = deferred<Page>();
        requests.push({ query: keyWords, page: pageIndex, result });
        return result.promise;
      },
    },
    './empty.png': 'empty.png',
    './RecordCoverCardList': ({ records }: { records: Row[] }) =>
      h(
        'ul',
        null,
        records.map(row => h('li', { key: row.rowid }, row.rowid)),
      ),
  };
  new Function('require', 'exports', '_l', code)(
    (name: string) => stubs[name] ?? require(name),
    module.exports,
    (text: string) => text,
  );
  const { default: Search } = module.exports as { default: ComponentType<{ worksheetId: string }> };
  const enter = (value: string) =>
    act(() => {
      const input = host.querySelector('input');
      assert.ok(input);
      input.value = value;
      input.dispatchEvent(new browser.Event('input', { bubbles: true }));
    });
  const scroll = () =>
    act(() => {
      const records = host.querySelector('section > div:last-child');
      assert.ok(records);
      records.dispatchEvent(new browser.Event('scroll'));
    });
  const waitForRequest = async (index: number) => {
    for (let attempt = 0; !requests[index] && attempt < 50; attempt++) {
      await new Promise(resolve => setTimeout(resolve, 20));
    }
    const request = requests[index];
    assert.ok(request, `request ${index + 1} did not start`);
    return request;
  };
  const reply = (request: Awaited<ReturnType<typeof waitForRequest>>, rowid: string, count: number) =>
    act(async () => request.result.resolve({ resultCode: 1, count, data: [{ rowid }] }));
  const displayed = () => Array.from(host.querySelectorAll('li'), li => li.textContent);

  await act(() => root.render(h(Search, { worksheetId: 'sheet' })));
  await enter('A');
  await reply(await waitForRequest(0), 'A-one', 2);
  await scroll();
  const lateA = await waitForRequest(1);
  await enter('discarded');
  await enter('B');
  await reply(await waitForRequest(2), 'B-one', 2);
  await reply(lateA, 'A-two', 2);
  assert.deepEqual(displayed(), ['B-one']);
  await scroll();
  await reply(await waitForRequest(3), 'B-two', 2);
  assert.deepEqual(
    requests.map(r => `${r.query}${r.page}`),
    ['A1', 'A2', 'B1', 'B2'],
  );
  assert.deepEqual(displayed(), ['B-one', 'B-two']);
});
