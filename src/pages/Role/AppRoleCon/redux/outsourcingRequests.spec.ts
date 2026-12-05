import type { UnknownAction } from 'redux';
import type { ThunkAction, ThunkMiddleware } from 'redux-thunk';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { applyMiddleware, createStore }: typeof import('redux') = require('redux');
const { thunk }: typeof import('redux-thunk') = require('redux-thunk');
const {
  deferred,
  transformFileSync,
}: import('../../../../../scripts/spec-harness').SpecHarness = require('../../../../../scripts/spec-harness.ts');

async function main() {
  const code = transformFileSync(path.join(__dirname, 'actions.ts'))?.code;
  assert.ok(code);
  type Reply = { members: string[] };
  type PendingRequest = ReturnType<typeof deferred<Reply>> & { args: object; aborts: number };
  type State = {
    appRole: { appRolePagingModel: { pageIndex: number; pageSize: number } };
    loading: boolean;
    data: Reply | null;
  };
  const requests: PendingRequest[] = [];
  function request(args: object) {
    const pending = deferred<Reply>();
    const item = { ...pending, args, aborts: 0 };
    const promise = Object.assign(pending.promise, {
      abort: () => {
        item.aborts += 1;
      },
    });
    requests.push(item);
    return promise;
  }
  const moduleLike = { exports: {} };
  new Function('module', 'exports', 'require', code)(moduleLike, moduleLike.exports, (name: string) => {
    if (name === 'src/api/appManagement.js') return { getOutsourcingMembers: request };
    if (name === '../UserCon/config') return {};
    return require(name);
  });
  const { getOutList } = moduleLike.exports as {
    getOutList: (
      props: { appId: string },
      isOut: boolean,
    ) => ThunkAction<Promise<void>, State, undefined, UnknownAction>;
  };
  const initial: State = {
    appRole: { appRolePagingModel: { pageIndex: 2, pageSize: 50 } },
    loading: false,
    data: null,
  };
  const makeStore = () =>
    createStore(
      (state = initial, action: UnknownAction): State => {
        switch (action.type) {
          case 'UPDATE_ROLE_LOADING':
            return { ...state, loading: Boolean(action['data']) };
          case 'UPDATE_OUTSOURCING':
            return { ...state, data: action['data'] as Reply };
          default:
            return state;
        }
      },
      applyMiddleware(thunk as ThunkMiddleware<State>),
    );
  const a = makeStore();
  const b = makeStore();
  const aLoad = a.dispatch(getOutList({ appId: 'app-a' }, true));
  const bLoad = b.dispatch(getOutList({ appId: 'app-b' }, true));
  const [aRequest, bRequest] = requests;
  assert.ok(aRequest && bRequest);
  assert.deepEqual(aRequest.args, { appId: 'app-a', pageIndex: 2, pageSize: 50 });
  assert.equal(aRequest.aborts, 0);
  assert.equal(a.getState().loading, true);
  assert.equal(b.getState().loading, true);
  bRequest.resolve({ members: ['b'] });
  await bLoad;
  assert.equal(b.getState().loading, false);
  assert.equal(a.getState().loading, true);
  aRequest.resolve({ members: ['a'] });
  await aLoad;
  assert.deepEqual(a.getState().data, { members: ['a'] });
  assert.deepEqual(b.getState().data, { members: ['b'] });
  assert.equal(a.getState().loading, false);

  const stale = a.dispatch(getOutList({ appId: 'old-app' }, true));
  const current = a.dispatch(getOutList({ appId: 'new-app' }, true));
  const [, , staleRequest, currentRequest] = requests;
  assert.ok(staleRequest && currentRequest);
  assert.equal(staleRequest.aborts, 1);
  staleRequest.resolve({ members: ['old'] });
  await stale;
  assert.equal(a.getState().loading, true);
  assert.deepEqual(a.getState().data, { members: ['a'] });
  currentRequest.reject(new Error('offline'));
  await current;
  assert.equal(a.getState().loading, false);
  assert.deepEqual(a.getState().data, { members: ['a'] });
  console.log('Outsourcing requests stay isolated across Redux stores and discard superseded responses');
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
