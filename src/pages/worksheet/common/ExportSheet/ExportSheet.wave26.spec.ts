import type { ComponentType, ReactNode } from 'react';
import type { SpecHarness } from '../../../../../scripts/spec-harness';

process.env['NODE_ENV'] = 'development';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { act, createElement: h, useState }: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { deferred, transformFileSync }: SpecHarness = require('../../../../../scripts/spec-harness.ts');

test('export configuration can retry and reopening cannot mutate or duplicate caller columns', async t => {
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

  const requests: ReturnType<typeof deferred<{ status: number; edited: boolean }>>[] = [];
  const getToken = t.mock.fn(async () => 'token');
  const send = t.mock.fn((_controller: string, _action: string, args: { exportControlsId: string[] }) => args);
  const Panel = ({ children }: { children?: ReactNode }) => h('div', null, children);
  const stubs: Record<string, unknown> = {
    'ming-ui': {
      Button: ({ children, disabled, onClick }: { children: ReactNode; disabled?: boolean; onClick: () => void }) =>
        h('button', { disabled, onClick }, children),
      Checkbox: ({ children, text }: { children?: ReactNode; text?: ReactNode }) => h('label', null, text, children),
      Dialog: Panel,
      ScrollView: Panel,
      Dropdown: () => null,
      Icon: () => null,
      LoadDiv: () => h('div', { 'data-loading': '' }),
      RadioGroup: () => null,
    },
    'ming-ui/antd-components': { Tooltip: Panel },
    'src/api/appManagement': { getToken },
    'src/api/worksheet': {
      getExportConfig() {
        const request = deferred<{ status: number; edited: boolean }>();
        requests.push(request);
        return request.promise;
      },
    },
    'src/pages/FormSet/config.js': { permitList: { sysControlSwitch: 'workflow' } },
    'src/pages/FormSet/util.js': { isOpenPermit: () => false },
    'src/pages/widgetConfig/util/index.js': { getIconByType: () => '' },
    'src/utils/common': { getFilledRequestParams: (args: object) => args },
    'src/utils/control': { isRelateRecordTableControl: () => false },
    './ExportSheet.less': {},
  };
  const code = transformFileSync(`${__dirname}/ExportSheet.tsx`)?.code;
  assert.ok(code);
  const module = { exports: {} };
  new Function('require', 'exports', '_l', 'window', 'md', code)(
    (name: string) => stubs[name] ?? require(name),
    module.exports,
    (text: string) => text,
    { mdyAPI: send },
    { global: { Account: { accountId: 'me' } } },
  );
  const { default: ExportSheet } = module.exports as { default: ComponentType<Record<string, unknown>> };
  const columns = Object.freeze([
    Object.freeze({ controlId: 'normal', controlName: 'Name', type: 2, row: 0, col: 0 }),
    Object.freeze({ controlId: 'wfname', controlName: 'Workflow', type: 2, row: 0, col: 1 }),
    Object.freeze({ controlId: 'rowid', controlName: 'Duplicate ID', type: 2, row: 0, col: 2 }),
  ]);
  const onClose = t.mock.fn(() => {});
  const DialogOwner = () => {
    const [open, setOpen] = useState(true);
    return open
      ? h(ExportSheet, {
          columns,
          worksheetId: 'sheet',
          exportView: { viewId: 'view', viewType: 0, advancedSetting: {} },
          allCount: 1,
          selectRowIds: [],
          searchArgs: {},
          downLoadUrl: '/download',
          onClose: () => {
            onClose();
            setOpen(false);
          },
        })
      : null;
  };
  function button(name: string) {
    const match = Array.from(host.querySelectorAll('button')).find(node => node.textContent === name);
    assert.ok(match, `missing ${name} button`);
    return match;
  }
  const assertRowId = () => {
    assert.equal(Array.from(host.querySelectorAll('label')).filter(node => node.textContent === '记录ID').length, 1);
    assert.doesNotMatch(host.textContent, /Duplicate ID|Workflow/);
  };

  await act(() => root.render(h(DialogOwner, { key: 'first' })));
  assert.equal(button('导出').disabled, true);
  await act(async () => requests[0]!.reject(new Error('offline')));
  assert.equal(host.querySelector('[role="alert"]')?.textContent, '导出配置加载失败重试');
  await act(() => button('导出').click());
  await act(() => button('重试').click());
  assert.equal(button('导出').disabled, true);
  assert.equal(getToken.mock.callCount(), 0);
  assert.equal(send.mock.callCount(), 0);
  await act(async () => requests[1]!.resolve({ status: 0, edited: false }));
  assert.equal(button('导出').disabled, false);
  assertRowId();
  await act(async () => button('导出').click());
  assert.equal(onClose.mock.callCount(), 1);
  assert.equal(host.childElementCount, 0);

  for (const index of [2, 3]) {
    await act(() => root.render(h(DialogOwner, { key: `reopen-${index}` })));
    await act(async () => requests[index]!.resolve({ status: 0, edited: false }));
    assertRowId();
    await act(async () => button('导出').click());
    assert.equal(onClose.mock.callCount(), index);
    assert.equal(host.childElementCount, 0);
  }
  assert.deepEqual(
    send.mock.calls.map(call => call.arguments[2].exportControlsId),
    [
      ['rowid', 'normal'],
      ['rowid', 'normal'],
      ['rowid', 'normal'],
    ],
  );
  assert.deepEqual(
    columns.map(column => column.controlId),
    ['normal', 'wfname', 'rowid'],
  );
});
