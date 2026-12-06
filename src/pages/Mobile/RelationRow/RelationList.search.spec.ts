const { Component }: typeof import('react') = require('react');
const lodash: typeof import('lodash') = require('lodash');
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { readFileSync }: typeof import('node:fs') = require('node:fs');
const { test }: typeof import('node:test') = require('node:test');
const ts: typeof import('typescript') = require('typescript');

const source = readFileSync(`${__dirname}/RelationList.tsx`, 'utf8');
const { outputText } = ts.transpileModule(source, {
  fileName: 'RelationList.tsx',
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

test('control changes and unmount cancel searches queued by the relation list', t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const { default: RelationList } = loadModule({
    react: { Component },
    'react/jsx-runtime': {},
    'react-redux': { connect: () => (component: unknown) => component, shallowEqual: Object.is },
    redux: {},
    'antd-mobile': {},
    classnames: {},
    lodash: { default: lodash },
    'ming-ui': { Icon: () => null },
    'mobile/Record': {},
    'mobile/RecordList/SheetRows': {},
    'src/components/Form/MobileForm/components/RelateRecordCards/RecordCoverCard': {},
    'src/components/Form/MobileForm/tools/utils': {},
    'src/utils/project': {},
    './redux/actions': {},
    './index.less': {},
  });
  const updatePageIndex = t.mock.fn();
  const propsA = { controlId: 'A', updatePageIndex, loadRow: () => {}, updateBase: () => {} };
  const list = Reflect.construct(RelationList, [propsA]);
  list.setState = (next: object) => Object.assign(list.state, next);

  list.state.keywords = 'live search';
  list.onSearch();
  t.mock.timers.tick(500);
  assert.deepEqual(
    updatePageIndex.mock.calls.map(call => call.arguments),
    [[1, { keywords: 'live search' }]],
  );
  updatePageIndex.mock.resetCalls();

  list.state.keywords = 'old control search';
  list.onSearch();
  list.props = { ...propsA, controlId: 'B' };
  list.componentDidUpdate(propsA);
  t.mock.timers.tick(500);

  list.state.keywords = 'unmounted search';
  list.onSearch();
  list.componentWillUnmount();
  t.mock.timers.tick(500);

  assert.equal(updatePageIndex.mock.callCount(), 0);
});
