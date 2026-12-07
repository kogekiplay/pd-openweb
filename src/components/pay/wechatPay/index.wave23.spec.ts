import type { SpecHarness } from '../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { deferred, transformFileSync }: SpecHarness = require('../../../../scripts/spec-harness.ts');
const compiled = transformFileSync(path.join(__dirname, 'index.tsx'));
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
type State = { payState: string; disabledScan: boolean };
type Match = { params: { projectId: string; orderId: string } };
type Pay = {
  props: { match: Match };
  state: State;
  componentDidMount(): void;
  componentWillUnmount(): void;
};
type Qr = { state: string };
type Query = { resultCode: number; tradeStatus?: string };
const codes: ReturnType<typeof deferred<Qr>>[] = [];
const queries: { state: string; result: ReturnType<typeof deferred<Query>> }[] = [];
const intervals: (() => void)[] = [];
const callbacks: (() => void)[] = [];
const navigation: [string, string][] = [];

Reflect.set(globalThis, 'window', { open: (url: string, target: string) => navigation.push([url, target]) });
Reflect.set(globalThis, 'setInterval', (run: () => void) => intervals.push(run));
Reflect.set(globalThis, 'clearInterval', () => {});

const WechatPay = load<new (props: Pay['props']) => Pay>({
  'styled-components': { div: () => 'Wrapper' },
  'ming-ui': {},
  'ming-ui/components/DocumentTitle': {},
  '../payHeader': {},
  'src/components/checkPermission': { canPurchase: () => true },
  'src/pages/worksheet/common/PrintQrBarCode/genQrDataurl': {
    __esModule: true,
    default: () => 'qr',
    QRErrorCorrectLevel: { H: 2 },
  },
  'src/utils/common': { pathCompletion: (path: string) => '/base' + path },
  'src/api/pay': {
    weChatPay() {
      const result = deferred<Qr>();
      codes.push(result);
      return result.promise;
    },
    weChatQueryOrder({ state }: { state: string }) {
      const result = deferred<Query>();
      queries.push({ state, result });
      return result.promise;
    },
  },
});

async function main() {
  const match = (orderId: string) => ({ params: { projectId: 'P', orderId } });
  const pay = new WechatPay({ match: match('old') });
  Object.assign(pay, {
    setState(patch: Partial<State>, callback?: () => void) {
      Object.assign(pay.state, patch);
      if (callback) callbacks.push(callback);
    },
  });
  pay.componentDidMount();
  codes[0]!.resolve({ state: 'old-state' });
  await tick();
  callbacks.shift()!();
  intervals[0]!();
  pay.componentWillUnmount();
  pay.props = { match: match('current') };
  pay.componentDidMount();
  codes[1]!.resolve({ state: 'current-state' });
  await tick();
  callbacks.shift()!();
  intervals[0]!();
  intervals[1]!();
  intervals[1]!();
  queries[0]!.result.resolve({ resultCode: 1, tradeStatus: 'SUCCESS' });
  await tick();
  assert.deepEqual(navigation, [], 'the order from the previous mount navigated');
  assert.deepEqual(
    queries.map(q => q.state),
    ['old-state', 'current-state', 'current-state'],
  );
  queries[1]!.result.resolve({ resultCode: 1, tradeStatus: 'SUCCESS' });
  queries[2]!.result.resolve({ resultCode: 1, tradeStatus: 'SUCCESS' });
  await tick();
  assert.deepEqual(navigation, [['/base/pay/success?orderId=current&payType=1', '_self']]);

  pay.componentWillUnmount();
  pay.componentDidMount();
  codes[2]!.resolve({ state: 'abandoned-state' });
  await tick();
  pay.componentWillUnmount();
  callbacks.shift()!();
  assert.equal(intervals.length, 2, 'a delayed state callback started polling after unmount');

  pay.componentDidMount();
  pay.componentWillUnmount();
  pay.componentDidMount();
  codes[3]!.resolve({ state: 'stale-qr' });
  codes[4]!.resolve({ state: 'expiring-qr' });
  await tick();
  assert.equal(pay.state.payState, 'expiring-qr');
  assert.equal(callbacks.length, 1);
  callbacks.shift()!();
  intervals[2]!();
  intervals[2]!();
  queries[3]!.result.resolve({ resultCode: 0 });
  queries[4]!.result.resolve({ resultCode: 1, tradeStatus: 'SUCCESS' });
  await tick();
  assert.equal(pay.state.disabledScan, true);
  assert.equal(navigation.length, 1, 'an expired QR code navigated');
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
