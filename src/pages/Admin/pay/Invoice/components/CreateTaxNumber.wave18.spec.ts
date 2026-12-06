const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { relative } = require('node:path');
const { deferred, ROOT, transformSync } = require('../../../../../../scripts/spec-harness.ts');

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

const activeTimers = new Map();
let nextTimer = 0;
let effects = [];
const sends = [];
const CreateTaxNumber = load({
  react: { Fragment: require('react').Fragment, useEffect: fn => effects.push(fn), useState: value => [value === true ? false : value, () => {}],
    useRef: current => ({ current }) },
  'react/jsx-runtime': require('react/jsx-runtime'),
  'react-use': { useSetState: value => [value, () => {}] },
  'styled-components': { __esModule: true, default: new Proxy(() => () => 'div', { get: () => () => 'div' }) },
  'ming-ui': new Proxy({}, { get: (_object, name) => String(name) }),
  'ming-ui/functions': { captcha: class { constructor(callback) { callback({ ret: 0 }); } } },
  'src/api/account': { sendVerifyCode: () => {
    const request = deferred();
    sends.push(request);
    return request.promise;
  } },
  'src/api/user': { getAccountBaseInfo: () => Promise.resolve({ email: 'test@example.invalid' }) },
  'src/api/payment': { getAllMerchantInvoiceTaxNo: () => Promise.resolve([]) },
  '../config': { STEPS: [] },
  lodash: require('lodash'),
}, {
  window: { platformENV: {} }, md: { global: { getCaptchaType() {} } }, _l: text => text, alert() {},
  setInterval(callback) { const timer = ++nextTimer; activeTimers.set(timer, callback); return timer; },
  clearInterval: timer => activeTimers.delete(timer),
});
function find(node, predicate) {
  if (Array.isArray(node)) return node.map(child => find(child, predicate)).find(Boolean);
  if (!node?.props) return undefined;
  return predicate(node.props) ? node.props : find(node.props.children, predicate);
}
function mount() {
  effects = [];
  const tree = CreateTaxNumber({ projectId: 'project' });
  const cleanup = effects.map(effect => effect());
  const button = find(tree, props => props.children === '获取验证码' && typeof props.onClick === 'function');
  assert.ok(button, 'email verification button');
  return { send: button.onClick, close: () => cleanup.forEach(run => run?.()) };
}
async function main() {
  const first = mount();
  first.send();
  sends[0].resolve(1);
  await tick();
  const second = mount();
  second.send();
  sends[1].resolve(1);
  await tick();
  assert.deepEqual([...activeTimers.keys()], [1, 2]);
  for (let seconds = 0; seconds <= 60; seconds++) activeTimers.get(1)?.();
  assert.deepEqual([...activeTimers.keys()], [2], 'only the expired instance stops');
  first.close();
  second.close();
  assert.equal(activeTimers.size, 0);
  const pending = mount();
  pending.send();
  pending.close();
  sends[2].resolve(1);
  await tick();
  assert.equal(activeTimers.size, 0, 'late verification success cannot start a new timer');
}

main().then(
  () => console.log('Wave 18 regression passed'),
  error => { console.error(error); process.exitCode = 1; },
);
