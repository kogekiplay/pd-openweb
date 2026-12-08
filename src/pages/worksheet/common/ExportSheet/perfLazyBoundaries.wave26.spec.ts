import type { ComponentType, ReactNode } from 'react';
import type { Root } from 'react-dom/client';
import type { Window as TestWindow } from 'happy-dom';

process.env['NODE_ENV'] = 'development';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { act, createElement: h }: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { resolve }: typeof import('node:path') = require('node:path');
const { deferred, transformFileSync }: import('../../../../../scripts/spec-harness').SpecHarness =
  require('../../../../../scripts/spec-harness.ts');

const src = resolve(__dirname, '../../../..');
const worksheet = 'pages/worksheet/common';
const reference = 'pages/widgetConfig/widgetSetting/components/WorksheetReference';
const excel = `${worksheet}/WorksheetBody/ImportDataFromExcel/ErrorDialog`;
const translate = (text: string) => text;

function load<T>(file: string, mocks: Record<string, unknown> = {}, globals: Record<string, unknown> = {}): T {
  const result = transformFileSync(resolve(src, file), {
    plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(result?.code, file);
  const exports = {};
  const requireMock = (id: string) => Object.hasOwn(mocks, id) ? mocks[id] : require(id);
  new Function('exports', 'require', '_l', ...Object.keys(globals), result.code)(
    exports, requireMock, translate, ...Object.values(globals),
  );
  return exports as T;
}

function withBrowser(run: (browser: TestWindow) => Promise<void>) {
  const browser = new Window();
  const globals = { window: browser, document: browser.document, IS_REACT_ACT_ENVIRONMENT: true };
  const descriptors = Object.keys(globals).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
  Object.assign(globalThis, globals);
  return run(browser).finally(async () => {
    for (const [key, descriptor] of descriptors) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
    await browser.happyDOM.close();
  });
}

function Dialog({ visible, children, onCancel }: { visible: boolean; children?: ReactNode; onCancel: () => void }) {
  return visible ? h('div', { role: 'dialog' }, children, h('button', { onClick: onCancel }, 'Close')) : null;
}

function boundaryMocks() {
  const retryableComponent = load<{ default: unknown }>('utils/retryableComponent.tsx').default;
  const functionWrap = load<{ default: unknown }>('ming-ui/components/FunctionWrap.tsx', {
    'styled-components': { StyleSheetManager: ({ children }: { children: ReactNode }) => children },
    'src/common/shouldForwardProp': () => true,
    'src/common/theme/applyThemeVars': { currentThemeSeed: () => null },
    'src/common/theme/createRootWithAntdConfig': createRoot,
    'src/utils/common': { browserIsMobile: () => false },
  }).default;
  return {
    'src/utils/retryableComponent': retryableComponent,
    'ming-ui/components/FunctionWrap': functionWrap,
    'ming-ui': { Dialog, LoadDiv: () => 'Loading' },
  };
}

function click(browser: TestWindow, selector: string) {
  const button = browser.document.querySelector<import('happy-dom').HTMLElement>(selector);
  assert.ok(button, selector);
  button.click();
}

type ExportArgs = { worksheetId: string; appId: string; selectRowIds: string[] };
type DialogProps = ExportArgs & { onCancel: () => void; onClose: () => void };
type Open = (props: ExportArgs & { onClose?: () => void; onCancel?: () => void }) => void;

for (const [folder, entry, chunk, command, close] of [
  ['ExportSheet', 'index.ts', './ExportSheet', 'default', 'onClose'],
  ['ExportAttachment', 'index.tsx', './ExportAttachmentDialog', 'exportAttachment', 'onCancel'],
] as const) {
  test(`${folder} loads on open, retries once and remains closed when an abandoned load completes`, () =>
    withBrowser(async browser => {
      const pending = deferred<{ default: ComponentType<DialogProps> }>();
      let attempts = 0;
      const received: ExportArgs[] = [];
      const mocks = boundaryMocks();
      Object.defineProperty(mocks, chunk, { get() {
        if (++attempts === 1) throw new Error('offline');
        return Object.assign(pending.promise, { __esModule: true });
      } });
      const open = load<Record<typeof command, Open>>(`${worksheet}/${folder}/${entry}`, mocks)[command];
      assert.equal(attempts, 0);
      let closed = 0;
      await act(async () => {
        assert.equal(
          open({ worksheetId: 'abandoned', appId: 'app', selectRowIds: [], [close]: () => closed++ }),
          undefined,
        );
      });
      assert.equal(attempts, 1);
      assert.equal(browser.document.querySelectorAll('[role="alert"]').length, 1);
      await act(async () => click(browser, '[role="alert"] button'));
      assert.equal(attempts, 2);
      assert.equal(browser.document.querySelectorAll('[role="dialog"]').length, 1);
      await act(async () => click(browser, '[role="dialog"] button'));
      await act(async () => pending.resolve({ default: props => {
        const { worksheetId, appId, selectRowIds } = props;
        received.push({ worksheetId, appId, selectRowIds });
        return h(Dialog, { visible: true, onCancel: props[close] });
      } }));
      assert.equal(closed, 1);
      assert.deepEqual(received, []);
      assert.equal(browser.document.body.childElementCount, 0);
      const selected = { worksheetId: 'selected', appId: 'app', selectRowIds: ['row'] };
      await act(async () => open(selected));
      assert.equal(attempts, 2);
      assert.deepEqual(received, [selected]);
      assert.equal(browser.document.querySelectorAll('[role="dialog"]').length, 1);
      await act(async () => click(browser, '[role="dialog"] button'));
      assert.equal(browser.document.body.childElementCount, 0);
    }),
  );
}

test('field and worksheet reference share a chunk and use their original query parameters', () =>
  withBrowser(async browser => {
    const queries: unknown[] = [];
    const pass = ({ children }: { children?: ReactNode }) => children;
    const dialog = load<{ default: unknown }>(`${reference}/WorksheetReferenceDialog.tsx`, {
      'staticfiles/images/unReferenced.png': '/unReferenced.png',
      'ming-ui': { Dialog, ScrollView: pass, Support: () => null, LoadDiv: () => 'Loading' },
      'ming-ui/antd-components': { Tooltip: pass },
      'src/api/worksheet': { getWorksheetReferences: (params: unknown) => {
        queries.push(params);
        return Promise.resolve({ data: [] });
      } },
      'src/pages/workflow/api/worksheetReference': {},
      'src/utils/app': {},
      'src/utils/common': { emitter: { addListener() {}, removeListener() {} } },
      './config': load(`${reference}/config.ts`),
      './ReferenceModule': { WorksheetField: () => null },
      './styled': { ReferenceWrap: pass },
    });
    const pending = deferred<typeof dialog>();
    let attempts = 0;
    const entry = load<{
      default: ComponentType<ReferenceArgs>;
      renderDialog: (args: ReferenceArgs) => void;
    }>(`${reference}/index.tsx`, {
      ...boundaryMocks(),
      '../../../styled/style.less': {},
      get './WorksheetReferenceDialog'() {
        if (++attempts === 1) throw new Error('offline');
        return Object.assign(pending.promise, { __esModule: true });
      },
    });
    type ReferenceArgs = {
      type: number;
      globalSheetInfo: { worksheetId: string };
      data?: { controlId: string };
    };
    const container = browser.document.createElement('div');
    browser.document.body.appendChild(container);
    const root = createRoot(container as unknown as Parameters<typeof createRoot>[0]);
    let parentClicks = 0;
    const field = { type: 1, globalSheetInfo: { worksheetId: 'field-sheet' }, data: { controlId: 'field' } };
    const menu = h('div', { onClick: () => parentClicks++ }, h(entry.default, field));
    try {
      await act(async () => root.render(menu));
      await act(async () => root.render(null));
      assert.equal(attempts, 0);
      await act(async () => root.render(menu));
      await act(async () => click(browser, 'span'));
      assert.equal(parentClicks, 0);
      assert.equal(attempts, 1);
      assert.deepEqual(queries, []);
      await act(async () => click(browser, '[role="alert"] button'));
      assert.equal(browser.document.querySelectorAll('[role="dialog"]').length, 1);
      await act(async () => click(browser, '[role="dialog"] button'));
      await act(async () => pending.resolve(dialog));
      assert.deepEqual(queries, []);
      assert.equal(browser.document.querySelectorAll('[role="dialog"]').length, 0);
      await act(async () => click(browser, 'span'));
      assert.equal(parentClicks, 0);
      assert.equal(browser.document.querySelectorAll('[role="dialog"]').length, 1);
      await act(async () => click(browser, '[role="dialog"] button'));
      await act(async () => entry.renderDialog({ type: 2, globalSheetInfo: { worksheetId: 'sheet' } }));
      assert.equal(attempts, 2);
      assert.equal(browser.document.querySelectorAll('[role="dialog"]').length, 1);
      assert.deepEqual(queries.map(value => {
        const { worksheetId, controlId, type } = value as Record<string, unknown>;
        return { worksheetId, controlId, type };
      }), [
        { worksheetId: 'field-sheet', controlId: 'field', type: 1 },
        { worksheetId: 'sheet', controlId: undefined, type: 2 },
      ]);
    } finally {
      await act(async () => {
        browser.dispatchEvent(new browser.Event('popstate'));
        root.unmount();
      });
    }
  }),
);

test('Excel reports retry through a visible portal, ignore a late chunk after unmount and keep report modes', () =>
  withBrowser(async browser => {
    const requests: unknown[] = [];
    const sheets: unknown[] = [];
    const pass = ({ children }: { children?: ReactNode }) => children;
    const config = { WorksheetDownUrl: '/worksheet' };
    const counts = { addCount: 1, errorCount: 1, updateCount: 0, repeatCount: 0, skipCount: 0 };
    Object.assign(browser, { mdyAPI: (_a: string, _b: string, params: unknown, options: { ajaxOptions: { url: string } }) => {
      requests.push([options.ajaxOptions.url, params]);
      const batch = options.ajaxOptions.url.endsWith('GetImportLogs');
      return Promise.resolve({ data: batch ? [{ ...counts, worksheetId: 'id', worksheetName: 'name' }] : counts });
    } });
    const report = load<{ default: ComponentType }>(`${excel}/ErrorDialogContent.tsx`, {
      'ming-ui': { Dialog, Icon: () => null, ScrollView: pass },
      'ming-ui/antd-components': { Tooltip: pass },
      'src/api/worksheet': { getImportByAttachmentsLog: (params: unknown) => {
        requests.push(['attachments', params]);
        return Promise.resolve({ failAttachment: 1 });
      } },
      'src/pages/worksheet/components/DialogImportExcelCreate/SetImportExcelCreateWorksheetOrApp/WorksheetItem':
        ({ excelDetailData }: { excelDetailData: unknown }) => { sheets.push(excelDetailData); return null; },
      './index.less': {},
    }, { md: { global: { Config: config } } });
    const pending = deferred<typeof report>();
    let attempts = 0;
    type ReportArgs = { fileKey: string; isBatch?: boolean; isAttachment?: boolean };
    const { default: open } = load<{ default: (props: ReportArgs) => Root }>(`${excel}/index.tsx`, {
      ...boundaryMocks(),
      'src/common/theme/createRootWithAntdConfig': createRoot,
      get './ErrorDialogContent'() {
        if (++attempts === 1) throw new Error('offline');
        return Object.assign(pending.promise, { __esModule: true });
      },
    });
    assert.equal(attempts, 0);
    await act(async () => open({ fileKey: 'immediate' }).unmount());
    assert.equal(attempts, 0);
    let root: Root | undefined;
    await act(async () => { root = open({ fileKey: 'abandoned' }); });
    assert.equal(attempts, 1);
    assert.ok(browser.document.querySelector('[role="alert"]'));
    await act(async () => click(browser, '[role="alert"] button'));
    assert.equal(attempts, 2);
    await act(async () => root?.unmount());
    await act(async () => pending.resolve(report));
    assert.deepEqual(requests, []);
    assert.equal(browser.document.body.childElementCount, 0);
    for (const args of [
      { fileKey: 'normal', isBatch: false, isAttachment: false },
      { fileKey: 'batch', isBatch: true },
      { fileKey: 'attachment', isAttachment: true },
    ]) {
      await act(async () => { root = open(args); });
      assert.equal(browser.document.querySelectorAll('[role="dialog"]').length, 1);
      await act(async () => root?.unmount());
    }
    assert.equal(attempts, 2);
    assert.deepEqual(requests, [
      ['/worksheet/ExportExcel/GetSuccessCount', { randomKey: 'normal' }],
      ['/worksheet/ExportExcel/GetImportLogs', { randomKey: 'batch' }],
      ['attachments', { randomKey: 'attachment' }],
    ]);
    assert.deepEqual(sheets, [[{ ...counts, worksheetId: 'id', worksheetName: 'name', sheetId: 'id', sheetName: 'name' }]]);
  }),
);
