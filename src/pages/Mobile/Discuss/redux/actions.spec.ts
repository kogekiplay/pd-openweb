const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { transformFileSync }: import('../../../../../scripts/spec-harness.ts').SpecHarness = require('../../../../../scripts/spec-harness.ts');
const code = transformFileSync(`${__dirname}/actions.ts`)?.code;
assert.ok(code);

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

type Action = { type: string; data: string[] };
function setup() {
  const requests: ReturnType<typeof deferred<{ code: number; data?: string[] }>>[] = [];
  const alerts: string[] = [];
  const dispatched: Action[] = [];
  const target = { exports: {} };
  new Function('module', 'exports', 'require', '_l', 'alert', code!)(target, target.exports, (request: string) => {
    if (request !== 'src/api/discussion') return {};
    return { getDiscussions() {
      const request = deferred<{ code: number; data?: string[] }>();
      requests.push(request);
      return request.promise;
    } };
  }, (text: string) => text, (text: string) => alerts.push(text));
  type Dispatch = (action: Action) => void;
  type Query = { worksheetId: string; rowId: string; pageIndex: number };
  const actions = target.exports as {
    getSheetDiscussion: (query: Query, callback: (more: boolean, ok: boolean) => void) => (dispatch: Dispatch) => Promise<void>;
    emptySheetDiscussion: () => (dispatch: Dispatch) => void;
  };
  const dispatch = (action: Action) => { dispatched.push(action); };
  const events: [boolean, boolean][] = [];
  const get = (rowId: string, pageIndex = 1) => actions.getSheetDiscussion({ worksheetId: 'sheet', rowId, pageIndex },
    (more, ok) => events.push([more, ok]),
  )(dispatch);
  return { actions, dispatch, requests, alerts, dispatched, events, get };
}

test('applies only the active record and ignores older pagination after a refresh or unmount', async () => {
  const s = setup();
  const a = s.get('A');
  const b = s.get('B');
  s.requests[1]!.resolve({ code: 1, data: ['B'] });
  s.requests[0]!.resolve({ code: 1, data: ['A'] });
  await Promise.all([a, b]);
  assert.deepEqual(s.dispatched.map(a => a.data), [['B']]);
  assert.deepEqual(s.events, [[false, true]]);

  const page2 = s.get('B', 2);
  const refresh = s.get('B');
  s.requests[3]!.resolve({ code: 1, data: ['fresh B'] });
  s.requests[2]!.resolve({ code: 1, data: ['stale page 2'] });
  await Promise.all([page2, refresh]);
  const pending = s.get('B');
  s.actions.emptySheetDiscussion()(s.dispatch);
  s.requests[4]!.resolve({ code: 7 });
  await pending;
  assert.deepEqual(s.dispatched.map(a => a.data), [['B'], ['fresh B'], []]);
  assert.deepEqual(s.events, [[false, true], [false, true]]);
  assert.deepEqual(s.alerts, []);
});

test('all current failures settle once without dispatching results', async () => {
  const s = setup();
  for (const [index, code] of [2, 7, 9, 1, undefined].entries()) {
    const request = s.get('B');
    if (code === undefined) s.requests[index]!.reject(new Error('offline'));
    else s.requests[index]!.resolve({ code });
    await request;
  }
  assert.deepEqual(s.events, Array.from({ length: 5 }, () => [false, false]));
  assert.deepEqual(s.dispatched, []);
  assert.equal(s.alerts[1], '无权限查看讨论');
});
