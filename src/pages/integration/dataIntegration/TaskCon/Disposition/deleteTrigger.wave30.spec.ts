import type { ComponentType } from 'react';
import type { TestContext } from 'node:test';
import type { SpecHarness } from '../../../../../../scripts/spec-harness';

process.env['NODE_ENV'] = 'development';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const React: typeof import('react') = require('react');
const { act, createElement: h } = React;
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { resolve }: typeof import('node:path') = require('node:path');
const { createRequire }: typeof import('node:module') = require('node:module');
const { transformFileSync }: SpecHarness = require('../../../../../../scripts/spec-harness.ts');

const source = (name: string) => ['src', name].join('/');
const relative = (file: string) => resolve(__dirname, file);

function load(file: string, stubs: Record<string, unknown> = {}, globals: Record<string, unknown> = {}) {
  const filename = resolve(__dirname, '../../../../../../src', file);
  const code = transformFileSync(filename)?.code;
  assert.ok(code);
  const fixture: { exports: { default: unknown } } = { exports: { default: undefined } };
  const localRequire = createRequire(filename);
  const overrides = { _l: (text: string) => text, alert: () => {}, ...globals };
  new Function('module', 'exports', 'require', ...Object.keys(overrides), code)(
    fixture,
    fixture.exports,
    (name: string) => (name in stubs ? stubs[name] : name.endsWith('.less') ? {} : localRequire(name)),
    ...Object.values(overrides),
  );
  return fixture.exports.default;
}

