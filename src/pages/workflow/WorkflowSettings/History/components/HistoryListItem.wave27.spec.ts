import type { ComponentType, ReactNode } from 'react';
import type { SpecHarness } from '../../../../../../scripts/spec-harness';

process.env['NODE_ENV'] = 'development';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { act, createElement: h }: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { deferred, transformFileSync }: SpecHarness = require('../../../../../../scripts/spec-harness.ts');

type Publish = { id: string; lastPublishDate: string };

test('the version tooltip retries a failed request and ignores results for a previous history row', async t => {
  const browser = new Window();
  const host = browser.document.createElement('ul');
  browser.document.body.append(host);
  Object.assign(globalThis, { window: browser, document: browser.document, IS_REACT_ACT_ENVIRONMENT: true });
  const root = createRoot(host as unknown as Parameters<typeof createRoot>[0]);
  const unhandled = t.mock.fn((_reason: unknown) => {});
  process.on('unhandledRejection', unhandled);
  t.after(async () => {
    process.off('unhandledRejection', unhandled);
    await act(() => root.unmount());
    await browser.happyDOM.close();
  });

  const requests: Array<{ instanceId: string } & ReturnType<typeof deferred<Publish>>> = [];
  const opened: string[] = [];
  const selectRow = t.mock.fn((_id: string) => {});
  const translate = (text: string, value = '') => text.replace('%0', value);
  const stubs: Record<string, unknown> = {
    'ming-ui': { Checkbox: () => null, Icon: () => null },
    'ming-ui/antd-components': {
      Tooltip: ({ title, children }: { title: string; children: ReactNode }) =>
        h('div', { 'data-tooltip': title }, children),
    },
    '../../../api/instanceVersion': {},
    '../../../api/process': {
      getProcessPublish: ({ instanceId }: { instanceId: string }) => {
        const request = deferred<Publish>();
        requests.push({ instanceId, ...request });
        return request.promise;
      },
    },
    'src/utils/common': { pathCompletion: (path: string) => path },
    './HistoryStatus': () => null,
  };
  function load<T>(file: string): T {
    const code = transformFileSync(`${__dirname}/${file}`)?.code;
    assert.ok(code);
    const exportsObject = {};
    new Function('require', 'exports', '_l', 'window', code)(
      (name: string) => stubs[name] ?? require(name),
      exportsObject,
      translate,
      { open: (path: string) => opened.push(path) },
    );
    return exportsObject as T;
  }
  stubs['../config'] = load('../config.ts');
  const { default: HistoryListItem } = load<{
    default: ComponentType<{
      id: string;
      status: number;
      title: string;
      createDate: string;
      onClick(id: string): void;
      instanceType: number;
    }>;
  }>('HistoryListItem.tsx');
  const render = (id: string) =>
    act(() =>
      root.render(
        h(HistoryListItem, {
          id,
          status: 2,
          title: id,
          createDate: '2026-12-08T10:00:00',
          onClick: selectRow,
          instanceType: 0,
        }),
      ),
    );
  const tooltip = () => host.querySelector('.version [data-tooltip]')?.getAttribute('data-tooltip');
  const fire = (event: 'mouseover' | 'mouseout' | 'click') =>
    act(() => {
      const icon = host.querySelector('.version span');
      assert.ok(icon);
      icon.dispatchEvent(new browser.MouseEvent(event, { bubbles: true }));
    });
  const finish = (index: number, id: string, lastPublishDate: string) =>
    act(async () => {
      const request = requests[index];
      assert.ok(request);
      request.resolve({ id, lastPublishDate });
    });

  await render('first');
  await fire('mouseover');
  assert.equal(requests.length, 1);
  await act(async () => {
    requests[0]?.reject(new Error('offline'));
    await new Promise<void>(resolve => setImmediate(resolve));
  });
  assert.equal(unhandled.mock.callCount(), 0);
  assert.equal(tooltip(), '加载失败，请重试');
  await fire('mouseout');
  await fire('mouseover');
  assert.equal(requests.length, 2);
  await finish(1, 'first-workflow', '2026-12-08T11:22:00');
  assert.equal(tooltip(), '版本：2026-12-08 11:22');
  await fire('click');
  assert.deepEqual(opened, ['/workflowedit/first-workflow']);
  assert.equal(selectRow.mock.callCount(), 0);

  await render('stale');
  await fire('mouseover');
  await render('current');
  await fire('mouseover');
  assert.deepEqual(
    requests.map(({ instanceId }) => instanceId),
    ['first', 'first', 'stale', 'current'],
  );
  await finish(3, 'current-workflow', '2026-12-08T13:44:00');
  await finish(2, 'stale-workflow', '2026-12-08T12:33:00');
  assert.equal(tooltip(), '版本：2026-12-08 13:44');
  await fire('click');
  assert.deepEqual(opened, ['/workflowedit/first-workflow', '/workflowedit/current-workflow']);
});
