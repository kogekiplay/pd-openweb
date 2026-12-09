const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { transformFileSync }: import('../../../../scripts/spec-harness.ts').SpecHarness = require('../../../../scripts/spec-harness.ts');
const code = transformFileSync(`${__dirname}/actions.ts`)?.code;
assert.ok(code);

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

const flush = () => new Promise<void>(resolve => setImmediate(resolve));
const loadCanvas = (id: string) => ({ id, flowNodeMap: { a: { gatewayType: 0, flowIds: ['a'] } } });
type Canvas = ReturnType<typeof loadCanvas>;
type Payload = { processId: string; nodeId: string; gatewayType?: number; flowIds?: string[] };

function setup() {
  const writes: Payload[] = [];
  const replies: ReturnType<typeof deferred<boolean>>[] = [];
  const loads = new Map<string, ReturnType<typeof deferred<Canvas>>>();
  const server = new Map<string, Payload>();
  const flowNode = {
    saveNode(payload: Payload) {
      writes.push(payload);
      const reply = deferred<boolean>();
      replies.push(reply);
      return reply.promise.then(ok => {
        if (ok) server.set(payload.processId, { ...server.get(payload.processId), ...payload });
        return ok;
      });
    },
    get({ processId }: { processId: string }) {
      const load = deferred<Canvas>();
      loads.set(processId, load);
      return load.promise;
    },
  };
  let canvas: Canvas | undefined = loadCanvas('parent');
  const dispatch = (action: { type: string; data?: Canvas }) => {
    if (action.type === 'CLEAR_SOURCE') canvas = { id: '', flowNodeMap: { a: { gatewayType: 0, flowIds: [] } } };
    else if (action.data) canvas = action.data;
  };
  const getState = () => ({ workflow: { workflowDetail: canvas } });
  const target = { exports: {} };
  new Function('module', 'exports', 'require', 'location', code!)(target, target.exports, (request: string) => {
    if (request === 'lodash') return require('lodash');
    if (request === '../api/flowNode') return flowNode;
    return {};
  }, { href: '/workflow', pathname: '/workflow' });
  const actions = target.exports as Record<string, (...args: any[]) => (dispatch: any, getState?: any) => Promise<void>>;
  return { actions, dispatch, getState, writes, replies, loads, server, canvas: () => canvas! };
}

test('serializes the same node for server persistence and keeps branch sort after a failed save', async () => {
  const s = setup();
  const setGateway = s.actions['updateBranchGatewayType']!;
  const setSort = s.actions['updateBranchSort']!;
  const first = setGateway('parent', 'a', 1)(s.dispatch, s.getState);
  const second = setGateway('parent', 'a', 2)(s.dispatch, s.getState);
  const third = setSort('parent', 'a', ['c', 'b'])(s.dispatch, s.getState);
  await flush();
  assert.deepEqual(s.writes.map(w => w.gatewayType), [1]);
  s.replies[0]!.resolve(true);
  await first;
  assert.deepEqual(s.writes.map(w => w.gatewayType), [1, 2]);
  s.replies[1]!.resolve(true);
  await second;
  assert.equal(s.canvas().flowNodeMap.a.gatewayType, 2);
  assert.equal(s.server.get('parent')?.gatewayType, 2);
  s.replies[2]!.reject(new Error('offline'));
  await third;
  const sort = setSort('parent', 'a', ['b', 'c'])(s.dispatch, s.getState);
  await flush();
  s.replies[3]!.resolve(true);
  await sort;
  assert.deepEqual(s.canvas().flowNodeMap.a.flowIds, ['b', 'c']);
  assert.deepEqual(s.server.get('parent')?.flowIds, ['b', 'c']);
});

test('ignores save and canvas fetch responses after switching flow, including revisiting the original flow', async () => {
  const s = setup();
  const load = (id: string) => s.actions['getProcessById']!(id)(s.dispatch);
  const save = s.actions['updateBranchGatewayType']!('parent', 'a', 1)(s.dispatch, s.getState);
  await flush();
  load('parent');
  const stale = s.loads.get('parent')!;
  load('other');
  s.loads.get('other')!.resolve(loadCanvas('other'));
  await flush();
  stale.resolve(loadCanvas('parent'));
  await flush();
  assert.equal(s.canvas().id, 'other');
  load('parent');
  s.loads.get('parent')!.resolve(loadCanvas('parent'));
  await flush();
  s.replies[0]!.resolve(true);
  await save;
  assert.equal(s.canvas().flowNodeMap.a.gatewayType, 0);
  assert.equal(s.server.get('parent')?.gatewayType, 1);
});
