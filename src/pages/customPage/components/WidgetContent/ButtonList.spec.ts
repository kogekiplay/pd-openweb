const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const { transformFileSync, deferred } = require('../../../../../scripts/spec-harness.ts');

const { code } = transformFileSync(path.join(__dirname, 'ButtonList.tsx'));
const execute = new Function('exports', 'require', 'window', 'navigator', 'location', 'md', 'alert', '_l', code);
const ButtonDisplay = () => null;
const NewRecord = () => null;
const controlTypes = { USER_PICKER: 26, DEPARTMENT: 27, ORG_ROLE: 48 };
interface Button {
  id: string;
  action: number;
  name: string;
  processId?: string;
  value?: string;
  config: {
    clickType?: number;
    inputs?: { type: number; value: { cid: string }[] }[];
    refreshObjects: { objectId: string }[];
  };
}
interface Element {
  type: unknown;
  props: { onClick(item: Button): Promise<void>; onAdd(record: object): void; children: Array<Element | false> };
}

function fixture(lookup: (kind: string) => Promise<object> = async () => ({})) {
  const exports: { ButtonList?: (props: object) => Element } = {};
  const errors: string[] = [];
  const refreshes: string[] = [];
  const newRecords: object[] = [];
  const requests: Map<string, ReturnType<typeof deferred>> = new Map();
  const states: unknown[] = [];
  let nextState = 0;
  const stubs: Record<string, unknown> = {
    react: {
      useState(value: unknown) {
        const index = nextState++;
        if (!(index in states)) states[index] = value;
        return [
          states[index],
          (value: unknown) => {
            states[index] = value;
          },
        ];
      },
      useEffect: () => {},
      useRef: (value: unknown) => ({ current: value }),
    },
    'react/jsx-runtime': require('react/jsx-runtime'),
    'react-redux': { connect: () => (component: unknown) => component },
    'styled-components': { div: () => () => null },
    lodash: require('lodash'),
    'src/pages/widgetConfig/config/widget': { WIDGETS_TO_API_TYPE_ENUM: controlTypes },
    'src/utils/common': { getRequest: () => ({}), browserIsMobile: () => false },
    'src/api/department': { getDepartmentsByAccountId: () => lookup('department') },
    'src/api/organize': { getOrganizesByAccountId: () => lookup('org') },
    'src/api/homeApp': { getAppSimpleInfo: async () => ({ appId: 'app' }) },
    'src/api/worksheet': { getSwitchPermit: async () => [] },
    'src/pages/workflow/api/process': {
      startProcessByPBC({ triggerId }: { triggerId: string }) {
        const request = deferred();
        requests.set(triggerId, request);
        return request.promise;
      },
    },
    '../editWidget/button/ButtonDisplay': ButtonDisplay,
    'worksheet/common/newRecord/NewRecord': NewRecord,
  };
  const window = Object.fromEntries(['A', 'B'].map(id => [`refresh-${id}`, () => refreshes.push(id)]));
  execute(
    exports,
    (name: string) => stubs[name] || {},
    window,
    { userAgent: 'fixture' },
    { href: '' },
    { global: { Account: { accountId: 'account' }, Config: {} } },
    (message: string) => errors.push(message),
    (text: string) => text,
  );
  function component(type: unknown) {
    nextState = 0;
    assert.ok(exports.ButtonList);
    const node = exports.ButtonList({
      ids: { appId: 'app' },
      info: { appId: 'app', projectId: 'project' },
      addRecord: (row: object) => newRecords.push(row),
    });
    const child = node.props.children.find((element): element is Element => !!element && element.type === type);
    assert.ok(child);
    return child.props;
  }
  return {
    click: (item: Button) => component(ButtonDisplay).onClick(item),
    onAdd: (row: object) => component(NewRecord).onAdd(row),
    errors,
    requests,
    refreshes,
    newRecords,
  };
}

function processButton(id: string, input?: NonNullable<Button['config']['inputs']>[number]): Button {
  return {
    id,
    action: 6,
    name: id,
    processId: 'workflow',
    config: { clickType: 1, inputs: input ? [input] : [], refreshObjects: [{ objectId: id }] },
  };
}

test('department and organization lookup failures release the click and allow a retry', async () => {
  for (const [kind, cid, type] of [
    ['department', 'triggerDepartment', controlTypes.DEPARTMENT],
    ['org', 'triggerOrg', controlTypes.ORG_ROLE],
  ] as const) {
    const requests = [deferred(), deferred()];
    let lookups = 0;
    const button = processButton('A', { type, value: [{ cid }] });
    const runtime = fixture(name => {
      assert.equal(name, kind);
      return requests[lookups++].promise;
    });
    const click = runtime.click(button);
    requests[0].reject(new Error('offline'));
    await click;
    assert.equal(runtime.requests.size, 0);
    assert.equal(runtime.errors.length, 1);
    const retry = runtime.click(button);
    requests[1].resolve({ maps: [] });
    await new Promise(resolve => setImmediate(resolve));
    const request = runtime.requests.get('A');
    assert.ok(request);
    request.resolve(undefined);
    await retry;
    assert.equal(lookups, 2);
    assert.deepEqual(runtime.refreshes, ['A']);
  }
});

test('each process and record dialog refreshes the components captured by its own button', async () => {
  for (const order of [
    ['A', 'B'],
    ['B', 'A'],
  ]) {
    const runtime = fixture();
    const actions = new Map(['A', 'B'].map(id => [id, runtime.click(processButton(id))]));
    for (const id of order) {
      const request = runtime.requests.get(id);
      assert.ok(request);
      request.resolve(undefined);
      await actions.get(id);
    }
    assert.deepEqual(runtime.refreshes, order);
  }
  const runtime = fixture();
  await runtime.click({
    id: 'A',
    action: 1,
    name: 'Add',
    value: 'worksheet',
    config: { refreshObjects: [{ objectId: 'A' }] },
  });
  const process = runtime.click(processButton('B'));
  const request = runtime.requests.get('B');
  assert.ok(request);
  request.resolve(undefined);
  await process;
  const row = { rowid: 'created' };
  runtime.onAdd(row);
  assert.deepEqual(runtime.newRecords, [row]);
  assert.deepEqual(runtime.refreshes, ['B', 'A']);
});
