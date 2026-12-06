const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const {
  deferred,
  transformFileSync,
}: import('../../../../scripts/spec-harness').SpecHarness = require('../../../../scripts/spec-harness.ts');
const code = transformFileSync(`${__dirname}/WidgetsVerifyCode.tsx`)?.code;
assert.ok(code);
type Props = { value: string; worksheetId: string };
interface VerifyCode {
  props: Props;
  state: { count: number; isSubmit: boolean };
  setState(patch: Partial<VerifyCode['state']>): void;
  handleVerify(): void;
  shouldComponentUpdate(props: Props, state: VerifyCode['state']): boolean;
  componentDidUpdate(props: Props): void;
  componentWillUnmount(): void;
}
const moduleStub = { exports: {} as { default: new (props: Props) => VerifyCode } };
const requests: Array<ReturnType<typeof deferred<number>>> = [];
const timers = new Map<number, () => void>();
let nextId = 0;
new Function('module', 'exports', 'require', 'md', 'setInterval', 'clearInterval', code)(
  moduleStub,
  moduleStub.exports,
  (name: string) => {
    if (['react', 'classnames', 'lodash'].includes(name)) return require(name);
    if (name === 'ming-ui/components/PhoneNumberInput/util') return { telIsValidNumber: () => true };
    if (name === 'src/api/publicWorksheet')
      return {
        sendVerifyCode: () => {
          const request = deferred<number>();
          requests.push(request);
          return request.promise;
        },
      };
    return {};
  },
  { global: { getCaptchaType: () => 0 } },
  (fn: () => void) => {
    timers.set(++nextId, fn);
    return nextId;
  },
  (id: number) => timers.delete(id),
);
function create() {
  const instance = new moduleStub.exports.default({ value: '13900000000', worksheetId: 'sheet' });
  const updates: unknown[] = [];
  instance.setState = patch => {
    updates.push(patch);
    Object.assign(instance.state, patch);
  };
  return { instance, updates };
}
async function run() {
  const first = create();
  first.instance.handleVerify();
  first.instance.componentWillUnmount();
  first.updates.length = 0;
  requests[0]!.resolve(1);
  await Promise.resolve();
  assert.deepEqual(first.updates, []);
  assert.equal(timers.size, 0);

  const { instance, updates } = create();
  instance.handleVerify();
  const previous = instance.props;
  const next = { ...previous, value: '13900000001' };
  assert.equal(instance.shouldComponentUpdate(next, instance.state), true);
  Reflect.set(instance, 'props', next);
  instance.componentDidUpdate(previous);
  instance.handleVerify();
  updates.length = 0;
  requests[1]!.resolve(1);
  await Promise.resolve();
  assert.deepEqual(updates, []);
  assert.equal(timers.size, 0);
  requests[2]!.resolve(1);
  await Promise.resolve();
  assert.equal(instance.state.count, 60);
  assert.equal(timers.size, 1);
  instance.componentWillUnmount();
  assert.equal(timers.size, 0);
}
void run();
