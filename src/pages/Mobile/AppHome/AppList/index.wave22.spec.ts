import type { SpecHarness } from '../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { deferred, transformFileSync }: SpecHarness = require('../../../../../scripts/spec-harness.ts');
const compiled = transformFileSync(path.join(__dirname, 'index.tsx'));
assert.ok(compiled?.code);
const loaded = { exports: {} };
Reflect.set(globalThis, '_l', (text: string) => text);
Reflect.set(globalThis, 'localStorage', { getItem: () => 'P' });
Reflect.set(globalThis, 'window', {});
Reflect.set(globalThis, 'md', { global: { Account: { projects: [{ projectId: 'P' }] } } });
const load = (stubs: Record<string, unknown>) => {
  new Function('require', 'module', 'exports', compiled.code!)(
    (request: string) =>
      Object.hasOwn(stubs, request) ? stubs[request] : /\.less$/.test(request) ? {} : require(request),
    loaded,
    loaded.exports,
  );
  return (loaded.exports as { default: Constructor }).default;
};
type App = { id: string; name: string };
type Reply = { name: string; apps?: unknown } | null;
type Props = { match: { params: { groupId: string } } };
type Constructor = new (props: Props) => {
  state: { currentGroupList: App[]; groupInfo: { name?: string }; loading: boolean };
  getAppListInfo(): void;
  componentWillUnmount(): void;
  render(): { type: unknown };
};
const tick = () => new Promise<void>(resolve => setImmediate(resolve));

const request = () => deferred<Reply>();
const calls: ReturnType<typeof request>[] = [];
const AppList = load({
  'ming-ui': {},
  'src/api/homeApp': {
    getGroup() {
      const result = request();
      calls.push(result);
      return result.promise;
    },
  },
  'mobile/components/DocumentTitle': {},
  'src/pages/AppHomepage/AppCenter/components/AppStatus': {},
  'src/utils/common': { generateRandomPassword: () => 'fixture' },
  'src/utils/project': { getCurrentProject: () => ({ projectId: 'P' }) },
  '../../components/Back': {},
  '../components/AddAppActionSheet': {},
});
async function main() {
  const component = new AppList({ match: { params: { groupId: 'group' } } });
  Object.assign(component, {
    setState(patch: object, callback?: () => void) {
      Object.assign(component.state, patch);
      callback?.();
    },
  });
  component.getAppListInfo();
  calls[0]!.resolve(null);
  await tick();
  assert.equal(component.state.loading, false);
  assert.deepEqual(component.state.currentGroupList, []);
  assert.equal(component.render().type, 'div');

  component.getAppListInfo();
  calls[1]!.resolve({ name: 'bad list', apps: {} });
  await tick();
  assert.deepEqual(component.state.currentGroupList, []);
  assert.doesNotThrow(() => component.render());
  component.getAppListInfo();
  calls[2]!.reject(new Error('group unavailable'));
  await tick();
  assert.equal(component.state.loading, false);
  component.getAppListInfo();
  const app = { id: 'real', name: 'App' };
  calls[3]!.resolve({ name: 'Recovered', apps: [app] });
  await tick();
  assert.deepEqual(component.state.currentGroupList, [app]);
  assert.equal(component.state.groupInfo.name, 'Recovered');
  component.getAppListInfo();
  component.componentWillUnmount();
  const snapshot = { ...component.state };
  calls[4]!.resolve({ name: 'unmounted', apps: [] });
  await tick();
  assert.deepEqual(component.state, snapshot);
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
