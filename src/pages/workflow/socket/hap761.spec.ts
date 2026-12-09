import type { ComponentType, ReactNode } from 'react';
import type { SpecHarness } from '../../../../scripts/spec-harness.ts';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { join }: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { act, createElement: h, useContext }: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { renderToStaticMarkup }: typeof import('react-dom/server') = require('react-dom/server');
const { transformFileSync }: SpecHarness = require('../../../../scripts/spec-harness.ts');

function loadModule<T>(
  relativePath: string,
  dependencies: Record<string, unknown>,
  globals: Record<string, unknown> = {},
): T {
  const code = transformFileSync(join(__dirname, relativePath), {
    plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'],
  })?.code;
  assert.ok(code);
  const mod = { exports: {} };
  const resolve = (id: string): unknown => Object.hasOwn(dependencies, id) ? dependencies[id] : require(id);
  new Function('module', 'exports', 'require', ...Object.keys(globals), code)(
    mod, mod.exports, resolve, ...Object.values(globals),
  );
  return mod.exports as T;
}

test('HAP 7.6.1 admits the supplemental Hong Kong number ranges', () => {
  const { specialTelVerify } = loadModule<{ specialTelVerify: (value?: string | null) => boolean }>(
    '../../../ming-ui/components/PhoneNumberInput/util.ts',
    { './DialCodeSelect': {}, './DialCodeSelect/utils': {} },
  );
  for (const prefix of ['3849', '4060', '4061', '4062', '4063', '5251', '7104', '5550', '5551', '8450', '8451']) {
    assert.equal(specialTelVerify(`+852${prefix}1234`), true, prefix);
  }
  for (const value of [
    '+85238481234', '+85240641234', '+85252521234', '+85271051234', '+85255521234', '+85284521234',
    '+8525251123', '+852525112345', 'x+85252511234', '+85252511234x', '', null, undefined,
  ]) {
    assert.equal(specialTelVerify(value), false, String(value));
  }
  for (const value of ['+61412345678', '+8613812345678', '+84912345678']) {
    assert.equal(specialTelVerify(value), true, value);
  }
});

type OpenProps = { worksheetId: string } & ({ create: true } | { create?: false; recordId: string });
type ModalModule = { openWorkflowPushRecordModal: (props: OpenProps) => Promise<void> };
type HostProps = OpenProps & { topModalZIndex: number; closeFnName: 'hideNewRecord' | 'hideRecordInfo' };

test('workflow record modals inherit the top visible HAP or Antd layer and only load the selected branch', async () => {
  const browser = new Window();
  const { document } = browser;
  const globals = { window: browser, document, IS_REACT_ACT_ENVIRONMENT: true };
  const previous = Object.keys(globals).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
  Object.assign(globalThis, globals);
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container as unknown as Parameters<typeof createRoot>[0]);
  const { default: ZIndexContext }: typeof import('antd/es/_util/zindexContext') = require('antd/es/_util/zindexContext');
  const opened: Array<{ Component: ComponentType<HostProps>; props: HostProps }> = [];
  const requests: string[] = [];
  function NewRecord() {
    return h('output', { 'data-kind': 'create' }, useContext(ZIndexContext));
  }
  function RecordInfo() {
    return h('output', { 'data-kind': 'detail' }, useContext(ZIndexContext));
  }
  const { openWorkflowPushRecordModal } = loadModule<ModalModule>('./openWorkflowPushRecordModal.tsx', {
    'ming-ui/components/FunctionWrap': (Component: ComponentType<HostProps>, props: HostProps) => {
      opened.push({ Component, props });
    },
    get 'worksheet/common/newRecord'() {
      requests.push('create');
      return { default: NewRecord, __esModule: true };
    },
    get 'worksheet/common/recordInfo/RecordInfoWrapper'() {
      requests.push('detail');
      return { default: RecordInfo, __esModule: true };
    },
  });

  function modal(className: string, zIndex: string, rects = [new browser.DOMRect(0, 0, 100, 100)]) {
    const node = document.createElement('div');
    node.className = className;
    node.style.visibility = 'visible';
    node.style.zIndex = zIndex;
    Object.defineProperty(node, 'getClientRects', { value: () => rects });
    document.body.append(node);
    return node;
  }

  async function verify(props: OpenProps, kind: 'create' | 'detail', zIndex: number, parent?: number) {
    requests.length = 0;
    await openWorkflowPushRecordModal(props);
    const last = opened.at(-1);
    assert.ok(last);
    assert.equal(last.props.closeFnName, kind === 'create' ? 'hideNewRecord' : 'hideRecordInfo');
    await act(async () => root.render(h(ZIndexContext.Provider, { value: parent }, h(last.Component, last.props))));
    assert.equal(container.querySelector(`output[data-kind="${kind}"]`)?.textContent, String(zIndex));
    assert.deepEqual([...new Set(requests)], [kind]);
  }

  try {
    modal('ant-modal-wrap', '1490');
    const hap = modal('hap-modal-wrap', '1580');
    modal('ant-modal-wrap', '5000').style.visibility = 'hidden';
    modal('hap-modal-wrap', '6000').style.display = 'none';
    modal('hap-modal-wrap', '7000', []);
    modal('ant-modal-wrap', '8000', [new browser.DOMRect(0, 0, 0, 0)]);
    modal('hap-modal-wrap', 'auto');
    modal('unrelated-modal', '9000');

    await verify({ worksheetId: 'sheet', recordId: 'row' }, 'detail', 1580);
    hap.style.visibility = 'hidden';
    await verify({ worksheetId: 'sheet', create: true }, 'create', 1490);
    await verify({ worksheetId: 'sheet', recordId: 'row' }, 'detail', 1600, 1600);
  } finally {
    await act(async () => root.unmount());
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
    await browser.happyDOM.close();
  }
});

