import type { ComponentType } from 'react';
import type { SpecHarness } from '../../../../../scripts/spec-harness';

process.env['NODE_ENV'] = 'development';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { act, createElement: h, useState }: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { deferred, transformFileSync }: SpecHarness = require('../../../../../scripts/spec-harness.ts');

test('only the current Excel upload may publish token and preview data to the wizard', async t => {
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

  type Sheet = { sheetId: string; sheetName: string };
  type Preview = {
    message: string;
    data: {
      id: string;
      versionLimitSheetCount: number;
      currentSheetCount: number;
      data: (Sheet & {
        sheetNumber: number;
        rows: { cells: { columnNumber: number; value: string }[] }[];
        total: number;
      })[];
    };
  };
  type Upload = { name: string; key: string; type: string; serverName: string };
  const tokens = new Map<string, ReturnType<typeof deferred<string>>>();
  const previews = new Map<string, ReturnType<typeof deferred<Preview>>>();
  const writes: string[] = [];
  const stubs: Record<string, unknown> = {
    'react-redux': { connect: () => (component: ComponentType<Record<string, unknown>>) => component },
    'ming-ui': {},
    'src/api/appManagement': {
      getToken({ filePath }: { filePath: string }) {
        const token = deferred<string>();
        tokens.set(filePath, token);
        return token.promise;
      },
    },
    'src/api/homeApp': {},
    'src/components/checkPermission': {},
    'src/pages/Admin/enum': {},
    'src/pages/AppHomepage/AppCenter/components/SelectDBInstance': () => null,
    'src/pages/widgetConfig/config/widget.js': {},
    'src/pages/widgetConfig/util': {},
    'src/pages/worksheet/redux/actions/excelCreateAppAndSheet': {},
    'src/utils/enum': {},
    'src/utils/project': {},
    './DialogCreateApp': () => null,
    './DialogUpload': ({ fileUploaded, onCancel }: { fileUploaded: (file: Upload) => void; onCancel: () => void }) =>
      h(
        'div',
        null,
        ...['A', 'B', 'C', 'D'].map(name =>
          h(
            'button',
            {
              key: name,
              onClick: () =>
                fileUploaded({
                  name: `${name}.xlsx`,
                  key: name,
                  type: 'xlsx',
                  serverName: '/uploads/',
                }),
            },
            name,
          ),
        ),
        h('button', { onClick: onCancel }, 'cancel'),
      ),
    './SetImportExcelCreateWorksheetOrApp': ({
      visible,
      excelDetailData,
    }: {
      visible: boolean;
      excelDetailData: Sheet[];
    }) => (visible ? h('output', null, excelDetailData.map(sheet => sheet.sheetName).join(',')) : null),
  };
  const code = transformFileSync(`${__dirname}/index.tsx`)?.code;
  assert.ok(code);
  const module = { exports: {} };
  new Function('require', 'exports', 'window', 'md', '_l', code)(
    (name: string) => stubs[name] ?? require(name),
    module.exports,
    {
      platformENV: {},
      mdyAPI(
        _controller: string,
        _action: string,
        { token }: { token: string },
        options: { ajaxOptions: { url: string } },
      ) {
        assert.match(options.ajaxOptions.url, /\/Import\/Preview$/);
        const preview = deferred<Preview>();
        previews.set(token, preview);
        return preview.promise;
      },
    },
    { global: { Account: { accountId: 'me' }, Config: { WorksheetDownUrl: '/worksheet' } } },
    (text: string) => text,
  );
  const { default: Wizard } = module.exports as { default: ComponentType<Record<string, unknown>> };
  function Owner() {
    const [sheets, setSheets] = useState<Sheet[]>([]);
    const [visible, setVisible] = useState(false);
    return h(Wizard, {
      projectId: 'P',
      createType: 'app',
      appInfo: {},
      excelDetailData: sheets,
      setDataDialogVisible: visible,
      onCancel: () => {},
      changeDialogUploadVisible: (next: boolean) => writes.push(`upload:${next}`),
      changeSetDataDialogVisible: (next: boolean) => {
        writes.push(`preview:${next}`);
        setVisible(next);
      },
      changeDialogCreateAppVisible: (next: boolean) => writes.push(`app:${next}`),
      updateAppInfo: () => writes.push('appInfo'),
      updateExcelDetailData: (next: Sheet[]) => {
        writes.push('sheets');
        setSheets(next);
      },
      updateSelectedImportSheetIds: () => writes.push('ids'),
      updateCurrentSheetInfo: () => writes.push('current'),
    });
  }
  const click = (name: string) =>
    act(() => {
      const button = Array.from(host.querySelectorAll('button')).find(b => b.textContent === name);
      assert.ok(button);
      button.click();
    });
  const token = (id: string) =>
    act(async () => {
      const pending = tokens.get(`/uploads/${id}`);
      assert.ok(pending);
      pending.resolve(id);
    });
  const resolve = (id: string) =>
    act(async () => {
      const pending = previews.get(id);
      assert.ok(pending);
      pending.resolve({
        message: `socket-${id}`,
        data: {
          id,
          versionLimitSheetCount: 0,
          currentSheetCount: 0,
          data: [
            {
              sheetId: id,
              sheetNumber: 0,
              sheetName: `Sheet ${id}`,
              total: 1,
              rows: [{ cells: [{ columnNumber: 0, value: 'Heading' }] }],
            },
          ],
        },
      });
    });
  await act(() => root.render(h(Owner)));
  await click('A');
  await token('A');
  await click('B');
  const beforeA = writes.length;
  await resolve('A');
  assert.equal(writes.length, beforeA);
  assert.equal(host.querySelector('output'), null);
  await token('B');
  await resolve('B');
  assert.equal(host.querySelector('output')?.textContent, 'Sheet B');

  await click('C');
  await token('C');
  await click('D');
  await click('cancel');
  await token('D');
  assert.equal(previews.has('D'), false);
  await act(() => root.render(null));
  const beforeC = writes.length;
  await resolve('C');
  assert.equal(writes.length, beforeC);

  await act(() => root.render(h(Owner)));
  await click('A');
  await token('A');
  await act(() => root.render(null));
  const beforeUnmountedPreview = writes.length;
  await resolve('A');
  assert.equal(writes.length, beforeUnmountedPreview);
});
