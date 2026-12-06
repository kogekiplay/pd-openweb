const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { relative } = require('node:path');
const { deferred, ROOT, transformSync } = require('../../../../../../../scripts/spec-harness.ts');

const filename = __filename.replace('.wave18.spec.ts', '.tsx');
const revision = process.env.WAVE18_BASE;
const source = revision
  ? execFileSync('git', ['show', `${revision}:${relative(ROOT, filename)}`], { cwd: ROOT, encoding: 'utf8' })
  : readFileSync(filename, 'utf8');
const code = transformSync(source, { filename }).code.replace(/\bimport\(/g, 'loadChunk(');
const tick = () => new Promise(resolve => setImmediate(resolve));

function load(modules, globals = {}) {
  const exports: { default?: ReturnType<typeof Function> } = {};
  new Function('require', 'exports', ...Object.keys(globals), code)(
    name => modules[name] ?? {}, exports, ...Object.values(globals),
  );
  return exports.default;
}

let effects = [];
const requests = [];
function request(kind, { projectId }) {
  const pending = deferred();
  const entry = { projectId, kind, ...pending, aborts: 0 };
  requests.push(entry);
  return Object.assign(pending.promise, { abort() { entry.aborts++; pending.reject({ errorCode: 1 }); } });
}
const ExecNumber = load({
  react: { Fragment: require('react').Fragment, useEffect: fn => effects.push(fn), useState: value => [value, () => {}] },
  'react/jsx-runtime': require('react/jsx-runtime'), lodash: require('lodash'),
  'src/api/projectSetting': { getAutoPurchaseDataPipelineExtPack: args => request('package', args) },
  'src/pages/integration/api/monitor': { getArithmetic: args => request('arithmetic', args) },
}, {
  window: { platformENV: {} }, _l: text => text,
  md: { global: { Account: { projects: ['A', 'B'].map(projectId => ({ projectId, licenseType: 0 })) } } },
});
function mount(projectId) {
  effects = [];
  ExecNumber({ projectId });
  return effects[0]();
}
async function main() {
  const closeA = mount('A');
  const closeB = mount('B');
  assert.deepEqual(requests.map(({ projectId, kind }) => [projectId, kind]), [
    ['A', 'package'], ['A', 'arithmetic'], ['B', 'package'], ['B', 'arithmetic'],
  ]);
  assert.deepEqual(requests.map(request => request.aborts), [0, 0, 0, 0]);
  closeA();
  await tick();
  assert.deepEqual(requests.map(request => request.aborts), [1, 1, 0, 0]);
  closeB();
  await tick();
  assert.deepEqual(requests.map(request => request.aborts), [1, 1, 1, 1]);
}

main().then(
  () => console.log('Wave 18 regression passed'),
  error => { console.error(error); process.exitCode = 1; },
);
