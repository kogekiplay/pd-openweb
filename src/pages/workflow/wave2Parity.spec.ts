const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const React: typeof import('react') = require('react');
const { renderToStaticMarkup }: typeof import('react-dom/server') = require('react-dom/server');
const {
  ROOT,
  readSource,
  transformFileSync,
}: import('../../../scripts/spec-harness.ts').SpecHarness = require('../../../scripts/spec-harness.ts');
const basePath = `${ROOT}/src/pages/workflow`;
const { getValidApproveCards, formatDoneTypeCount } =
  require('./MyProcess/selection.ts') as typeof import('./MyProcess/selection');
const { getPartitionOptions, isSerialExecuteType, isValidPartitionSelection } =
  require('./WorkflowSettings/ProcessConfig/partition.ts') as typeof import('./WorkflowSettings/ProcessConfig/partition');
const { getFollowerFields, hasFollowerValue, getFollowerValueLabel } =
  require('./WorkflowSettings/recordFollowers.ts') as typeof import('./WorkflowSettings/recordFollowers');
const { normalizeAgentErrorMessage, isAgentLogItemFailed, decorateFailedAgentHistory } =
  require('./WorkflowSettings/History/components/agentHistoryErrors.ts') as typeof import('./WorkflowSettings/History/components/agentHistoryErrors');
const { getApprovalPrintMode, printRequestKey, selectPrintTemplates } =
  require('./components/ExecDialog/components/PrintList/printOptions.ts') as typeof import('./components/ExecDialog/components/PrintList/printOptions');

function load<T>(file: string, imports: Record<string, unknown>, globals: Record<string, unknown> = {}): T {
  const code = transformFileSync(`${basePath}/${file}`)?.code;
  assert.ok(code);
  const moduleLike = { exports: {} };
  const stubRequire = (name: string): unknown => {
    if (name in imports) return imports[name];
    if (name.startsWith('.') || name.startsWith('ming-ui') || name.startsWith('src/')) return {};
    return require(name);
  };
  new Function('module', 'exports', 'require', '_l', ...Object.keys(globals), code)(
    moduleLike,
    moduleLike.exports,
    stubRequire,
    (value: string) => value,
    ...Object.values(globals),
  );
  return moduleLike.exports as T;
}

function deferred<T>() {
  let resolve = (_value: T) => {};
  const promise = new Promise<T>(complete => {
    resolve = complete;
  });
  let aborted = false;
  return {
    promise: Object.assign(promise, {
      abort: () => {
        aborted = true;
      },
    }),
    resolve,
    aborted: () => aborted,
  };
}
const settle = () => new Promise<void>(resolve => setImmediate(resolve));

test('goto registers on canvas and detail and requires an available non-self target', () => {
  const { isValidGotoTarget } = load<{
    isValidGotoTarget(target: string | undefined, current: string, targets: { id: string }[]): boolean;
  }>('WorkflowSettings/Detail/Goto/index.tsx', {});
  const targets = [{ id: 'self' }, { id: 'target' }];
  assert.equal(isValidGotoTarget('target', 'self', targets), true);
  for (const target of [undefined, 'self', 'deleted']) assert.equal(isValidGotoTarget(target, 'self', targets), false);
  assert.match(readSource(basePath, 'WorkflowSettings/enum.ts'), /GOTO: 35/);
  for (const folder of ['Detail', 'EditFlow']) {
    assert.match(readSource(basePath, `WorkflowSettings/${folder}/nodeModules.ts`), /35: Goto/);
    assert.match(readSource(basePath, `WorkflowSettings/${folder}/index.tsx`), /if \(!NodeComponent\)/);
  }
});

test('record follower actions start as add and validate chosen members or dynamic values', () => {
  const [field] = getFollowerFields([{ controlId: 'followers', type: 26 }]);
  assert.ok(field);
  assert.equal(field.addType, 1);
  assert.equal(hasFollowerValue(field), false);
  assert.equal(hasFollowerValue({ fieldValue: '{"name":"invalid"}' }), false);
  const members = { ...field, fieldValue: '[{"fullName":"Taylor"}]' };
  assert.equal(hasFollowerValue(members), true);
  assert.equal(getFollowerValueLabel(members), 'Taylor');
  const reference = { ...field, fieldValueId: 'member', nodeName: 'Record', fieldValueName: 'Owner' };
  assert.equal(hasFollowerValue(reference), true);
  assert.equal(getFollowerValueLabel(reference), 'Record-Owner');
});

