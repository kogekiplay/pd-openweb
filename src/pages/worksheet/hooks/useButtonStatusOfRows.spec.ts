const lodash: typeof import('lodash') = require('lodash');
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { readFileSync }: typeof import('node:fs') = require('node:fs');
const { test }: typeof import('node:test') = require('node:test');
const ts: typeof import('typescript') = require('typescript');

const source = readFileSync(`${__dirname}/useButtonStatusOfRows.ts`, 'utf8');
const { outputText } = ts.transpileModule(source, {
  fileName: 'useButtonStatusOfRows.ts',
  compilerOptions: {
    esModuleInterop: false,
    jsx: ts.JsxEmit.ReactJSX,
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
  },
});

function loadModule(dependencies: Record<string, unknown>, globals: Record<string, unknown> = {}) {
  const exports = {};
  const requireDependency = (id: string) => {
    assert.ok(Object.hasOwn(dependencies, id), `Unexpected dependency: ${id}`);
    return dependencies[id];
  };
  new Function('exports', 'require', ...Object.keys(globals), outputText)(
    exports,
    requireDependency,
    ...Object.values(globals),
  );
  return exports as Record<string, Function>;
}

function mountHook() {
  type Response = { btnId: string; rowIds: string[] }[];
  const requests = new Map<string, { resolve: (value: Response) => void; reject: (error: Error) => void }>();
  const state: { buttonsCheckStatus?: object; loading?: boolean } = {};
  const writes: unknown[] = [];
  let stateIndex = 0;
  let cleanup: (() => void) | undefined;
  const { default: useButtonStatusOfRows } = loadModule(
    {
      react: {
        useState(initial: object | boolean) {
          const key = (['buttonsCheckStatus', 'loading'] as const)[stateIndex++];
          if (!(key in state)) Object.assign(state, { [key]: initial });
          return [
            state[key],
            (value: object | boolean) => {
              writes.push({ [key]: value });
              Object.assign(state, { [key]: value });
            },
          ];
        },
        useEffect(effect: () => (() => void) | undefined) {
          cleanup = effect();
        },
      },
      lodash: { default: lodash },
      'src/api/worksheet': {
        default: {
          checkWorksheetRowsBtn: ({ worksheetId }: { worksheetId: string }) =>
            new Promise<Response>((resolve, reject) => requests.set(worksheetId, { resolve, reject })),
        },
      },
    },
    { window: {} },
  );
  return {
    requests,
    state,
    writes,
    select(worksheetId: string) {
      cleanup?.();
      stateIndex = 0;
      useButtonStatusOfRows(worksheetId, ['r' + worksheetId], ['act']);
    },
    unmount: () => cleanup?.(),
  };
}

const drainRequests = () => new Promise<void>(resolve => setImmediate(resolve));

test('a slower response from the previous worksheet cannot overwrite the current button status', async () => {
  const { select, requests, state } = mountHook();
  select('A');
  select('B');
  requests.get('B')!.resolve([{ btnId: 'act', rowIds: ['rB'] }]);
  await drainRequests();
  requests.get('A')!.resolve([{ btnId: 'act', rowIds: ['rA'] }]);
  await drainRequests();
  assert.deepEqual(state, { buttonsCheckStatus: { 'rB-act': true }, loading: false });
});

test('only the active request handles a failure and clears loading', async () => {
  const { select, requests, state, writes, unmount } = mountHook();
  select('A');
  select('B');
  const beforeOldFailure = writes.length;
  requests.get('A')!.reject(new Error('stale request failed'));
  await drainRequests();
  assert.equal(writes.length, beforeOldFailure);
  assert.equal(state.loading, true);
  requests.get('B')!.reject(new Error('active request failed'));
  await drainRequests();
  assert.deepEqual(state, { buttonsCheckStatus: {}, loading: false });

  select('C');
  unmount();
  const beforeUnmountedResult = writes.length;
  requests.get('C')!.resolve([{ btnId: 'act', rowIds: ['rC'] }]);
  await drainRequests();
  assert.equal(writes.length, beforeUnmountedResult);
});
