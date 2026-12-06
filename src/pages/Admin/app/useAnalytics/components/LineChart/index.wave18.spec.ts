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

interface ChartInstance {
  renders: number;
  g2plotComponent: unknown;
  renderChart: () => void;
  componentDidMount: () => void;
  componentWillUnmount: () => void;
}

function load(modules, globals = {}) {
  const exports: { default?: new (props: object) => ChartInstance } = {};
  new Function('require', 'exports', ...Object.keys(globals), code)(
    name => modules[name] ?? {}, exports, ...Object.values(globals),
  );
  return exports.default;
}

const chunks = [];
const LineChart = load({
  react: require('react'),
  'src/common/theme/chartTheme': { subscribeChartThemeChange: () => () => {} },
  'src/pages/Admin/settings/config': { SYS_CHART_COLORS: [] },
}, {
  loadChunk(name) {
    assert.equal(name, '@antv/g2plot');
    const chunk = deferred();
    chunks.push(chunk);
    return chunk.promise;
  },
  console: { warn() {} },
});
function mount() {
  const chart = new LineChart({});
  chart.renders = 0;
  chart.renderChart = () => { chart.renders++; };
  chart.componentDidMount();
  return chart;
}
async function main() {
  const first = mount();
  const peer = mount();
  assert.equal(chunks.length, 1);
  chunks[0].reject(Error('G2Plot chunk failed'));
  await tick();
  assert.equal(first.renders + peer.renders, 0);
  first.componentWillUnmount();
  peer.componentWillUnmount();
  const retry = mount();
  assert.equal(chunks.length, 2);
  const plot = { Line: class Line {} };
  chunks[1].resolve(plot);
  await tick();
  assert.equal(retry.renders, 1);
  assert.equal(retry.g2plotComponent, plot);
  retry.componentWillUnmount();
  const cached = mount();
  await tick();
  assert.equal(chunks.length, 2);
  assert.equal(cached.renders, 1);
  cached.componentWillUnmount();
}

main().then(
  () => console.log('Wave 18 regression passed'),
  error => { console.error(error); process.exitCode = 1; },
);
