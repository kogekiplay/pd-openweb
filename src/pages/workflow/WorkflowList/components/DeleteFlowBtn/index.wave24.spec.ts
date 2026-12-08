import type { SpecHarness } from '../../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { deferred, transformFileSync }: SpecHarness = require('../../../../../../scripts/spec-harness.ts');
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

type Props = { item: { id: string; name: string }; callback(id: string): void };
type Confirm = { onOk(): Promise<true | undefined> };

test('confirmation retains the dialog after a rejection and retries the same action', async () => {
  const successes: string[] = [];
  const failures: string[] = [];
  const calls: ReturnType<typeof deferred<boolean>>[] = [];
  const confirmations: Confirm[] = [];
  const DeleteFlowBtn = load<new (props: Props) => { delFlow(): void }>(
    {
      'ming-ui/components/Dialog/Confirm': (options: Confirm) => confirmations.push(options),
      '../../../api/process': {
        deleteProcess({ processId }: { processId: string }) {
          assert.equal(processId, 'FLOW');
          const response = deferred<boolean>();
          calls.push(response);
          return response.promise;
        },
      },
    },
    (text: string) => failures.push(text),
  );
  new DeleteFlowBtn({ item: { id: 'FLOW', name: 'workflow' }, callback: id => successes.push(id) }).delFlow();
  const confirm = confirmations[0]!;
  const failed = confirm.onOk();
  calls[0]!.reject(new Error('offline'));
  assert.equal(await failed, true);
  assert.deepEqual(failures, ['删除失败']);
  assert.deepEqual(successes, []);

  const retry = confirm.onOk();
  calls[1]!.resolve(true);
  assert.equal(await retry, undefined);
  assert.deepEqual(successes, ['FLOW']);
  assert.deepEqual(failures, ['删除失败']);
  assert.equal(confirmations.length, 1);
});
