import type { SpecHarness } from '../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { deferred, transformFileSync }: SpecHarness = require('../../../../scripts/spec-harness.ts');
const compiled = transformFileSync(path.join(__dirname, 'index.tsx'));
assert.ok(compiled?.code);
const loaded = { exports: {} };
Reflect.set(globalThis, '_l', (text: string) => text);
const documentFixture = { getElementById: () => ({}) };
const previousItems = [{ correlationId: 'chart', data: { name: 'previous' } }];
const browser: Record<string, unknown> = { 'langVersion-A': 2, 'langData-A': previousItems };
Reflect.set(globalThis, 'document', documentFixture);
Reflect.set(globalThis, 'window', browser);
Reflect.set(globalThis, 'location', { pathname: '/embed/chart/A/report' });
const load = (stubs: Record<string, unknown>) => {
  new Function('require', 'module', 'exports', compiled.code!)(
    (request: string) =>
      Object.hasOwn(stubs, request) ? stubs[request] : /\.less$/.test(request) ? {} : require(request),
    loaded,
    loaded.exports,
  );
  return (loaded.exports as { default: Constructor }).default;
};
type AppData = { projectId: string; timeZone: string; langInfo: { appLangId: string; version: number } };
type Constructor = new (props: object) => {
  state: { loading: boolean; appInfo: { projectId?: string } };
  componentDidMount(): void;
};
const tick = () => new Promise<void>(resolve => setImmediate(resolve));

const app: AppData = {
  projectId: 'P',
  timeZone: 'Asia/Singapore',
  langInfo: { appLangId: 'language', version: 3 },
};
let language = deferred<unknown>();
const noop = () => {};
const Embed = load({
  'react-dom/client': { createRoot: () => ({ render: noop }) },
  'api/homeApp': { getApp: () => Promise.resolve(app) },
  'ming-ui': {},
  'src/api/appManagement': { getAppLangDetail: () => language.promise },
  'mobile/CustomPage/ChartContent': {},
  'statistics/Card': {},
  'statistics/components/socket': noop,
  'src/common/preall': (component: unknown) => component,
  'src/socket': { socketInit: noop },
  'src/socket/customNotice': noop,
  'src/utils/appTypes': require('../../../utils/appTypes.ts'),
  'src/utils/common': { browserIsMobile: () => false, getRequest: () => ({}) },
});
async function mountWithLanguage(settleLanguage: () => void) {
  language = deferred<unknown>();
  const component = new Embed({});
  Object.assign(component, {
    setState(patch: object, callback?: () => void) {
      Object.assign(component.state, patch);
      callback?.();
    },
  });
  component.componentDidMount();
  await tick();
  settleLanguage();
  await tick();
  assert.equal(component.state.loading, false);
  assert.equal(component.state.appInfo.projectId, 'P');
  assert.equal(browser['timeZone_A'], 'Asia/Singapore');
}

async function main() {
  for (const settleLanguage of [
    () => language.reject(new Error('translation offline')),
    () => language.resolve({}),
    () => language.resolve({ items: { chart: 123 } }),
  ]) {
    await mountWithLanguage(settleLanguage);
    assert.equal(browser['langVersion-A'], 2);
    assert.equal(browser['langData-A'], previousItems);
  }

  const items = [{ correlationId: 'chart', data: { name: 'updated' } }];
  await mountWithLanguage(() => language.resolve({ items }));
  assert.equal(browser['langVersion-A'], 3);
  assert.equal(browser['langData-A'], items);
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