test('workflow record chunk load failures reach the caller before opening a root', async () => {
  const failure = new Error('record chunk failed');
  const { openWorkflowPushRecordModal } = loadModule<ModalModule>('./openWorkflowPushRecordModal.tsx', {
    'ming-ui/components/FunctionWrap': () => assert.fail('failed loads must not open a modal'),
    get 'worksheet/common/newRecord'() {
      throw failure;
    },
    get 'worksheet/common/recordInfo/RecordInfoWrapper'() {
      throw failure;
    },
  });
  await assert.rejects(openWorkflowPushRecordModal({ worksheetId: 'sheet', create: true }), failure);
  await assert.rejects(openWorkflowPushRecordModal({ worksheetId: 'sheet', recordId: 'row' }), failure);
});

test('organization quota shows the single-worksheet limit only when finite and below unlimited', () => {
  const projectId = 'project';
  const translations = (text: string, ...values: unknown[]) => text.replace(/%(\d+)/g, (_, i) => String(values[Number(i)]));
  const { default: OrgQuota } = loadModule<{
    default: ComponentType<{ projectId: string; authority: number[]; data: Record<string, number> }>;
  }>(
    '../../Admin/homePage/components/orgQuota.tsx',
    {
      antd: { Progress: ({ percent }: { percent: number }) => h('progress', { value: percent }) },
      'ming-ui': { Icon: () => null },
      'ming-ui/antd-components': {
        Tooltip: ({ title, children }: { title: string; children: ReactNode }) => h('span', { title }, children),
        Button: (props: { 'aria-label': string }) => h('button', { 'aria-label': props['aria-label'] }),
      },
      '../../components/PurchaseExpandPack': () => null,
      '../../enum': { PERMISSION_ENUM: { USER_ANALYTICS: 1, FINANCE: 2 } },
      '../config': {
        UPLOAD_COUNT: [
          { key: 'effectiveApkCount', limit: 'limitApkCount', text: '应用数量' },
          { key: 'effectiveWorksheetRowCount', limit: 'limitAllWorksheetRowCount', text: '工作表总行数' },
        ],
      },
      '../styled': { TitleWrap: 'div' },
      '../utils': loadModule('../../Admin/homePage/utils.ts', {}),
      ...Object.fromEntries(['router/navigateTo', 'utils/common', 'utils/project'].map(id => [`src/${id}`, {}])),
    },
    { _l: translations, window: { platformENV: { isPlatform: true } }, md: { global: { Account: { projects: [{ projectId }] } } } },
  );
  const render = (limit?: number) => renderToStaticMarkup(
    h(OrgQuota, {
      projectId,
      authority: [],
      data: {
        effectiveApkCount: 1,
        limitApkCount: 4,
        effectiveWorksheetRowCount: 121,
        limitAllWorksheetRowCount: 2000,
        ...(limit === undefined ? {} : { limitWorksheetRowCount: limit }),
      },
    }),
  );
  const finite = render(12000);
  assert.match(finite, /统计组织内所有工作表加起来的总行数上限。/);
  assert.match(finite, /另注意：单张工作表最多支持 1\.2 万行。/);
  assert.match(finite, /aria-label="说明"/);
  assert.match(finite, /value="25\.00"/);
  assert.match(render(0), /另注意：单张工作表最多支持 0 行。/);
  for (const limit of [2147483647, 2147483648, undefined, Infinity, NaN, -1]) {
    const html = render(limit);
    assert.match(html, /统计组织内所有工作表加起来的总行数上限。/);
    assert.doesNotMatch(html, /单张工作表最多支持/);
  }
});
