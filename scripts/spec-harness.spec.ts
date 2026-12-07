import type { SpecHarness } from './spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const os: typeof import('node:os') = require('node:os');
const path: typeof import('node:path') = require('node:path');
const NodeModule: typeof import('node:module') = require('node:module');
const { execFileSync }: typeof import('node:child_process') = require('node:child_process');
const harness: SpecHarness = require('./spec-harness.ts');
const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'hap-harness-spec-'));

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object';
}

function verifyDiskCache(): void {
  const fixture = path.join(directory, 'disk-cache');
  const harnessFile = path.join(fixture, 'scripts/spec-harness.ts');
  const modules = path.join(fixture, 'node_modules');
  fs.mkdirSync(path.dirname(harnessFile), { recursive: true });
  fs.mkdirSync(modules, { recursive: true });
  fs.copyFileSync(path.join(__dirname, 'spec-harness.ts'), harnessFile);
  fs.symlinkSync(path.dirname(path.dirname(require.resolve('@babel/core/package.json'))), path.join(modules, '@babel'), 'dir');
  fs.writeFileSync(path.join(fixture, 'package.json'), '{}');
  fs.writeFileSync(path.join(fixture, 'bun.lock'), 'test lock');
  const target = path.join(fixture, 'source.ts');
  fs.writeFileSync(target, 'export const answer: number = 42;');

  const child = `
    const Module = require('node:module');
    const load = Module._load;
    let babelLoads = 0;
    Module._load = function (id, ...args) {
      if (id === '@babel/core') babelLoads++;
      return load.call(this, id, ...args);
    };
    const harness = require(process.argv[1]);
    const result = harness.transformFileSync(process.argv[2], {
      presets: [['@babel/preset-react', { runtime: 'automatic' }]],
      plugins: ['@babel/plugin-transform-modules-commonjs'],
    });
    process.stdout.write(JSON.stringify({ babelLoads, code: result.code }));
  `;
  const run = (enabled: boolean): { babelLoads: number; code: string } => JSON.parse(execFileSync(
    process.execPath, ['-e', child, harnessFile, target],
    { cwd: fixture, encoding: 'utf8', env: { ...process.env, SPEC_BABEL_CACHE: enabled ? '1' : '0' } },
  ));
  const cold = run(true);
  assert.equal(cold.babelLoads, 1);
  assert.match(cold.code, /42/);
  assert.deepEqual(run(true), { babelLoads: 0, code: cold.code }, 'Warm subprocess never loads Babel core');
  assert.deepEqual(run(false), cold, 'A disabled cache recompiles even when the entry exists');

  fs.writeFileSync(target, 'export const answer: number = 43;');
  const changed = run(false);
  assert.match(changed.code, /43/);
  assert.equal(changed.babelLoads, 1);
  assert.deepEqual(run(true), changed, 'Source edits invalidate the entry and disabled runs cannot fill it');
  assert.deepEqual(run(true), { babelLoads: 0, code: changed.code });
}

