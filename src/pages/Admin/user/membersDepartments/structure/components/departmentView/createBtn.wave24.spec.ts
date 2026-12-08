import type { SpecHarness } from '../../../../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { transformFileSync }: SpecHarness = require('../../../../../../../../scripts/spec-harness.ts');
const code = transformFileSync(`${__dirname}/createBtn.tsx`)?.code;
assert.ok(code);

function load<T>(stubs: Record<string, unknown>, setTimeout: unknown, clearTimeout: unknown): T {
  const target = { exports: {} };
  new Function('require', 'module', 'exports', '_l', 'setTimeout', 'clearTimeout', code!)(
    (request: string) => (Object.hasOwn(stubs, request) ? stubs[request] : require(request)),
    target,
    target.exports,
    (text: string) => text,
    setTimeout,
    clearTimeout,
  );
  return (target.exports as { default: T }).default;
}

type Props = { autoShow: boolean; updateAutoShow(): void; projectId: string };
type Instance = { componentDidMount(): void; componentWillUnmount(): void };

test('autoShow timer and listener are removed on exit and an active mount still opens once', () => {
  const timers = new Map<number, () => void>();
  const listeners = new Set<() => void>();
  let nextTimer = 0;
  let dialogs = 0;
  let consumed = 0;
  const CreateBtn = load<new (props: Props) => Instance>(
    {
      'react-redux': { connect: () => (component: unknown) => component },
      'styled-components': Object.assign(() => () => 'div', { div: () => 'div' }),
      'ming-ui': {},
      'ming-ui/antd-components': {},
      'src/api/projectSetting': {},
      'src/pages/Admin/enum': {},
      'src/utils/project': {},
      '../../../../../util': {},
      '../../actions/current': {},
      '../../actions/entities': {},
      '../CreateEditDeptDialog': {
        createEditDeptDialog: () => {
          dialogs++;
        },
      },
      'src/utils/common': {
        emitter: {
          addListener: (_event: string, listener: () => void) => listeners.add(listener),
          removeListener: (_event: string, listener: () => void) => listeners.delete(listener),
        },
      },
    },
    (fn: () => void, delay: number) => {
      assert.equal(delay, 0);
      timers.set(++nextTimer, fn);
      return nextTimer;
    },
    (id: number) => timers.delete(id),
  );
  const flush = () => {
    for (const [id, fn] of timers) {
      timers.delete(id);
      fn();
    }
  };
  const props = {
    autoShow: true,
    updateAutoShow: () => {
      consumed++;
    },
    projectId: 'P',
  };
  const departed = new CreateBtn(props);
  departed.componentDidMount();
  assert.equal(timers.size, 1);
  assert.equal(listeners.size, 1);
  departed.componentWillUnmount();
  flush();
  assert.equal(dialogs, 0);
  assert.equal(listeners.size, 0);

  const active = new CreateBtn(props);
  active.componentDidMount();
  flush();
  flush();
  assert.equal(dialogs, 1);
  assert.equal(consumed, 2);
  active.componentWillUnmount();
  assert.equal(listeners.size, 0);
});
