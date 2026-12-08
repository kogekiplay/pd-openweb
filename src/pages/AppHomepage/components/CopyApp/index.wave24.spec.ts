import type { SpecHarness } from '../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { deferred, transformFileSync }: SpecHarness = require('../../../../../scripts/spec-harness.ts');
const code = transformFileSync(`${__dirname}/index.tsx`)?.code;
assert.ok(code);

function load<T>(stubs: Record<string, unknown>, alert: unknown): T {
  const target = { exports: {} };
  new Function('require', 'module', 'exports', '_l', 'alert', code!)(
    (request: string) => (Object.hasOwn(stubs, request) ? stubs[request] : require(request)),
    target,
    target.exports,
    (text: string) => text,
    alert,
  );
  return (target.exports as { default: T }).default;
}

type Result = null | string;
type Props = { title: string; onCancel(): void; onCopy(result: { appId: string }): void };
type Instance = { state: { pending: boolean }; copyApp(): void };
const tick = () => new Promise<void>(resolve => setImmediate(resolve));

test('null and rejected copies each report a single failure and a later copy succeeds', async () => {
  const failures: string[] = [];
  const successes: string[] = [];
  const calls: ReturnType<typeof deferred<Result>>[] = [];
  const CopyApp = load<new (props: Props) => Instance>(
    {
      'styled-components': { span: () => 'span' },
      'ming-ui': { Dialog: { confirm: ({ title }: { title: string }) => failures.push(title) } },
      'src/api/homeApp': {
        copyApp() {
          const response = deferred<Result>();
          calls.push(response);
          return response.promise;
        },
      },
      'src/components/checkPermission': {},
      'src/pages/Admin/enum': {},
      'src/pages/AppHomepage/AppCenter/components/SelectDBInstance': {},
      'src/utils/enum': {},
      'src/utils/project': {},
    },
    () => {},
  );
  const component = new CopyApp({ title: 'test app', onCancel() {}, onCopy: ({ appId }) => successes.push(appId) });
  Object.assign(component, {
    setState(patch: Partial<Instance['state']>) {
      Object.assign(component.state, patch);
    },
  });

  component.copyApp();
  assert.equal(component.state.pending, true);
  calls[0]!.resolve(null);
  await tick();
  assert.deepEqual(failures, ['复制失败']);
  assert.deepEqual(successes, []);
  assert.equal(component.state.pending, false);

  component.copyApp();
  calls[1]!.resolve('APP-ID');
  await tick();
  assert.deepEqual(successes, ['APP-ID']);
  assert.equal(component.state.pending, false);

  component.copyApp();
  calls[2]!.reject(new Error('offline'));
  await tick();
  assert.deepEqual(failures, ['复制失败', '复制失败']);
  assert.deepEqual(successes, ['APP-ID']);
  assert.equal(component.state.pending, false);
});
