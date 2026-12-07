import type { SpecHarness } from '../../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { deferred, transformFileSync }: SpecHarness = require('../../../../../../scripts/spec-harness.ts');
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
type Item = { id: string };
type Query = { pageIndex: number; isAsc?: boolean | undefined };
type Sort = { pageIndex: number; isAsc?: boolean; sortId: string };
type Constructor = new (props: { companyId: string; api(query: Query): Promise<Item[]> }) => {
  state: { data: Item[]; pageIndex: number };
  componentDidMount(): void;
  handleScroll(): void;
  handleSorter(sort: Sort): void;
};
const tick = () => new Promise<void>(resolve => setImmediate(resolve));

const MsgTemplate = load({ 'ming-ui': {}, '../../components/Empty': {} });
const request = () => deferred<Item[]>();
const calls: { query: Query; result: ReturnType<typeof request> }[] = [];
const sort = (isAsc: boolean) => ({ isAsc, sortId: 'createDate', pageIndex: 1 });
async function main() {
  const component = new MsgTemplate({
    companyId: 'company',
    api(query) {
      const result = request();
      calls.push({ query, result });
      return result.promise;
    },
  });
  Object.assign(component, {
    setState(patch: object, callback?: () => void) {
      Object.assign(component.state, patch);
      callback?.();
    },
  });
  component.componentDidMount();
  calls[0]!.result.resolve([{ id: 'short' }]);
  await tick();
  component.handleSorter(sort(true));
  assert.equal(calls.length, 2);
  assert.equal(calls[1]!.query.isAsc, true);
  component.handleScroll();
  component.handleScroll();
  assert.equal(calls.length, 2);
  component.handleSorter(sort(false));
  assert.equal(calls.length, 3);
  calls[2]!.result.resolve(Array.from({ length: 20 }, (_, i) => ({ id: 'new-' + i })));
  await tick();
  calls[1]!.result.resolve([{ id: 'stale' }]);
  await tick();
  assert.equal(component.state.data[0]?.id, 'new-0');
  component.handleScroll();
  component.handleScroll();
  assert.equal(calls.length, 4);
  assert.deepEqual(
    calls.map(call => call.query.pageIndex),
    [1, 1, 1, 2],
  );
  calls[3]!.result.resolve([{ id: 'second page' }]);
  await tick();
  assert.equal(component.state.data.at(-1)?.id, 'second page');
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
