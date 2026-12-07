import type { SpecHarness } from '../../../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { deferred, transformFileSync }: SpecHarness = require('../../../../../../../scripts/spec-harness.ts');
const compiled = transformFileSync(path.join(__dirname, 'index.tsx'));
assert.ok(compiled?.code);
const loaded = { exports: {} };
Reflect.set(globalThis, '_l', (text: string) => text);

const load = (stubs: Record<string, unknown>) => {
  new Function('require', 'module', 'exports', compiled.code!)(
    (request: string) =>
      Object.hasOwn(stubs, request) ? stubs[request] : /\.less$/.test(request) ? {} : require(request),
    loaded,
    loaded.exports,
  );
  return (loaded.exports as { default: Constructor }).default;
};
type Data = [{ list: string[] }, { record: object }];
type Overview = {
  getAppAnalysisData(): Promise<Data>;
  updateChartData(data: object): void;
  updateAppOverviewData(data: object): void;
};
type Constructor = new (props: object) => { analysisEle: Overview | null; getData(): void };
const tick = () => new Promise<void>(resolve => setImmediate(resolve));

const Analytics = load({
  'styled-components': { div: () => null },
  'src/components/UnusualContent/unauthorized.png': 'unauthorized.png',
  '../ByUser': {},
  '../Overview': {},
});
function overview() {
  const result = deferred<Data>();
  const charts: object[] = [],
    summaries: object[] = [];
  const ref = {
    getAppAnalysisData: () => result.promise,
    updateChartData: (data: object) => charts.push(data),
    updateAppOverviewData: (data: object) => summaries.push(data),
  };
  return { result, charts, summaries, ref };
}
async function main() {
  const analytics = new Analytics({});
  const old = overview(),
    current = overview();
  analytics.analysisEle = old.ref;
  analytics.getData();
  analytics.analysisEle = null;
  old.result.resolve([{ list: ['old'] }, { record: { old: true } }]);
  await tick();
  assert.deepEqual([old.charts, old.summaries], [[], []]);

  const swapped = overview();
  analytics.analysisEle = swapped.ref;
  analytics.getData();
  analytics.analysisEle = current.ref;
  analytics.getData();
  swapped.result.resolve([{ list: ['swapped'] }, { record: {} }]);
  await tick();
  assert.deepEqual([swapped.charts, current.charts, current.summaries], [[], [], []]);
  current.result.resolve([{ list: ['new'] }, { record: { total: 5 } }]);
  await tick();
  assert.deepEqual(current.charts, [{ workflow: {}, record: { total: 5 }, app: {}, attachment: {} }]);
  assert.deepEqual(current.summaries, [{ list: ['new'] }]);
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
