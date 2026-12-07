import type { SpecHarness } from '../../../../../../scripts/spec-harness';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { transformFileSync, deferred }: SpecHarness = require('../../../../../../scripts/spec-harness.ts');

const compiled = transformFileSync(path.join(__dirname, 'EncryptFieldList.tsx'));
assert.ok(compiled?.code);
const compiledModule = { exports: {} };
const load = new Function('require', 'module', 'exports', compiled.code);
function loadComponent<T>(stubs: Record<string, unknown>): T {
  load(
    (request: string): unknown => {
      if (Object.hasOwn(stubs, request)) return stubs[request];
      if (/\.(css|less)$/.test(request)) return {};
      return require(request);
    },
    compiledModule,
    compiledModule.exports,
  );
  return compiledModule.exports as T;
}

type Option = { label: string; value: string };
type Result = Record<string, { worksheetName: string; worksheetId: string }[]>;
type Fields = {
  state: { worksheetList: Option[]; searchParams: { appId: string } };
  render(): { props: { children: [{ props: { children: [unknown, { props: { onFocus(): void } }] } }] } };
  getWorksheetList(appId: string): void;
  componentWillUnmount(): void;
};
const request = () => deferred<Result>();
const requests: ReturnType<typeof request>[] = [];
const queriedApps: string[][] = [];
const { default: Fields } = loadComponent<{ default: new (props: { projectId: string }) => Fields }>({
  antd: { Select: Object.assign(() => null, { Option: () => null }) },
  'ming-ui': {},
  'styled-components': { div: () => null },
  'src/api/appManagement': {
    getWorksheetsUnderTheApp({ appIds }: { appIds: string[] }) {
      queriedApps.push(appIds);
      const pending = request();
      requests.push(pending);
      return pending.promise;
    },
  },
  'src/api/projectEncrypt': {},
  'src/pages/Admin/common/TableEmpty': {},
  'src/pages/widgetConfig/util': {},
});
Reflect.set(globalThis, '_l', (text: string) => text);
const tick = () => new Promise<void>(resolve => setImmediate(resolve));
const response = (id: string) => ({ [id]: [{ worksheetName: id, worksheetId: id }] });

async function main() {
  const component = new Fields({ projectId: 'project' });
  Object.assign(component, {
    setState(patch: Record<string, unknown>, done?: () => void) {
      Object.assign(component.state, patch);
      done?.();
    },
  });
  component.getWorksheetList('old');
  component.getWorksheetList('new');
  requests[1]!.resolve(response('new'));
  await tick();
  requests[0]!.resolve(response('old'));
  await tick();
  assert.deepEqual(component.state.worksheetList, [
    { label: '全部工作表', value: '' },
    { label: 'new', value: 'new' },
  ]);

  component.getWorksheetList('cleared');
  component.getWorksheetList('');
  requests[2]!.resolve(response('cleared'));
  await tick();
  assert.deepEqual(component.state.worksheetList, []);

  component.getWorksheetList('unmounted');
  component.componentWillUnmount();
  requests[3]!.resolve(response('unmounted'));
  await tick();
  assert.deepEqual(component.state.worksheetList, []);

  const focused = new Fields({ projectId: 'project' });
  focused.state.searchParams.appId = 'active-app';
  focused.render().props.children[0].props.children[1].props.onFocus();
  assert.deepEqual(queriedApps.at(-1), ['active-app']);
  requests[4]!.reject(new Error('worksheet lookup failed'));
  await tick();
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