function mount(t: TestContext) {
  const browser = new Window();
  const host = browser.document.createElement('div');
  browser.document.body.append(host);
  Object.assign(globalThis, {
    window: browser,
    document: browser.document,
    Element: browser.Element,
    HTMLElement: browser.HTMLElement,
    SVGElement: browser.SVGElement,
    ShadowRoot: browser.ShadowRoot,
    MutationObserver: browser.MutationObserver,
    ResizeObserver: browser.ResizeObserver,
    getComputedStyle: browser.getComputedStyle.bind(browser),
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  const root = createRoot(host as unknown as HTMLElement);
  t.after(async () => {
    await act(async () => root.unmount());
    await browser.happyDOM.close();
  });
  return { browser, host, root };
}

test('delete workflow help is focusable and independent of the checkbox in both editors', async t => {
  const { browser, host, root } = mount(t);
  const Checkbox = load('ming-ui/components/Checkbox.tsx');
  const { Tooltip }: typeof import('antd') = require('antd');
  const empty = () => null;
  const ming = { Checkbox, Icon: empty, LoadDiv: empty, Input: empty, RadioGroup: empty };
  const constants = {
    DATABASE_TYPE: { APPLICATION_WORKSHEET: 'APP', MYSQL: 'MYSQL' },
    CREATE_TYPE: { NEW: 'NEW', SELECT_EXIST: 'EXIST' },
    CREATE_TYPE_RADIO_LIST: [],
    TRIGGER_WORKFLOW_CHECKBOX_OPTIONS: [
      { key: 'insertTrigger', text: '新增记录时触发' },
      { key: 'updateTrigger', text: '更新记录时触发' },
      { key: 'deleteTrigger', text: '删除记录时触发' },
    ],
  };
  const saves: Array<{ flowId: string; projectId: string; deleteTrigger: boolean }> = [];
  const Disposition = load(relative('index.tsx'), {
    'ming-ui': ming,
    'ming-ui/antd-components': { Tooltip },
    'ming-ui/functions': { dialogSelectUser: empty },
    [source('pages/integration/api/account')]: { getAccounts: async () => [] },
    [source('pages/integration/api/taskFlow.js')]: {
      saveConfig: async (request: (typeof saves)[number]) => (saves.push(request), true),
    },
    [source('pages/integration/dataIntegration/constant.js')]: constants,
    [source('pages/workflow/WorkflowSettings/Detail/components/Member/index.jsx')]: empty,
    [source('pages/workflow/WorkflowSettings/enum.js')]: { NODE_TYPE: {}, USER_TYPE: {} },
  }) as ComponentType<Record<string, unknown>>;

  const workflowConfig = { insertTrigger: false, updateTrigger: false, deleteTrigger: false };
  await act(async () =>
    root.render(
      h(Disposition, {
        flowId: 'flow',
        currentProjectId: 'project',
        onUpdate: empty,
        flowData: {
          workflowConfig,
          ownerList: ['owner'],
          flowNodes: [{ nodeType: 'DEST_TABLE', nodeConfig: { config: { dsType: 'APP' } } }],
        },
      }),
    ),
  );

  const deleteLabel = () => {
    const label = [...host.querySelectorAll('label')].find(node => node.textContent === '删除记录时触发');
    assert.ok(label);
    return label;
  };
  const check = () => deleteLabel().querySelector('input')!.checked;
  async function openHelp() {
    const help = host.querySelector<typeof host>('button[aria-label="删除记录触发说明"]');
    assert.ok(help);
    assert.equal(help.closest('label'), null);
    assert.equal(deleteLabel().parentElement, help.parentElement);
    for (const key of ['Enter', ' ']) {
      await act(async () => {
        help.focus();
        assert.equal(browser.document.activeElement, help);
        help.dispatchEvent(new browser.KeyboardEvent('keydown', { key, bubbles: true }));
        help.dispatchEvent(new browser.KeyboardEvent('keyup', { key, bubbles: true }));
        // happy-dom does not synthesize a native button click from keyboard events.
        help.click();
      });
      assert.equal(check(), false);
    }
    await act(async () => help.click());
    assert.equal(check(), false);
  }
  await openHelp();
  await act(async () => host.querySelector<typeof host>('.saveBtn')!.click());
  assert.equal(saves.length, 0);
  await act(async () => deleteLabel().click());
  assert.equal(check(), true);
  await act(async () => host.querySelector<typeof host>('.saveBtn')!.click());
  assert.deepEqual(saves, [
    { flowId: 'flow', projectId: 'project', accountIds: ['owner'], ...workflowConfig, deleteTrigger: true },
  ]);

  const field = { id: 'id', name: 'ID', alias: 'ID', jdbcTypeId: 12, mdType: 2, isPk: true, isCheck: true };
  const submissions: Array<Array<{ workflowConfig: { deleteTrigger: boolean } }>> = [];
  const Connector = load(
    relative('../../connector/components/OnlySyncStep/index.tsx'),
    {
      'ming-ui': ming,
      'ming-ui/antd-components': { Tooltip },
      [source('api/worksheet')]: {},
      [source('utils/typedStyled')]: require('styled-components').default,
      [source('pages/widgetConfig/util')]: { getIconByType: String },
      '../../../../api/datasource': {
        getTableFields: async () => [field],
        fieldsDataTypeMatch: async () => ({ matchedTypes: {} }),
      },
      '../../../constant': constants,
      '../../../utils': {
        getDefaultData: (mapping: unknown) => mapping,
        getInitFieldsMapping: () => [{ sourceField: field, destField: field }],
        isNotSupportField: () => false,
      },
      '../../../components/FieldsMappingList/index': empty,
      '../../../components/SelectTables': empty,
      '../../../components/TimingSetting': empty,
      './LeftTableList': ({ setCurrentTab }: { setCurrentTab(tab: object): void }) =>
        h(
          'button',
          { id: 'source-table', onClick: () => setCurrentTab({ db: 'db', table: 'table', tableName: 'Table' }) },
          'Source table',
        ),
      './SheetGroupSelect': empty,
    },
    { md: { global: { Account: { accountId: 'owner' } } } },
  ) as ComponentType<Record<string, unknown>>;
  await act(async () =>
    root.render(
      h(Connector, {
        currentProjectId: 'project',
        source: { id: 'source', type: 'MYSQL' },
        dest: { id: 'destination', type: 'APP' },
        setSubmitData: (data: (typeof submissions)[number]) => submissions.push(data),
      }),
    ),
  );
  await act(async () => host.querySelector<typeof host>('#source-table')!.click());
  assert.equal(submissions.at(-1)?.[0]?.workflowConfig.deleteTrigger, false);
  const initialSubmissions = submissions.length;
  await openHelp();
  assert.equal(submissions.length, initialSubmissions);
  await act(async () => deleteLabel().click());
  assert.equal(check(), true);
  assert.equal(submissions.length, initialSubmissions + 1);
  assert.equal(submissions.at(-1)?.[0]?.workflowConfig.deleteTrigger, true);
});
