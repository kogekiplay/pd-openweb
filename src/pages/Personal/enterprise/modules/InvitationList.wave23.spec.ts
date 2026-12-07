import type { SpecHarness } from '../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { deferred, transformFileSync }: SpecHarness = require('../../../../../scripts/spec-harness.ts');
const compiled = transformFileSync(path.join(__dirname, 'InvitationList.tsx'));
assert.ok(compiled?.code);
Reflect.set(globalThis, '_l', (text: string) => text);

function load<T>(stubs: Record<string, unknown>): T {
  const module = { exports: {} };
  new Function('require', 'module', 'exports', compiled!.code!)(
    (request: string) =>
      Object.hasOwn(stubs, request) ? stubs[request] : request.endsWith('.less') ? {} : require(request),
    module,
    module.exports,
  );
  return (module.exports as { default: T }).default;
}

const tick = () => new Promise<void>(resolve => setImmediate(resolve));
type Props = { updateAuthCount(): void; existUserNotice(status: number): void; closeDialog(): void };
type Instance = { handleAdd(item: { projectId: string; token: string }): void };
let response = deferred<unknown>();
const alerts: [string, number][] = [];
Reflect.set(globalThis, 'alert', (text: string, code: number) => alerts.push([text, code]));
const InvitationList = load<new (props: Props) => Instance>({
  'src/api/account': { checkJoinProjectByTokenWithCard: () => response.promise },
  'src/utils/common': {},
});

async function main() {
  const statuses: number[] = [];
  let closed = 0;
  const component = new InvitationList({
    updateAuthCount() {},
    existUserNotice: status => statuses.push(status),
    closeDialog: () => {
      closed++;
    },
  });
  const invitation = { projectId: 'P', token: 'T' };
  component.handleAdd(invitation);
  response.resolve({ joinProjectResult: 3 });
  await tick();
  assert.deepEqual(alerts, [['操作失败', 2]]);
  assert.deepEqual(statuses, []);
  assert.equal(closed, 1);

  response = deferred();
  component.handleAdd(invitation);
  response.resolve({ joinProjectResult: 3, userCard: { user: { status: 0 } } });
  await tick();
  assert.deepEqual(statuses, [0]);
  assert.equal(closed, 2);
  assert.equal(alerts.length, 1);
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
