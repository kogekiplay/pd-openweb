const { Component }: typeof import('react') = require('react');
const jsxRuntime: typeof import('react/jsx-runtime') = require('react/jsx-runtime');
const lodash: typeof import('lodash') = require('lodash');
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { readFileSync }: typeof import('node:fs') = require('node:fs');
const { test }: typeof import('node:test') = require('node:test');
const PropTypes: typeof import('prop-types') = require('prop-types');
const ts: typeof import('typescript') = require('typescript');

const source = readFileSync(`${__dirname}/QuerySheet.tsx`, 'utf8');
const { outputText } = ts.transpileModule(source, {
  fileName: 'QuerySheet.tsx',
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

test('icon and keyboard searches share an ordering guard and cancel queued work on unmount', async t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const requests: { keyWords: string; resolve: (value: unknown) => void }[] = [];
  const { default: QuerySheet } = loadModule(
    {
      react: { Component },
      'react/jsx-runtime': jsxRuntime,
      lodash: { default: lodash },
      'prop-types': { default: PropTypes },
      'ming-ui': {},
      'ming-ui/components/ClickAway': { default: () => null },
      'ming-ui/components/LoadDiv': { default: () => null },
      'src/api/worksheet': {
        default: {
          getWorksheets: ({ keyWords }: { keyWords: string }) =>
            new Promise(resolve => requests.push({ keyWords, resolve })),
        },
      },
      './WorkSheetItem': { default: () => null },
    },
    { _l: (text: string) => text },
  );
  const query = Reflect.construct(QuerySheet, [{}]);
  query.setState = (next: object) => Object.assign(query.state, next);
  const [icon, input] = query.render().props.children[0].props.children;
  input.props.onChange({ target: { value: 'A' } });
  icon.props.onClick();
  input.props.onChange({ target: { value: 'B' } });
  input.props.onKeyUp();
  t.mock.timers.tick(500);
  assert.deepEqual(
    requests.map(request => request.keyWords),
    ['A', 'B'],
  );

  const resultA = [{ name: 'A', worksheets: [] }];
  const resultB = [{ name: 'B', worksheets: [] }];
  requests[1].resolve(resultB);
  await Promise.resolve();
  requests[0].resolve(resultA);
  await Promise.resolve();
  const finalResults = query.state.workSheetList;

  input.props.onChange({ target: { value: 'C' } });
  input.props.onKeyUp();
  query.componentWillUnmount?.();
  t.mock.timers.tick(500);

  assert.deepEqual({ finalResults, requestCount: requests.length }, { finalResults: resultB, requestCount: 2 });

  const inFlight = Reflect.construct(QuerySheet, [{}]);
  inFlight.state.keyWords = 'late response';
  inFlight.setState = t.mock.fn();
  inFlight.getSearchData();
  inFlight.componentWillUnmount();
  inFlight.setState.mock.resetCalls();
  requests[2].resolve(resultA);
  await Promise.resolve();

  assert.equal(inFlight.setState.mock.callCount(), 0);
});
