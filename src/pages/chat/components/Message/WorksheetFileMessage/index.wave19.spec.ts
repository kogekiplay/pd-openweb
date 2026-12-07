const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { relative } = require('node:path');
const { deferred, ROOT, transformSync } = require('../../../../../../scripts/spec-harness.ts');

const filename = __filename.replace('.wave19.spec.ts', '.tsx');
const revision = process.env['WAVE19_BASE'];
const source = revision
  ? execFileSync('git', ['show', `${revision}:${relative(ROOT, filename)}`], { cwd: ROOT, encoding: 'utf8' })
  : readFileSync(filename, 'utf8');
const code = transformSync(source, { filename }).code;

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

interface MessageInstance {
  componentDidMount: () => void;
  componentWillUnmount?: () => void;
  setState: (state: object) => void;
}

const worksheet = deferred();
const app = deferred();
const requests: string[] = [];
const { default: WorksheetFileMessage } = load({
  react: require('react'),
  'react/jsx-runtime': require('react/jsx-runtime'),
  lodash: require('lodash'),
  'src/api/homeApp': {
    getApp() {
      requests.push('app');
      return app.promise;
    },
  },
  'src/api/worksheet': {
    getWorksheetInfo() {
      requests.push('worksheet');
      return worksheet.promise;
    },
  },
}, { _l: (text: string) => text }) as { default: new (props: object) => MessageInstance };

async function main() {
  const writes: object[] = [];
  const success = new WorksheetFileMessage({ message: { card: { extra: { worksheetId: 'sheet' } } } });
  const failure = new WorksheetFileMessage({ message: { card: { extra: { appId: 'app', from: 'report' } } } });
  for (const instance of [success, failure]) {
    instance.setState = state => { writes.push(state); };
    instance.componentDidMount();
    instance.componentWillUnmount?.();
  }
  assert.deepEqual(requests, ['worksheet', 'app']);
  worksheet.resolve({ name: 'Worksheet' });
  app.reject(new Error('app-offline'));
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(writes, [], 'Success and failure produced writes after unmount');
}

main().then(
  () => console.log('Wave 19 regression passed'),
  error => {
    console.error(error);
    process.exitCode = 1;
  },
);
