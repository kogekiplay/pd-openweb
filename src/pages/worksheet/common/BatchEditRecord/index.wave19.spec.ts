const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { relative } = require('node:path');
const { deferred, ROOT, transformSync } = require('../../../../../scripts/spec-harness.ts');

const filename = __filename.replace('.wave19.spec.ts', '.ts');
const revision = process.env['WAVE19_BASE'];
const source = revision
  ? execFileSync('git', ['show', `${revision}:${relative(ROOT, filename)}`], { cwd: ROOT, encoding: 'utf8' })
  : readFileSync(filename, 'utf8');
const code = transformSync(source, { filename }).code.replace(/\bimport\(/g, 'loadChunk(');

function load(modules: Record<string, unknown>, globals: Record<string, unknown> = {}) {
  const exports: Record<string, unknown> = {};
  new Function('require', 'exports', ...Object.keys(globals), code)(
    (name: string) => {
      if (!Object.hasOwn(modules, name)) throw new Error(`Unexpected import: ${name}`);
      return modules[name];
    },
    exports,
    ...Object.values(globals),
  );
  return exports;
}

const chunks: Array<ReturnType<typeof deferred>> = [];
const opened: unknown[][] = [];
const notices: unknown[][] = [];
const { batchEditRecord } = load({
  'ming-ui/components/FunctionWrap': (...args: unknown[]) => opened.push(args),
}, {
  loadChunk(name: string) {
    assert.equal(name, './BatchEditRecord');
    const pending = deferred();
    chunks.push(pending);
    return pending.promise;
  },
  _l: (text: string) => text,
  alert: (...args: unknown[]) => notices.push(args),
}) as { batchEditRecord: (props: object) => void };

const tick = () => new Promise(resolve => setImmediate(resolve));

async function main() {
  batchEditRecord({ operation: 'first' });
  assert.equal(chunks.length, 1);
  chunks[0].reject(new Error('chunk-offline'));
  await tick();
  assert.deepEqual(opened, []);
  batchEditRecord({ operation: 'second' });
  assert.equal(chunks.length, 2);
  const dialog = () => null;
  chunks[1].resolve({ default: dialog });
  await tick();
  assert.deepEqual(opened, [[dialog, { operation: 'second' }]]);
  assert.deepEqual(notices, [['加载失败，请重试', 3]]);
}

main().then(
  () => console.log('Wave 19 regression passed'),
  error => {
    console.error(error);
    process.exitCode = 1;
  },
);
