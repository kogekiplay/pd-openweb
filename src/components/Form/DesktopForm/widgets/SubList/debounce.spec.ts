const React: typeof import('react') = require('react');
const lodash: typeof import('lodash') = require('lodash');
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { readFileSync }: typeof import('node:fs') = require('node:fs');
const { test }: typeof import('node:test') = require('node:test');
const PropTypes: typeof import('prop-types') = require('prop-types');
const ts: typeof import('typescript') = require('typescript');

const source = readFileSync(`${__dirname}/index.tsx`, 'utf8');
const { outputText } = ts.transpileModule(source, {
  fileName: 'index.tsx',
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

test('unmount cancels an async child-row write queued for the parent form', t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const { default: SubList } = loadModule({
    react: { default: React },
    'react/jsx-runtime': {},
    lodash: { ...lodash, default: lodash },
    'prop-types': { default: PropTypes },
    'worksheet/common/recordInfo/RecordInfoContext': {},
    'worksheet/components/ChildTable': {},
    'src/utils/fieldStoreBoundary': {},
    '../../../core/useFormEventManager': {
      WidgetEventHelper: class {
        destroy() {}
      },
    },
  });
  const writeParent = t.mock.fn();
  const widget = Reflect.construct(SubList, [{ formItemId: 'sublist', onChange: writeParent }]);
  const change = {
    rows: [{ rowid: 'child' }],
    lastAction: { type: 'UPDATE_ROW', asyncUpdate: true },
  };
  widget.handleChange(change);
  assert.equal(writeParent.mock.callCount(), 0);
  t.mock.timers.tick(300);
  assert.equal(writeParent.mock.callCount(), 1);
  writeParent.mock.resetCalls();

  widget.handleChange(change);
  widget.componentWillUnmount?.();
  t.mock.timers.tick(300);

  assert.equal(writeParent.mock.callCount(), 0);
});
