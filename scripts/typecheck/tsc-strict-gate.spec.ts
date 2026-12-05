import type { SpecHarness } from '../spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const harness: SpecHarness = require('../spec-harness.ts');
const code = harness.transformFileSync(path.join(__dirname, 'tsc-strict-gate.ts'))?.code;
assert.ok(code);

const file = 'src/hasDebt.ts';
const other = 'src/alsoHasDebt.ts';
const diagnostic = (file: string, code = 'TS7006', line = 2) => `${file}(${line},1): error ${code}: Message.\n`;
const floor = diagnostic('node_modules/unmanaged/index.ts').repeat(1000);
const diagnostics = floor + diagnostic(file);
const legacy: { files: string[]; counts?: Record<string, Record<string, number>> } = { files: [file] };
const locked = { files: [file, other], counts: { [file]: { TS7006: 1 }, [other]: { TS7006: 1 } } };
const exit = Symbol('exit');

function run(
  compiler: { status: number | null; stdout?: string; stderr?: string; signal?: string; error?: Error },
  { flags = [] as string[], debt = legacy, base = undefined as object | undefined, bootstrap = '', failRename = false } = {},
) {
  const initial = `${JSON.stringify(debt)}\n`;
  let contents = initial;
  let tempContents: string | undefined;
  let writes = 0;
  let renames = 0;
  const lines: string[] = [];
  let status: number | undefined;
  const renameError = new Error('rename failed');
  try {
    const stub = (name: string) => {
      if (name === 'child_process') return {
        spawnSync: (command: string, args: string[]) => {
          if (command === 'node') return compiler;
          if (args[0] === 'show') return { status: 0, stdout: JSON.stringify(base) };
          return { status: 0, stdout: `${file}\n${other}` };
        },
      };
      if (name === 'fs') return {
        existsSync: () => true,
        readFileSync: (file: string) => file === 'bootstrap.txt' ? bootstrap : contents,
        mkdtempSync: (prefix: string) => `${prefix}abc`,
        writeFileSync: (filename: string, data: string) => {
          assert.match(filename, /\.strict-debt-abc[/\\]strict-debt\.json$/);
          writes++;
          tempContents = data;
        },
        renameSync: (_source: string, target: string) => {
          assert.equal(target, path.join(__dirname, 'strict-debt.json'));
          if (failRename) throw renameError;
          assert.ok(tempContents);
          contents = tempContents;
          renames++;
        },
        rmSync: () => {},
      };
      return require(name);
    };
    new Function('require', '__dirname', 'process', 'console', code!.replace(/^#![^\n]*\n/, ''))(
      Object.assign(stub, { resolve: require.resolve }), __dirname, {
        argv: ['node', 'tsc-strict-gate.ts', ...flags], execPath: 'node', env: base ? { STRICT_DEBT_BASE_REF: 'main' } : {},
        exit: (code: number) => { status = code; throw exit; },
      }, { log: (message: string) => lines.push(message), error: (message: string) => lines.push(message) },
    );
  } catch (error) {
    if (error !== exit && error !== renameError) throw error;
  }
  return { status, log: lines.join('\n'), contents, initial, writes, renames };
}

assert.equal(run({ status: 1, stdout: diagnostics }).status, 0);
assert.equal(run({ status: 1, stdout: diagnostics }, { flags: ['--stats'] }).status, 0);
const global = run({ status: 1, stdout: `${diagnostics}error TS2688: Cannot find type definition file.\n` }, { flags: ['--stats'] });
assert.equal(global.status, 2);
assert.match(global.log, /全局诊断[\s\S]*TS2688/);
for (const compiler of [
  { status: 139, stdout: diagnostics },
  { status: null, signal: 'SIGKILL', stdout: diagnostics },
  { status: null, error: new Error('ENOENT') },
  { status: 1, stdout: diagnostics, stderr: 'panic: compiler fault' },
]) {
  const result = run(compiler);
  assert.equal(result.status, 2);
  assert.match(result.log, /未正常退出/);
}
assert.equal(run({ status: 0, stdout: '' }).status, 2);

const excess = [
  [diagnostic(file).repeat(20), /TS7006: 1 -> 20/],
  [diagnostic(file, 'TS2322'), /TS2322: 0 -> 1/],
  [diagnostic(other).repeat(2), /alsoHasDebt\.ts TS7006: 1 -> 2/],
  [diagnostic(file, 'TS2304'), /未定义标识符/],
] as const;
for (const [growth, expected] of excess) {
  for (const flags of [[], ['--shrink']]) {
    const result = run({ status: 1, stdout: floor + growth }, { debt: locked, flags });
    assert.equal(result.status, 1);
    assert.match(result.log, expected);
    assert.equal(result.contents, result.initial);
    assert.equal(result.writes, 0);
  }
}

assert.equal(run({ status: 1, stdout: floor + diagnostic('./src/hasDebt.ts', 'TS7006', 200) }, { debt: locked }).status, 0);
const shrunk = run({ status: 1, stdout: diagnostics }, { debt: locked, flags: ['--shrink'] });
assert.equal(shrunk.status, 0);
assert.deepEqual(JSON.parse(shrunk.contents), { files: [file], counts: { [file]: { TS7006: 1 } } });
assert.equal(shrunk.writes, 1);
assert.equal(shrunk.renames, 1);
const failed = run({ status: 1, stdout: diagnostics }, { debt: locked, flags: ['--shrink'], failRename: true });
assert.equal(failed.contents, failed.initial);
assert.equal(failed.renames, 0);

const flags = ['--shrink', '--bootstrap-from', 'bootstrap.txt'];
const migrated = run({ status: 1, stdout: diagnostics }, { bootstrap: diagnostics, flags });
assert.equal(migrated.status, 0);
assert.deepEqual(JSON.parse(migrated.contents), JSON.parse(shrunk.contents));
const bootstrapGrowth = run({ status: 1, stdout: diagnostics + diagnostic(file) }, { bootstrap: diagnostics, flags });
assert.equal(bootstrapGrowth.status, 1);
assert.equal(bootstrapGrowth.contents, bootstrapGrowth.initial);
const newFile = run({ status: 1, stdout: diagnostics + diagnostic(other) }, { bootstrap: diagnostics, flags });
assert.equal(newFile.status, 1);
assert.equal(newFile.renames, 0);

const quotaEdit = run({ status: 1, stdout: diagnostics }, {
  base: locked,
  debt: { files: [file], counts: { [file]: { TS7006: 2 } } },
});
assert.equal(quotaEdit.status, 1);
assert.equal(run({ status: 1, stdout: diagnostics }, { base: locked }).status, 2);
