import type { SpecHarness } from '../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { deferred, transformFileSync }: SpecHarness = require('../../../../../scripts/spec-harness.ts');
const compiled = transformFileSync(path.join(__dirname, 'ValidPassword.tsx'));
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
type Result = { ret: number; ticket?: string; randstr?: string };
type Challenge = { complete(result: Result): void; cancel(): void };
type State = { password: string; disabled: boolean };
type Instance = { state: State; handleSubmit(): void };
const response = deferred<number>();
const alerts: [string, number][] = [];
const requests: unknown[] = [];
const challenges: Challenge[] = [];
Reflect.set(globalThis, 'alert', (text: string, code: number) => alerts.push([text, code]));
Reflect.set(globalThis, 'md', { global: { getCaptchaType: () => 2 } });
const ValidPassword = load<new (props: { projectId: string; companyName: string }) => Instance>({
  'router/navigateTo': {},
  'ming-ui': {},
  'ming-ui/functions': {
    captcha: function (complete: Challenge['complete'], cancel: Challenge['cancel'] = () => {}) {
      challenges.push({ complete, cancel });
    },
  },
  'src/api/account': {
    validateExitProject(payload: unknown) {
      requests.push(payload);
      return response.promise;
    },
  },
  'src/utils/services/security/encryption': { encrypt: (text: string) => 'encrypted:' + text },
});

async function main() {
  const props = { projectId: 'P', companyName: 'Company' };
  const component = new ValidPassword(props);
  Object.assign(component, {
    props,
    setState(patch: Partial<State>) {
      Object.assign(component.state, patch);
    },
  });
  component.state.password = 'pw';
  component.handleSubmit();
  assert.equal(component.state.disabled, true);
  challenges[0]!.cancel();
  assert.equal(component.state.disabled, false, 'captcha cancel left submit disabled');

  component.handleSubmit();
  challenges[1]!.complete({ ret: 2 });
  assert.equal(component.state.disabled, false);
  assert.deepEqual(requests, []);

  component.handleSubmit();
  const verified = { ret: 0, ticket: 'ticket', randstr: 'rand' };
  challenges[0]!.complete(verified);
  challenges[2]!.complete(verified);
  challenges[2]!.complete(verified);
  challenges[2]!.cancel();
  assert.equal(component.state.disabled, true);
  assert.deepEqual(requests, [
    { password: 'encrypted:' + component.state.password, projectId: 'P', ticket: 'ticket', randStr: 'rand', captchaType: 2 },
  ]);
  response.reject(new Error('network unavailable'));
  await tick();
  assert.equal(component.state.disabled, false);
  assert.deepEqual(alerts, [['操作失败', 2]]);
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