test('partition serial mode accepts one to three distinct supported columns and uses V2 queues', async () => {
  assert.equal(isSerialExecuteType(4), true);
  assert.equal(isSerialExecuteType(1), false);
  for (const fields of [undefined, [], [''], ['a', 'a'], ['a', 'b', 'c', 'd']]) {
    assert.equal(isValidPartitionSelection(fields), false);
  }
  assert.equal(isValidPartitionSelection(['a', 'b', 'c']), true);
  assert.deepEqual(
    getPartitionOptions([
      { type: 26, controlId: 'owner', controlName: 'Owner' },
      { type: 2, controlId: 'text', controlName: 'Text' },
    ]),
    [{ label: 'Owner', value: 'owner' }],
  );

  const requests: { action: string; args: unknown; url: string }[] = [];
  const { default: activity } = load<{
    default: {
      getPartitionList(args: object): Promise<unknown>;
      getList_2(args: object): Promise<unknown>;
      remove_1(args: object): Promise<unknown>;
    };
  }>(
    'apiV2/activity.ts',
    {
      './base': {
        __esModule: true,
        default: { server: () => '/workflow', ajaxOptions: {} },
        controllerName: 'Workflow',
      },
    },
    {
      $: { extend: Object.assign },
      mdyAPI: (_controller: string, action: string, args: unknown, options: { ajaxOptions: { url: string } }) => {
        requests.push({ action, args, url: options.ajaxOptions.url });
        return Promise.resolve([]);
      },
    },
  );
  await activity.getPartitionList({ processId: 'p' });
  await activity.getList_2({ processId: 'p', sequenceId: 's', pageIndex: 2 });
  await activity.remove_1({ processId: 'p', sequenceId: 's' });
  assert.deepEqual(
    requests.map(item => item.url),
    ['/workflow/activity/getPartitionList', '/workflow/activity/getList', '/workflow/activity/remove'],
  );
  assert.deepEqual(requests[1]?.args, { processId: 'p', sequenceId: 's', pageIndex: 2 });
  assert.deepEqual(requests[2]?.args, { processId: 'p', sequenceId: 's' });
});

test('batch approvals use eligible current records only and deduplicate by workId', () => {
  const old = { workId: 'recent', flowNode: { batchApprove: true }, name: 'cached' };
  const recent = { ...old, name: 'updated' };
  const changed = { workId: 'disabled', flowNode: { batchApprove: false }, name: 'changed' };
  const removed = { workId: 'removed', flowNode: { batchApprove: true }, name: 'absent' };
  assert.deepEqual(
    getValidApproveCards([old, old, { ...changed, flowNode: { batchApprove: true } }, removed], [recent, changed]),
    [recent],
  );
});

test('done counts merge handled categories and discard a result from a previous filter', async () => {
  assert.deepEqual(formatDoneTypeCount({ 3: 2, 4: 5, 5: 1, 0: 9, invalid: '2' }), { '-1': 7, '5': 1, '0': 9 });
  type State = Record<string, unknown> & { doneTypeCount?: Record<string, number> };
  type Instance = {
    state: State;
    setState(update: Partial<State> | ((state: State) => Partial<State>)): void;
    getTodoList(): void;
    handleBatchApprove(signature: unknown, type: number): void;
  };
  const counts = [deferred<object>(), deferred<object>()];
  let index = 0;
  let submissions = 0;
  const { default: MyProcess } = load<{ default: new (props: object) => Instance }>(
    'MyProcess/index.tsx',
    {
      './selection': { getValidApproveCards, formatDoneTypeCount },
      './config': { TABS: { COMPLETE: 5, WAITING_APPROVE: 1 }, getStateParam: () => ({}) },
      'src/pages/workflow/api/instanceVersion': {
        getTodoList: () => Object.assign(Promise.resolve([]), { abort() {} }),
        getDoneTypeCount: () => counts[index++]?.promise,
        batch2: () => {
          submissions += 1;
        },
      },
    },
    { localStorage: { getItem: () => null } },
  );
  const view = new MyProcess({ activeTab: 5, countData: {} });
  view.setState = update => {
    view.state = { ...view.state, ...(typeof update === 'function' ? update(view.state) : update) };
  };
  view.getTodoList();
  await settle();
  view.state = { ...view.state, list: [], filter: { type: 5 }, isMore: true, pageIndex: 1, loading: false };
  view.getTodoList();
  assert.equal(counts[0]?.aborted(), true);
  counts[1]?.resolve({ 3: 3, 4: 1, 5: 7 });
  await settle();
  counts[0]?.resolve({ 3: 90, 4: 90 });
  await settle();
  assert.deepEqual(view.state.doneTypeCount, { '-1': 4, '5': 7 });
  view.state = { ...view.state, list: [], approveCards: [{ workId: 'old', flowNode: { batchApprove: true } }] };
  view.handleBatchApprove(null, 4);
  assert.equal(submissions, 0);
});

