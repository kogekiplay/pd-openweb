const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { relative } = require('node:path');
const { deferred, ROOT, transformSync } = require('../../../../scripts/spec-harness.ts');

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

const { Window } = require('happy-dom');
const { mock } = require('node:test');
const browser = new Window();
const { jQueryFactory } = require('jquery/factory');
const $ = jQueryFactory(browser);
const scrollNode = browser.document.createElement('div');
const bottomNode = browser.document.createElement('div');
browser.document.body.append(scrollNode, bottomNode);
let effects = [];
let nextRef = 0;
const Table = load({
  react: { useEffect: fn => effects.push(fn), useState: value => [value, () => {}],
    useRef: () => ({ current: [scrollNode, bottomNode][nextRef++] }) },
  'react/jsx-runtime': require('react/jsx-runtime'),
  lodash: require('lodash'), classnames: require('classnames'),
  'styled-components': { div: () => 'div' },
}, { window: browser, $, _l: text => text });
function mount(list, onScrollEnd) {
  effects = [];
  nextRef = 0;
  Table({ list, columns: [], total: 8, onScrollEnd, selectedIds: [] });
  const cleanup = effects.map(effect => effect());
  return () => cleanup.forEach(run => run?.());
}
async function main() {
  mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 0 });
  try {
    let sibling = 0;
    let table = 0;
    $(scrollNode).on('scroll', () => { sibling++; });
    const onScrollEnd = () => { table++; };
    mount([], onScrollEnd)();
    const unmount = mount([{ id: '1' }], onScrollEnd);
    $(scrollNode).trigger('scroll');
    mock.timers.tick(500);
    assert.deepEqual([sibling, table], [1, 1]);
    $(scrollNode).triggerHandler('scroll');
    unmount();
    mock.timers.tick(500);
    $(scrollNode).trigger('scroll');
    mock.timers.tick(500);
    assert.deepEqual([sibling, table], [3, 1]);
    await tick();
  } finally {
    mock.timers.reset();
    $(scrollNode).off('scroll');
    await browser.happyDOM.close();
  }
}

main().then(
  () => console.log('Wave 18 regression passed'),
  error => { console.error(error); process.exitCode = 1; },
);
