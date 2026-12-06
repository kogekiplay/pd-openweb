const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { spawnSync }: typeof import('node:child_process') = require('node:child_process');
const { readFileSync }: typeof import('node:fs') = require('node:fs');
const { test }: typeof import('node:test') = require('node:test');
const ts: typeof import('typescript') = require('typescript');

const source = readFileSync(`${__dirname}/index.ts`, 'utf8');
const { outputText } = ts.transpileModule(source, {
  fileName: 'index.ts',
  compilerOptions: {
    esModuleInterop: false,
    jsx: ts.JsxEmit.ReactJSX,
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
  },
});

test('a failed search-dialog chunk is reported without an unhandled rejection', () => {
  const child = spawnSync(
    process.execPath,
    [
      '--unhandled-rejections=strict',
      '-e',
      [
        'const assert = require("node:assert/strict");',
        'const exports = {};',
        'const alerts = [];',
        'let unhandled = 0;',
        'process.on("unhandledRejection", () => unhandled++);',
        'const requireDependency = id => {',
        '  if (id === "ming-ui/components/FunctionWrap") return { default: () => assert.fail("mounted missing chunk") };',
        '  assert.equal(id, "./SearchRelateRecords");',
        '  throw new Error("injected search-dialog chunk failure");',
        '};',
        'new Function("exports", "require", "alert", "_l", ' + JSON.stringify(outputText) + ')(',
        '  exports, requireDependency, (...args) => alerts.push(args), text => text,',
        ');',
        'exports.searchRecordInDialog({});',
        'setImmediate(() => console.log(JSON.stringify({ alerts, unhandled })));',
      ].join('\n'),
    ],
    { encoding: 'utf8' },
  );
  assert.ifError(child.error);
  assert.equal(child.status, 0, child.stderr);
  const { alerts, unhandled } = JSON.parse(child.stdout);
  assert.equal(unhandled, 0);
  assert.equal(alerts.length, 1);
  assert.match(alerts[0][0], /加载失败/);
  assert.equal(alerts[0][1], 2);
});