test('AI recommendation updates only the requested Agent and unlocks on completion', async () => {
  type AgentState = Record<string, unknown> & {
    data: { name: string; model?: string };
    recommendModelLoading?: boolean;
  };
  type Instance = {
    props: Record<string, unknown>;
    state: AgentState;
    mounted: boolean;
    recommendModel(): void;
    componentDidUpdate(previous: Record<string, unknown>): void;
    setState(update: Partial<AgentState>): void;
  };
  const first = deferred<string>();
  const next = deferred<string>();
  const calls: unknown[] = [];
  const { default: Agent } = load<{ default: new (props: Record<string, unknown>) => Instance }>(
    'WorkflowSettings/Detail/Agent/index.tsx',
    {
      '../../../apiV2/flowNode': {
        recommendAgentModel: (args: unknown) => {
          calls.push(args);
          return calls.length === 1 ? first.promise : next.promise;
        },
      },
      '../../../api/flowNode': { getNodeDetail: () => Object.assign(Promise.resolve({ name: 'B' }), { abort() {} }) },
    },
  );
  const agent = new Agent({ processId: 'process', selectNodeId: 'A', selectNodeType: 33, haveChange() {} });
  agent.setState = update => {
    agent.state = { ...agent.state, ...update };
  };
  agent.state.data = { name: 'A' };
  agent.mounted = true;
  agent.recommendModel();
  agent.recommendModel();
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0], {
    processId: 'process',
    nodeId: 'A',
    flowNodeType: 33,
    name: 'A',
    maxTokens: null,
    switchReplyPrompt: undefined,
    enableImageRecognition: false,
  });
  assert.equal(agent.state.recommendModelLoading, true);
  const previous = agent.props;
  agent.props = { ...previous, selectNodeId: 'B' };
  agent.componentDidUpdate(previous);
  await settle();
  agent.recommendModel();
  assert.equal(first.aborted(), true);
  first.resolve('stale');
  await settle();
  assert.equal(agent.state.data.model, undefined);
  assert.equal(agent.state.recommendModelLoading, true);
  next.resolve('current');
  await settle();
  assert.equal(agent.state.data.model, 'current');
  assert.equal(agent.state.recommendModelLoading, false);
});

test('missing sandbox references provide a production link and keep the production error in production', () => {
  let sandbox = true;
  const { default: Title } = load<{
    default: React.ComponentType<{ data: { appId: string }; invalidText: string; peerPath?: string }>;
  }>('WorkflowSettings/Detail/components/AppSelectTitle/index.tsx', {
    'src/utils/domain/app/sandbox': {
      isSandboxEnvironment: () => sandbox,
      getPeerEnvironmentUrl: (url: string) => `https://production.example/tenant${url}`,
    },
  });
  const props = { data: { appId: 'sheet' }, invalidText: 'missing' };
  const html = renderToStaticMarkup(React.createElement(Title, props));
  assert.match(html, /已删除\/未开启沙盒/);
  assert.match(html, /href="https:\/\/production\.example\/tenant\/worksheet\/sheet"/);
  assert.match(html, /rel="noopener noreferrer"/);
  sandbox = false;
  assert.doesNotMatch(renderToStaticMarkup(React.createElement(Title, props)), /href=/);
});

test('approval print keeps enabled configured templates and reloads on record and template changes', () => {
  assert.equal(getApprovalPrintMode(false, 0), 'hidden');
  assert.equal(getApprovalPrintMode(false, 1), 'template');
  assert.equal(getApprovalPrintMode(false, 2), 'menu');
  assert.equal(getApprovalPrintMode(true, 0), 'system');
  assert.equal(getApprovalPrintMode(true, 1), 'menu');
  const templates = [
    { id: 'custom', name: 'Custom' },
    { id: 'disabled', name: 'Disabled' },
  ];
  assert.deepEqual(
    selectPrintTemplates(templates, [
      { id: 'custom', allowEditAfterPrint: true },
      { id: 'disabled', disabled: true },
      { id: 'unconfigured' },
    ]),
    [{ id: 'custom', name: 'Custom', allowEditAfterPrint: true }],
  );
  assert.notEqual(printRequestKey('sheet', 'a', templates), printRequestKey('sheet', 'b', templates));
  assert.notEqual(printRequestKey('sheet', 'a', templates), printRequestKey('sheet', 'a', templates.slice(1)));
  const header = readSource(basePath, 'components/ExecDialog/Header.tsx');
  assert.match(header, /<PrintList[\s\S]*systemPrintEnabled=\{isOpenPermit/);
});

test('failed Agent history extracts nested messages and preserves successful output', () => {
  const success = { toolCall: { responseData: 'ordinary output' } };
  const failed = { toolCall: { failed: true, responseData: 'provider: {"error":{"message":"Tool unavailable"}}' } };
  const decorated = decorateFailedAgentHistory([success, failed, { failed: true }], 'Run incomplete');
  assert.equal(isAgentLogItemFailed(success), false);
  assert.equal(isAgentLogItemFailed(failed), true);
  assert.strictEqual(decorated[0], success);
  assert.equal(Reflect.get(decorated[1] || {}, 'errorMessage'), 'Tool unavailable');
  assert.equal(Reflect.get(decorated[2] || {}, 'errorMessage'), 'Run incomplete');
  assert.equal(normalizeAgentErrorMessage(' plain error '), 'plain error');
});
