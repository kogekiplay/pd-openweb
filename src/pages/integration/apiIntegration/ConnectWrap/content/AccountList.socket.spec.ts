const jsxRuntime: typeof import('react/jsx-runtime') = require('react/jsx-runtime');
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { EventEmitter }: typeof import('node:events') = require('node:events');
const { readFileSync }: typeof import('node:fs') = require('node:fs');
const { test }: typeof import('node:test') = require('node:test');
const ts: typeof import('typescript') = require('typescript');

const source = readFileSync(`${__dirname}/AccountList.tsx`, 'utf8');
const { outputText } = ts.transpileModule(source, {
  fileName: 'AccountList.tsx',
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

test('unmount removes only the listener registered by that account list', () => {
  const originalSocket = new EventEmitter();
  const replacementSocket = new EventEmitter();
  const im = { socket: originalSocket };
  const effects: (() => (() => void) | undefined)[] = [];
  const requests: string[] = [];
  const styledTag = () => () => null;
  const { default: AccountList } = loadModule(
    {
      react: { useEffect: (effect: () => undefined) => effects.push(effect) },
      'react/jsx-runtime': jsxRuntime,
      'react-use': { useSetState: (state: unknown) => [state, () => {}] },
      '@rc-component/trigger': {},
      lodash: {},
      moment: {},
      'styled-components': { default: { div: styledTag } },
      'ming-ui': { LoadDiv: () => null },
      'src/pages/workflow/api/oauth2': {
        default: {
          getAllTokenList: ({ id }: { id: string }) => {
            requests.push(id);
            return Promise.resolve([]);
          },
        },
      },
      'src/pages/AppHomepage/AppCenter/components/SearchInput': {},
      'src/pages/integration/components/ChangeName': {},
      '../../style': {},
      './TokenLog/index': {},
    },
    { window: { IM: im }, IM: im },
  );
  const mount = (connectId: string) => {
    AccountList({ connectId });
    const cleanups = effects.splice(0).map(effect => effect());
    return () => cleanups.forEach(cleanup => cleanup?.());
  };
  const event = 'channel workflow_integration';
  const unmountA = mount('A');
  const unmountB = mount('B');
  assert.deepEqual(requests.splice(0), ['A', 'B']);
  assert.equal(originalSocket.listenerCount(event), 2);

  im.socket = replacementSocket;
  unmountA();
  originalSocket.emit(event, {});
  unmountB();

  assert.deepEqual({ requests, listeners: originalSocket.listenerCount(event) }, { requests: ['B'], listeners: 0 });
});
