import type { ReactNode } from 'react';
import type { SpecHarness } from '../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const React: typeof import('react') = require('react');
const harness: SpecHarness = require('../../../../../scripts/spec-harness.ts');
const root = path.resolve(__dirname, '../../../../..');

type Props = Record<string, unknown>;

function eventHandler(node: ReactNode, event: string): (() => unknown) | undefined {
  if (!React.isValidElement<Props>(node)) return undefined;
  if (node.props['data-event'] === event) return node.props['onClick'] as () => unknown;
  for (const child of React.Children.toArray(node.props['children'] as ReactNode)) {
    const handler = eventHandler(child, event);
    if (handler) return handler;
  }
  return undefined;
}

async function main() {
  const trace: unknown[] = [];
  let failChunk = false;
  let precheckEnabled = true;
  Reflect.set(globalThis, 'window', { isChrome: true });
  Reflect.set(globalThis, 'name', '');
  Reflect.set(globalThis, '_l', (text: string) => text);
  Reflect.set(globalThis, 'alert', (message: unknown) => trace.push(['alert', message]));
  Reflect.set(globalThis, 'safeParse', JSON.parse);
  const record = { rowid: 'row' };
  const template = { id: 'barcode', type: 4, name: 'Barcode' };
  const printTypes = { SYS_PRINT: 0, WORD_PRINT: 2, QR_CODE_PRINT: 3, BAR_CODE_PRINT: 4, EXCEL_PRINT: 5, CLOUD_PRINT: 6 };
  const Stub = () => null;
  const stubs: Props = {
    'ming-ui': { Icon: Stub, LoadDiv: Stub, Menu: Stub, MenuItem: Stub },
    'ming-ui/antd-components': { Tooltip: Stub },
    'src/api/webCache': {},
    'src/api/worksheet': {
      getRowDetail: async (params: unknown) => {
        trace.push(['row', params]);
        return { rowData: JSON.stringify(record), templateControls: [] };
      },
    },
    'src/pages/Print/core/config': { PRINT_TYPE: printTypes },
    'src/utils/project': { getFeatureStatus: () => '1', addBehaviorLog() {} },
    'src/utils/enum': { VersionProductType: {} },
    'worksheet/common/PrintQrBarCode/enum': { getPrintCardInfoOfTemplate: () => ({}) },
    './RecordPrint/printCount': {
      precheckTemplatePrint: async () => precheckEnabled,
    },
    '../recordInfo/RecordForm/RecordPrint/printCount': {
      precheckPrint: async () => ({ successRows: [{ rowId: 'row' }], failedRows: [] }),
    },
    '../printRowUtils': { normalizePrintableRows: (rows: unknown) => rows },
  };
  const load = (filename: string, extra: Props = {}) => {
    const code = harness.transformFileSync(path.join(root, filename), {
      plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'],
    })?.code;
    assert.ok(code);
    const module = { exports: {} as Props };
    new Function('module', 'exports', 'require', code)(module, module.exports, (request: string): unknown => {
      let method: string | undefined;
      if (request.endsWith('/ImportDataFromExcel')) method = 'importDataFromExcel';
      if (request.endsWith('/GeneratingPdf')) method = 'generatePdf';
      if (request.endsWith('/PrintQrBarCode')) method = 'printQrBarCode';
      if (method) {
        trace.push(['load', method]);
        if (failChunk) throw new Error('Chunk unavailable');
        return { [method]: (options: unknown) => trace.push([method, options]) };
      }
      if (Object.hasOwn(extra, request)) return extra[request];
      if (Object.hasOwn(stubs, request)) return stubs[request];
      if (/^(?:src\/|worksheet\/|ming-ui\/|\.)/.test(request)) return {};
      return require(request);
    });
    return module.exports;
  };
  const worksheet = 'src/pages/worksheet';
  {
    const { Window }: typeof import('happy-dom') = require('happy-dom');
    const browser = new Window();
    const globals = { window: browser, document: browser.document, IS_REACT_ACT_ENVIRONMENT: true };
    const previousGlobals = Object.keys(globals).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
    Object.assign(globalThis, globals);
    const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
    const container = browser.document.createElement('div');
    const batchRoot = createRoot(container as unknown as Parameters<typeof createRoot>[0]);
    const visibility: boolean[] = [];
    const BatchOperate = load(`${worksheet}/common/BatchOperate/BatchOperate.tsx`, {
      'src/api/worksheet': { getWorksheetBtns: async () => [] },
      'src/pages/FormSet/config.js': { permitList: { batchEdit: 'batchEdit' } },
      'src/pages/FormSet/util.js': { isOpenPermit: (permit: string) => permit === 'batchEdit' },
      'src/utils/retryableComponent': () => Stub,
      'src/utils/translate': { replaceBtnsTranslateInfo: (_appId: string, buttons: unknown) => buttons },
      'worksheet/components/Animations/DropMotion': ({ visible }: { visible: boolean }) => {
        visibility.push(visible);
        return null;
      },
      'worksheet/components/IconText': Stub,
      'worksheet/redux/actions/util': { canEditApp: () => false, canEditData: () => false },
      './PrintList': Stub,
    })['default'] as React.ComponentClass<Props, { loading: boolean }>;
    const rows = Array.from({ length: 7 }, (_, i) => ({ rowid: `row-${i}` }));
    const props = { worksheetId: 'sheet', viewId: 'view', worksheetInfo: {}, rows, permission: { canEdit: true } };
    const selected = { ...props, selectedRows: rows, selectedLength: rows.length };
    const ref = React.createRef<React.Component<Props, { loading: boolean }>>();
    try {
      assert.equal(new BatchOperate(selected).state.loading, false, 'Selected records are ready on construction');
      await React.act(async () => batchRoot.render(React.createElement(BatchOperate, { ...selected, key: 'direct', ref })));
      assert.equal(visibility[0], true, 'A direct mount is visible on its first render');
      assert.equal(ref.current?.state.loading, false);

      visibility.length = 0;
      await React.act(async () => batchRoot.render(React.createElement(BatchOperate, {
        ...props, selectedRows: [], selectedLength: 0, key: 'persistent', ref,
      })));
      const mounted = ref.current;
      assert.equal(mounted?.state.loading, true);
      assert.equal(visibility[0], false);
      await React.act(async () => batchRoot.render(React.createElement(BatchOperate, { ...selected, key: 'persistent', ref })));
      assert.equal(ref.current, mounted, 'The update keeps the persistent instance mounted');
      assert.equal(ref.current?.state.loading, false);
      assert.equal(visibility.at(-1), true);
    } finally {
      await React.act(async () => batchRoot.unmount());
      await browser.happyDOM.close();
      for (const [key, descriptor] of previousGlobals) {
        if (descriptor) Object.defineProperty(globalThis, key, descriptor);
        else Reflect.deleteProperty(globalThis, key);
      }
    }
  }

  const importMenu = load(`${worksheet}/common/Sheet/ImportMenu.tsx`)['default'] as (props: Props) => ReactNode;
  const args = { isCharge: true, appId: 'app', worksheetId: 'sheet', worksheetName: 'Sheet' };
  const importClick = eventHandler(importMenu({
    ...args,
    controls: [],
    allowAdd: true,
    onMenuClick: () => trace.push('close menu'),
  }), 'importExcel');
  assert.ok(importClick);
  assert.deepEqual(trace, []);
  const settle = () => new Promise(resolve => setImmediate(resolve));
  failChunk = true;
  importClick();
  await settle();
  assert.deepEqual(trace.splice(0), ['close menu', ['load', 'importDataFromExcel'], ['alert', '加载失败，请重试']]);
  failChunk = false;
  importClick();
  await settle();
  assert.deepEqual(trace.splice(0), ['close menu', ['load', 'importDataFromExcel'], ['importDataFromExcel', args]]);

  const singlePrint = load(`${worksheet}/common/recordInfo/RecordForm/PrintList.tsx`)['handleTemplateRecordPrint'] as (
    props: Props,
  ) => Promise<void>;
  const singleArgs = { ...args, template, viewId: 'view', recordId: 'row', projectId: 'project' };
  precheckEnabled = false;
  await singlePrint(singleArgs);
  assert.deepEqual(trace, [], 'A blocked precheck does not request the PDF or the row detail');
  precheckEnabled = true;
  failChunk = true;
  await singlePrint(singleArgs);
  assert.deepEqual(trace.splice(0), [
    ['row', { appId: 'app', viewId: 'view', worksheetId: 'sheet', rowId: 'row', getTemplate: true }],
    ['load', 'generatePdf'], ['alert', '加载失败，请重试'],
  ]);
  failChunk = false;
  await singlePrint(singleArgs);
  assert.deepEqual(trace.splice(0).slice(1), [
    ['load', 'generatePdf'],
    ['generatePdf', {
      templateId: 'barcode', appId: 'app', worksheetId: 'sheet', viewId: 'view', projectId: 'project',
      selectedRows: [record], controls: [], zIndex: 9999,
    }],
  ]);

  let stateIndex = 0;
  const batchPrintMenu = load(`${worksheet}/common/BatchOperate/PrintList.tsx`, {
    react: {
      ...React,
      useEffect() {},
      useState: (value: unknown) => [[false, true][stateIndex++] ?? value, () => {}],
    },
  })['default'] as (props: Props) => ReactNode;
  const menu = batchPrintMenu({
    ...args, controls: [], selectedRows: [record], count: 1, showCodePrint: true, templateList: [template],
  });
  assert.deepEqual(trace, [], 'Opening the print menu keeps both implementations unloaded');
  for (const [event, printType] of [['qrCode', 1], ['barCode', 3]] as const) {
    const click = eventHandler(menu, event);
    assert.ok(click, event);
    await click();
    const [request, called] = trace.splice(0);
    assert.deepEqual(request, ['load', 'printQrBarCode']);
    assert.ok(Array.isArray(called));
    assert.equal(called[0], 'printQrBarCode');
    assert.equal(called[1].printType, printType);
    assert.deepEqual(called[1].selectedRows, [record]);
  }
  const clickTemplate = eventHandler(menu, 'printTemp-0');
  assert.ok(clickTemplate);
  await clickTemplate();
  await settle();
  const [request, called] = trace.splice(0);
  assert.deepEqual(request, ['load', 'generatePdf']);
  assert.ok(Array.isArray(called));
  assert.equal(called[0], 'generatePdf');
  assert.equal(called[1].templateId, 'barcode');

  for (const [file, dependency] of [
    [`${worksheet}/components/RelateRecordTable/RelateRecordBtn.tsx`, 'ImportDataFromExcel'],
    [`${worksheet}/views/CustomWidgetView/widgetFunctions.ts`, 'ImportDataFromExcel'],
    [`${worksheet}/common/BatchOperate/BatchOperate.tsx`, 'PrintQrBarCode'],
    ['src/pages/Mobile/components/RecordInfo/MobilePrintList/index.tsx', 'GeneratingPdf'],
  ]) {
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    assert.doesNotMatch(source, new RegExp(`from ['"][^'"]+/${dependency}['"]`), file);
    assert.match(source, new RegExp(`import\\(['"][^'"]+/${dependency}['"]\\)`), file);
  }
  console.log('Worksheet batch visibility, gated module loads, retries, and print prechecks passed');
}

main().catch(error => { console.error(error); process.exitCode = 1; });