try {
  const target = path.join(directory, 'entry.ts');
  fs.writeFileSync(target, 'export const answer: number = 42;');
  assert.equal(harness.resolveSpecTarget(path.join(directory, 'entry.js')), target);
  assert.equal(harness.stripStale(path.join(directory, 'entry.jsx')), path.join(directory, 'entry'));
  assert.equal(harness.readSource(directory, 'entry.js'), 'export const answer: number = 42;');
  assert.equal(harness.resolveFile(path.join(directory, 'missing')), null);
  assert.throws(() => harness.resolveSpecTarget(path.join(directory, 'missing.js')), /cannot resolve/);
  fs.mkdirSync(path.join(directory, 'nested'));
  fs.writeFileSync(path.join(directory, 'nested/index.ts'), 'export default 3;');
  assert.equal(harness.resolveFile(path.join(directory, 'nested')), path.join(directory, 'nested/index.ts'));
  fs.writeFileSync(path.join(directory, 'entry.js'), 'module.exports = 9;');
  assert.equal(harness.resolveSpecTarget(path.join(directory, 'entry.js')), path.join(directory, 'entry.js'));
  fs.unlinkSync(path.join(directory, 'entry.js'));

  const transformed = harness.transformSync('export const view = <div>{42}</div>;', { filename: 'fixture.tsx' });
  assert.ok(transformed && typeof transformed.code === 'string');
  assert.match(transformed.code, /react\/jsx-runtime/);
  assert.doesNotMatch(transformed.code, /jsxDEV|React\.createElement/);
  const withPreset = harness.transformSync('const view: number = 2;', {
    filename: 'fixture.ts',
    presets: [['@babel/preset-typescript', { allExtensions: true }]],
  });
  assert.ok(withPreset && typeof withPreset.code === 'string');
  assert.doesNotMatch(withPreset.code, /: number/);
  const classic = harness.transformSync('export const view = <div />;', {
    filename: 'fixture.tsx',
    presets: [['@babel/preset-react', { runtime: 'classic' }]],
  });
  assert.ok(classic && typeof classic.code === 'string');
  assert.match(classic.code, /React\.createElement/);
  assert.equal(harness.transformFileSync(target, { ignore: [target] }), null, 'Babel ignored-file output stays null');
  const astOnly = harness.transformFileSync(target, { code: false, ast: true });
  assert.ok(astOnly?.ast);
  assert.equal(astOnly.code, null, 'AST-only output is not falsely declared compiled code');
  const ast = harness.parser.parse('@dec class Fixture { value: number = 2; }', { sourceType: 'module' });
  assert.equal(ast.program.body[0]?.type, 'ClassDeclaration');

  const plugin = path.join(directory, 'count-transforms.cjs');
  const countKey = '__specHarnessTransforms';
  fs.writeFileSync(
    plugin,
    `module.exports = () => ({pre() { globalThis.${countKey}++ }})`,
  );
  Reflect.set(globalThis, countKey, 0);
  try {
    const options = { plugins: [plugin, '@babel/plugin-transform-modules-commonjs'] };
    const first = harness.transformFileSync(target, options);
    const second = harness.transformFileSync(target, { plugins: [...options.plugins] });
    assert.equal(first?.code, second?.code);
    assert.equal(Reflect.get(globalThis, countKey), 1);
    harness.transformFileSync(target, { ...options, compact: true });
    assert.equal(Reflect.get(globalThis, countKey), 2);
    const another = path.join(directory, 'another.ts');
    fs.copyFileSync(target, another);
    harness.transformFileSync(another, options);
    assert.equal(Reflect.get(globalThis, countKey), 3);
    fs.writeFileSync(target, 'export const answer: number = 43;');
    assert.match(harness.transformFileSync(target, options)?.code || '', /43/);
    assert.equal(Reflect.get(globalThis, countKey), 4);

    for (const extra of [{ ast: true }, { sourceMaps: true }, { ignore: [/unrelated/] }]) {
      const before = Reflect.get(globalThis, countKey);
      harness.transformFileSync(target, { ...options, ...extra });
      harness.transformFileSync(target, { ...options, ...extra });
      assert.equal(Reflect.get(globalThis, countKey), before + 2);
    }
    let inlineTransforms = 0;
    const inlineOptions = { plugins: [() => ({ pre: () => { inlineTransforms++; } })] };
    harness.transformFileSync(target, inlineOptions);
    harness.transformFileSync(target, inlineOptions);
    assert.equal(inlineTransforms, 2);
  } finally {
    Reflect.deleteProperty(globalThis, countKey);
  }

  verifyDiskCache();

  const events: Array<{ type: unknown; props: Record<string, unknown>; children: unknown[] }> = [];
  const jsx = harness.jsxRuntimeFrom((type, props, ...children) => {
    const element = { type, props, children };
    events.push(element);
    return element;
  }, 'fragment');
  const opaque = { kept: true };
  const single = jsx.jsx('div', { children: ['a', 'b'], opaque }, 'key');
  assert.equal(single.props['opaque'], opaque);
  assert.deepEqual(single.children, [['a', 'b']]);
  assert.equal(single.props['key'], 'key');
  assert.deepEqual(jsx.jsxs('div', { children: ['a', 'b'] }).children, ['a', 'b']);
  assert.deepEqual(jsx.jsxs('div', { children: new Set(['a', 'b']) }).children, ['a', 'b']);
  assert.deepEqual(jsx.jsxs('div', { children: 'ab' }).children, ['a', 'b']);
  assert.deepEqual(jsx.jsx('div', null).children, []);
  assert.equal(jsx.Fragment, 'fragment');
  assert.throws(() => jsx.jsxs('div', { children: {} }), TypeError);
  assert.throws(() => jsx.jsxs('div', { children: { [Symbol.iterator]: () => 3 } }), TypeError);
  assert.throws(() => jsx.jsxs('div', { children: { [Symbol.iterator]: () => ({ next: () => 3 }) } }), TypeError);
  assert.equal(events.length, 5);

  const originalResolve: unknown = Reflect.get(NodeModule, '_resolveFilename');
  harness.installRequireHook();
  assert.equal(Reflect.get(NodeModule, '_resolveFilename'), originalResolve, 'Installation remains idempotent');
  fs.writeFileSync(path.join(directory, 'dependency.ts'), 'export const value: number = 7;');
  fs.writeFileSync(path.join(directory, 'parent.ts'), "export { value } from './dependency.js';");
  const loaded: unknown = require(path.join(directory, 'parent.ts'));
  assert.ok(object(loaded));
  assert.equal(loaded['value'], 7, 'Actual CommonJS hook resolves a transitive stale extension');
  assert.throws(() => require(path.join(directory, 'nonexistent.ts')), /Cannot find module/);

  const warnings: unknown[][] = [];
  const warn = console.warn;
  console.warn = (...args: unknown[]) => {
    warnings.push(args);
  };
  try {
    harness.expectedFailure('known assertion', () => assert.equal(1, 2));
    assert.equal(warnings.length, 1);
    assert.match(String(warnings[0]?.[0]), /known-failure.*known assertion/);
    assert.throws(() => harness.expectedFailure('already fixed', () => {}), /PASSED/);
    const failure = new TypeError('runtime failure');
    assert.throws(
      () =>
        harness.expectedFailure('not an assertion', () => {
          throw failure;
        }),
      error => error === failure,
    );
    for (const value of [null, undefined, 'bad', 3, { code: 'ERR_ASSERTION', message: 3 }]) {
      let caught: unknown = Symbol('uncaught');
      try {
        harness.expectedFailure('malformed exception', () => {
          throw value;
        });
      } catch (error) {
        caught = error;
      }
      assert.equal(caught, value);
    }
    assert.equal(warnings.length, 1, 'Unknown exceptions cannot become independent known-failure warnings');
  } finally {
    console.warn = warn;
  }
} finally {
  fs.rmSync(directory, { recursive: true, force: true });
}
console.log('Actual spec harness resolution/Babel/AST/JSX/CJS hooks/known-failure boundaries passed');
