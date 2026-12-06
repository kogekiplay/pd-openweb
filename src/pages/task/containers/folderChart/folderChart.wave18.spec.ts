const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { relative } = require('node:path');
const { deferred, ROOT, transformSync } = require('../../../../../scripts/spec-harness.ts');

const filename = __filename.replace('.wave18.spec.ts', '.tsx');
const revision = process.env.WAVE18_BASE;
const source = revision
  ? execFileSync('git', ['show', `${revision}:${relative(ROOT, filename)}`], { cwd: ROOT, encoding: 'utf8' })
  : readFileSync(filename, 'utf8');
const code = transformSync(source, { filename }).code.replace(/\bimport\(/g, 'loadChunk(');
const tick = () => new Promise(resolve => setImmediate(resolve));

interface FolderChartInstance {
  Column: unknown;
  Pie: unknown;
  init: () => void;
  bindEvents: () => void;
  componentDidMount: () => void;
  componentWillUnmount: () => void;
}

function load(modules, globals = {}) {
  const exports: { default?: new (props: object) => FolderChartInstance } = {};
  new Function('require', 'exports', ...Object.keys(globals), code)(
    name => modules[name] ?? {}, exports, ...Object.values(globals),
  );
  return exports.default;
}

const chunks = [];
const FolderChart = load({
  react: require('react'),
  'react-redux': { connect: () => component => component },
  'src/common/theme/chartTheme': { subscribeChartThemeChange: () => () => {} },
}, {
  loadChunk(name) {
    assert.equal(name, '@antv/g2plot');
    const chunk = deferred();
    chunks.push(chunk);
    return chunk.promise;
  },
  $: () => ({ off() {} }), window: {},
});
async function main() {
  const chart = new FolderChart({});
  const events = [];
  chart.init = () => { events.push('init'); };
  chart.bindEvents = () => { events.push('bindEvents'); };
  chart.componentDidMount();
  chart.componentWillUnmount();
  const plot = { Column: class Column {}, Pie: class Pie {} };
  chunks[0].resolve(plot);
  await tick();
  assert.deepEqual(events, []);
  chart.componentDidMount();
  chunks[1].resolve(plot);
  await tick();
  assert.deepEqual(events, ['init', 'bindEvents']);
  assert.equal(chart.Column, plot.Column);
  assert.equal(chart.Pie, plot.Pie);
  chart.componentWillUnmount();
}

main().then(
  () => console.log('Wave 18 regression passed'),
  error => { console.error(error); process.exitCode = 1; },
);
