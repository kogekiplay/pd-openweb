import type { SpecHarness } from '../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { deferred, transformFileSync }: SpecHarness = require('../../../../../scripts/spec-harness.ts');

const compiled = transformFileSync(`${__dirname}/RecordForm.tsx`);
assert.ok(compiled?.code);
const responses = [deferred<number>(), deferred<number>()];
const requests: Array<{ startAppId: string; startSourceId: string }> = [];
const listeners = new Map<string, unknown>();
const windowFixture = {
  addEventListener: (name: string, listener: unknown) => listeners.set(name, listener),
  removeEventListener: (name: string, listener: unknown) => {
    assert.equal(listeners.get(name), listener);
    listeners.delete(name);
  },
};
const mocks: Record<string, unknown> = {
  'react-redux': { connect: () => (component: unknown) => component },
  'styled-components': { div: () => null },
  'src/pages/workflow/api/instanceVersion': {
    getTodoCount2(args: typeof requests[number]) {
      const response = responses[requests.length];
      requests.push(args);
      assert.ok(response);
      return response.promise;
    },
  },
  'src/utils/retryableComponent': () => null,
};
const moduleFixture = { exports: {} };
new Function('module', 'exports', 'require', 'window', compiled.code)(
  moduleFixture,
  moduleFixture.exports,
  (name: string) => {
    if (Object.hasOwn(mocks, name)) return mocks[name];
    if (['react', 'react/jsx-runtime', 'lodash', 'classnames', 'redux'].includes(name)) return require(name);
    return {};
  },
  windowFixture,
);

interface FormInstance {
  componentDidMount(): void;
  componentWillUnmount(): void;
  setState(patch: { approveCount: number }): void;
}
const { default: RecordForm } = moduleFixture.exports as {
  default: new (props: { recordBase: { worksheetId: string; recordId: string } }) => FormInstance;
};
const newForm = (id: string, writes: number[]) => {
  const form = new RecordForm({ recordBase: { worksheetId: 'sheet', recordId: id } });
  form.setState = patch => { writes.push(patch.approveCount); };
  form.componentDidMount();
  return form;
};

async function verify() {
  const writes: number[] = [];
  const current = newForm('current', writes);
  responses[0]!.resolve(3);
  await responses[0]!.promise;
  assert.deepEqual(writes, [3]);
  current.componentWillUnmount();

  const old = newForm('discarded', writes);
  old.componentWillUnmount();
  responses[1]!.resolve(9);
  await responses[1]!.promise;
  assert.deepEqual(writes, [3]);
  assert.equal(listeners.size, 0);
  assert.deepEqual(requests, [
    { startAppId: 'sheet', startSourceId: 'current' },
    { startAppId: 'sheet', startSourceId: 'discarded' },
  ]);
}
void verify();
