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

interface SetInfoDialogInstance {
  state: { keywords?: string };
  setState: (patch: object) => void;
  onSearch: () => void;
  componentDidMount: () => void;
  componentWillUnmount?: () => void;
}

function load(modules, globals = {}) {
  const exports: { default?: new (props: object) => SetInfoDialogInstance } = {};
  new Function('require', 'exports', ...Object.keys(globals), code)(
    name => modules[name] ?? {}, exports, ...Object.values(globals),
  );
  return exports.default;
}

const { mock } = require('node:test');
const searches = [];
const SetInfoDialog = load({
  react: require('react'), lodash: require('lodash'),
  'src/api/fixedData': {
    getCitysByParentID: args => { searches.push(args.keywords); return Promise.resolve({ citys: [] }); },
    loadTimeZones: () => Promise.resolve({}),
  },
}, { window: { getCurrentLangCode: () => 'zh' } });
function mount() {
  const dialog = new SetInfoDialog({});
  dialog.setState = patch => Object.assign(dialog.state, patch);
  dialog.componentDidMount();
  dialog.state.keywords = 'region';
  dialog.onSearch();
  return dialog;
}
async function main() {
  mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 0 });
  try {
    const closed = mount();
    mock.timers.tick(499);
    assert.deepEqual(searches, [undefined]);
    closed.componentWillUnmount?.();
    mock.timers.tick(1);
    assert.deepEqual(searches, [undefined]);
    const open = mount();
    mock.timers.tick(499);
    assert.deepEqual(searches, [undefined, undefined]);
    mock.timers.tick(1);
    assert.deepEqual(searches, [undefined, undefined, 'region']);
    open.componentWillUnmount?.();
    await tick();
  } finally { mock.timers.reset(); }
}

main().then(
  () => console.log('Wave 18 regression passed'),
  error => { console.error(error); process.exitCode = 1; },
);
