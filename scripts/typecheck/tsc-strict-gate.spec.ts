import type { SpecHarness } from '../spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const harness: SpecHarness = require('../spec-harness.ts');
const code = harness.transformFileSync(path.join(__dirname, 'tsc-strict-gate.ts'))?.code;
assert.ok(code);

const file = 'src/hasDebt.ts';
const diagnostics = `${file}(2,1): error TS7006: Parameter has an implicit any type.\n`.repeat(1000);
const exit = Symbol('exit');
function run(compiler: { status: number | null; stdout?: string; stderr?: string; signal?: string; error?: Error }, flags: string[] = []) {
  const lines: string[] = [];
  let status: number | undefined;
  try {
    const stub = (name: string) => {
      if (name === 'child_process') return { spawnSync: (command: string) =>
        command === 'node' ? compiler : { status: 0, stdout: file },
      };
      if (name === 'fs') return { existsSync: () => true, readFileSync: () => JSON.stringify({ files: [file] }) };
      return require(name);
    };
    new Function('require', '__dirname', 'process', 'console', code!.replace(/^#![^\n]*\n/, ''))(
      Object.assign(stub, { resolve: require.resolve }), __dirname, {
        argv: ['node', 'tsc-strict-gate.ts', ...flags], execPath: 'node', env: {},
        exit: (code: number) => { status = code; throw exit; },
      }, { log: (message: string) => lines.push(message), error: (message: string) => lines.push(message) },
    );
  } catch (error) {
    if (error !== exit) throw error;
  }
  return { status, log: lines.join('\n') };
}
assert.equal(run({ status: 1, stdout: diagnostics }).status, 0);
assert.equal(run({ status: 1, stdout: diagnostics }, ['--stats']).status, 0);
const global = run({ status: 1, stdout: `${diagnostics}error TS2688: Cannot find type definition file.\n` }, ['--stats']);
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
