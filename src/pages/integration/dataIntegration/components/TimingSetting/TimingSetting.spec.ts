const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const React: typeof import('react') = require('react');
const {
  transformFileSync,
}: import('../../../../../../scripts/spec-harness.ts').SpecHarness = require('../../../../../../scripts/spec-harness.ts');

type ElementProps = { children?: import('react').ReactNode; onClick?: () => Promise<void> };
function findSave(node: import('react').ReactNode): ElementProps['onClick'] {
  if (Array.isArray(node)) {
    for (const child of node) {
      const save = findSave(child);
      if (save) return save;
    }
  }
  if (React.isValidElement<ElementProps>(node)) {
    if (node.type === 'button' && node.props.children === '保存') return node.props.onClick;
    return findSave(node.props.children);
  }
  return undefined;
}

const code = transformFileSync(path.join(__dirname, 'index.tsx'))?.code;
assert.ok(code);
const requestResult = require('../../requestResult.ts') as {
  getScheduleConfigUpdateError(value: unknown, fallback: string): string;
};

test('schedule update only accepts true and checks both error formats safely', () => {
  const getError = (result: unknown) => requestResult.getScheduleConfigUpdateError(result, 'fallback');
  assert.equal(getError(true), '');
  for (const result of [false, null, undefined, {}, 1, 'true']) assert.equal(getError(result), 'fallback');
  assert.equal(getError({ errorMsg: 'message' }), 'message');
  assert.equal(getError({ errorMsgList: ['first'], errorMsg: 'second' }), 'first');
  assert.equal(getError({ errorMsgList: [], errorMsg: 'message' }), 'message');
  assert.equal(getError({ errorMsgList: 42 }), 'fallback');
});

test('schedule save locks duplicate submissions and releases the lock after a request failure', async () => {
  let settle: (value: unknown) => void = () => {};
  let reject: (reason: unknown) => void = () => {};
  let updates = 0;
  const alerts: unknown[][] = [];
  let closed = 0;
  let saved = 0;
  let stateIndex = 0;
  const imports: Record<string, unknown> = {
    react: {
      ...React,
      useRef: (current: unknown) => ({ current }),
      useState: (value: unknown) => [stateIndex++ === 1 ? false : value, () => {}],
      useEffect() {},
    },
    'styled-components': { div: () => 'div' },
    'ming-ui': { Button: 'button', Dropdown: 'select', Radio: 'input' },
    'ming-ui/antd-components': { Tooltip: 'span' },
    'src/pages/integration/api/datasource': {},
    'src/pages/integration/api/scheduleConfig': {
      update: () => {
        updates += 1;
        return new Promise((resolve, fail) => {
          settle = resolve;
          reject = fail;
        });
      },
    },
    'src/router/navigateTo': {},
    '../../requestResult': requestResult,
    '../CommonSelect': 'select',
  };
  const moduleLike = { exports: {} };
  new Function('module', 'exports', 'require', '_l', 'alert', code)(
    moduleLike,
    moduleLike.exports,
    (name: string): unknown => imports[name] ?? require(name),
    (message: string) => message,
    (...args: unknown[]) => alerts.push(args),
  );
  const TimingSetting = (moduleLike.exports as { default: (props: object) => import('react').ReactNode }).default;
  const save = findSave(
    TimingSetting({
      projectId: 'project',
      settingValue: { id: 'schedule', readIntervalType: 0, readType: 0, config: {} },
      onClose: () => {
        closed += 1;
      },
      onUpdateSuccess: () => {
        saved += 1;
      },
    }),
  );
  assert.ok(save);
  const pending = save();
  await save();
  assert.equal(updates, 1);
  reject({ errorMsg: 'write failed' });
  await pending;
  assert.deepEqual(alerts, [['write failed', 2]]);
  assert.equal(closed, 0);
  assert.equal(saved, 0);

  const success = save();
  settle(true);
  await success;
  assert.equal(updates, 2);
  assert.equal(closed, 1);
  assert.equal(saved, 1);
  assert.deepEqual(alerts.at(-1), ['保存成功']);
});
