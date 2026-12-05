const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { ROOT, transformFileSync } = require('../../../../scripts/spec-harness.ts');

interface Deferred<T> {
  promise: Promise<T> & { abort: () => void };
  resolve: (value: T) => void;
  reject: (err: unknown) => void;
  aborted: boolean;
}

function createDeferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (err: unknown) => void;
  const deferred: Deferred<T> = {
    aborted: false,
    resolve: () => {},
    reject: () => {},
    promise: null as unknown as Promise<T> & { abort: () => void },
  };
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  }) as Promise<T> & { abort: () => void };
  promise.abort = () => {
    deferred.aborted = true;
  };
  deferred.promise = promise;
  deferred.resolve = resolve;
  deferred.reject = reject;
  return deferred;
}

function loadProcessMatters(mocks: {
  getTodoList: (params: Record<string, unknown>) => Promise<unknown[]> & { abort: () => void };
  batch2?: (params: Record<string, unknown>) => Promise<unknown>;
}) {
  const prevL = Reflect.get(globalThis, '_l');
  const prevLocalStorage = Reflect.get(globalThis, 'localStorage');
  const prevAlert = Reflect.get(globalThis, 'alert');
  const alerts: Array<[string, number | undefined]> = [];

  Reflect.set(globalThis, '_l', (s: string, ...args: unknown[]) =>
    args.reduce<string>((acc, v, i) => acc.replace(`%${i}`, String(v)), s),
  );
  Reflect.set(globalThis, 'localStorage', {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {},
  });
  Reflect.set(globalThis, 'alert', (msg: string, type?: number) => {
    alerts.push([msg, type]);
  });

  const compiled = transformFileSync(`${ROOT}/src/pages/Mobile/Process/ProcessMatters.tsx`);
  assert.ok(compiled?.code);
  const Leaf = () => null;
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', compiled.code)(mod, mod.exports, (id: string) => {
    if (id === 'react') return require('react');
    if (id === 'lodash') return require('lodash');
    if (id === 'classnames') return require('classnames');
    if (id === 'styled-components') return Object.assign(() => Leaf, { default: () => Leaf });
    if (id === 'antd-mobile') return { ActionSheet: { show: () => ({ close: () => {} }) }, Button: Leaf, Checkbox: Leaf, Popup: Leaf, Tabs: Object.assign(Leaf, { Tab: Leaf }) };
    if (id === 'ming-ui') return { Icon: Leaf, LoadDiv: Leaf, ScrollView: Leaf, Signature: Leaf, VerifyPasswordInput: Leaf };
    if (id === 'src/pages/workflow/api/instanceVersion') {
      return {
        getTodoList: mocks.getTodoList,
        batch2: mocks.batch2 ?? (async () => ({ success: [], fail: [] })),
        getTodoListFilter: async () => [],
      };
    }
    if (id === 'src/pages/workflow/MyProcess/Entry') return { getTodoCount: async () => ({}) };
    if (id === 'src/utils/common') return { getRequest: () => ({}) };
    if (id === './utils') return { formatQueryParam: (v: unknown) => v || {} };
    return Leaf;
  });

  const ProcessMatters = (mod.exports as { default: new (props: unknown) => any }).default;
  const restore = () => {
    if (prevL === undefined) Reflect.deleteProperty(globalThis, '_l');
    else Reflect.set(globalThis, '_l', prevL);
    if (prevLocalStorage === undefined) Reflect.deleteProperty(globalThis, 'localStorage');
    else Reflect.set(globalThis, 'localStorage', prevLocalStorage);
    if (prevAlert === undefined) Reflect.deleteProperty(globalThis, 'alert');
    else Reflect.set(globalThis, 'alert', prevAlert);
  };

  const createInstance = () => {
    const inst = new ProcessMatters({ match: { params: {} } });
    inst.setState = (updater: unknown, cb?: () => void) => {
      const patch = typeof updater === 'function' ? updater(inst.state) : updater;
      inst.state = { ...inst.state, ...patch };
      if (cb) cb();
    };
    return inst;
  };

  return { createInstance, alerts, restore };
}

test('ProcessMatters unlocks loading and exposes retryable loadError on network failure', async () => {
  let attempt = 0;
  const requests: Deferred<unknown[]>[] = [];
  const { createInstance, restore } = loadProcessMatters({
    getTodoList: () => {
      attempt += 1;
      const d = createDeferred<unknown[]>();
      requests.push(d);
      return d.promise;
    },
  });

  try {
    const inst = createInstance();
    inst.getTodoList();
    assert.equal(inst.state.loading, true);
    assert.equal(attempt, 1);

    requests[0].reject(new Error('offline'));
    await new Promise(resolve => setImmediate(resolve));

    assert.equal(inst.state.loading, false, 'loading must reset after network failure');
    assert.equal(inst.state.loadError, true, 'loadError must be set after network failure');
    assert.deepEqual(inst.state.list, []);

    inst.handleRetryLoad();
    assert.equal(attempt, 2);
    assert.equal(inst.state.loading, true);
    requests[1].resolve([{ workId: 'w1', id: 'i1' }]);
    await new Promise(resolve => setImmediate(resolve));

    assert.equal(inst.state.loading, false);
    assert.equal(inst.state.loadError, false);
    assert.equal(inst.state.list.length, 1);
    assert.equal(inst.state.list[0].workId, 'w1');
  } finally {
    restore();
  }
});

test('ProcessMatters discards stale tab responses when switching tabs quickly', async () => {
  const requests: Deferred<unknown[]>[] = [];
  const { createInstance, restore } = loadProcessMatters({
    getTodoList: () => {
      const d = createDeferred<unknown[]>();
      requests.push(d);
      return d.promise;
    },
  });

  try {
    const inst = createInstance();
    inst.getTodoList();
    assert.equal(requests.length, 1);

    inst.handleChangeTopTab({ id: 'waitingWrite', name: '待填写', param: { type: 3 } });
    assert.equal(requests[0].aborted, true, 'previous in-flight request should be aborted');
    assert.equal(requests.length, 2);

    // Newer tab resolves first
    requests[1].resolve([{ workId: 'write-1' }]);
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(inst.state.list, [{ workId: 'write-1' }]);

    // Stale tab resolves late — must be ignored
    requests[0].resolve([{ workId: 'stale-approve-1' }]);
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(inst.state.list, [{ workId: 'write-1' }]);
  } finally {
    restore();
  }
});

test('ProcessMatters resets batchLoadingType when batch approval request fails', async () => {
  const batchReq = createDeferred<unknown>();
  const { createInstance, alerts, restore } = loadProcessMatters({
    getTodoList: () => createDeferred<unknown[]>().promise,
    batch2: () => batchReq.promise,
  });

  try {
    const inst = createInstance();
    inst.state.approveCards = [{ id: 'i1', workId: 'w1', flowNode: { btnMap: { '4': '同意' } } }];
    inst.handleBatchApprove(null, 4);
    assert.equal(inst.state.batchLoadingType, 4);

    batchReq.reject(new Error('timeout'));
    await new Promise(resolve => setImmediate(resolve));

    assert.equal(inst.state.batchLoadingType, '', 'batchLoadingType must reset on failure');
    assert.equal(alerts.length, 1);
    assert.equal(alerts[0][1], 2);
  } finally {
    restore();
  }
});
