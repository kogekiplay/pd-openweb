import type { SpecHarness } from '../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const harness: SpecHarness = require('../../../../../scripts/spec-harness.ts');

interface SaveOptions {
  callback?: (result?: { error?: unknown; logId?: string }) => void;
  draftType?: 'submit';
  noSave?: boolean;
}
interface SaveState {
  recordId: string;
  worksheetId: string;
  recordinfo: { formData: [] };
  submitLoading: boolean;
}
interface RecordInstance {
  props: { recordId: string; worksheetId: string; from?: number };
  state: SaveState;
  recordform: { current: { submitFormData: (opts: { onRecordSave: Validate }) => void; uniqueErrorUpdate: () => void; updateRenderData: () => void } };
  onSubmit: (options: SaveOptions) => void;
  componentDidUpdate: (prevProps: RecordInstance['props'], prevState: SaveState) => void;
  componentWillUnmount: () => void;
  loadRecord: () => void;
  getPayConfig: () => void;
  refreshAsyncLoadControl: () => void;
}
interface RecordSaveResult {
  data: unknown[];
  updateControlIds: string[];
  handleRuleError: (badData: string[]) => void;
  handleServiceError: (badData: string[]) => void;
  alertLockError: () => void;
}
type Validate = (error: boolean, result: RecordSaveResult) => void;
type SaveCallback = (error: unknown, row?: object, logId?: string) => void;
const timers = new Map<number, { run: () => void; delay: number }>();
let timerId = 0;
const requests: Array<{ recordId: string; reply: SaveCallback }> = [];
const drafts: Array<{ recordId: string; end: () => void; reply: SaveCallback }> = [];
const styled = Object.assign(() => () => null, { div: () => null });
const react = require('react');
class Component {
  state = {};
  props: object;
  constructor(props: object) { this.props = props; }
  setState(update: object | ((state: object) => object)) {
    this.state = { ...this.state, ...(typeof update === 'function' ? update(this.state) : update) };
  }
}
const enums = { WORKSHEET: 0, DRAFT: 21, WORKFLOW: 3 };
let detached = 0;
const stubs: Record<string, unknown> = {
  react: { ...react, Component },
  'src/utils/typedStyled': styled,
  'src/utils/retryableComponent': () => () => null,
  'react-redux': { shallowEqual: (a: unknown, b: unknown) => a === b },
  'worksheet/constants/enum': { RECORD_INFO_FROM: enums },
  'src/utils/common': {
    emitter: { removeListener: () => { detached++; } }, getRowGetType: () => 1,
    removeTempRecordValueFromLocal: () => {},
  },
  'src/utils/control': { isRelateRecordTableControl: () => false, updateOptionsOfControls: () => [] },
  './recordInfoBoundary': { recordRow: (row: unknown) => row },
  './crtl': {
    updateRecord: ({ recordId }: { recordId: string }, reply: SaveCallback) => requests.push({ recordId, reply }),
    handleSubmitDraft: ({ recordId, onSubmitEnd }: { recordId: string; onSubmitEnd: () => void }, reply: SaveCallback) => {
      drafts.push({ recordId, end: onSubmitEnd, reply });
    },
  },
};
const code = harness.transformFileSync(path.join(__dirname, 'RecordInfo.tsx'))?.code;
assert.ok(code);
const modules = { exports: {} };
new Function('module', 'exports', 'require', 'window', 'localStorage', 'location', 'setTimeout', 'clearTimeout', code)(
  modules, modules.exports,
  (id: string) => stubs[id] ?? (/^(?:src\/|worksheet\/|\.\/|\.\.\/|ming-ui)/.test(id) ? {} : require(id)),
  { cellTextIsBlurring: true, removeEventListener: () => {} }, { getItem: () => null }, { href: 'https://localhost/' },
  (run: () => void, delay: number) => (timers.set(++timerId, { run, delay }), timerId),
  (id: number) => timers.delete(id),
);
const { default: RecordInfo } = modules.exports as { default: new (props: RecordInstance['props']) => RecordInstance };
const instance = new RecordInfo({ recordId: 'A', worksheetId: 'sheet' });
instance.loadRecord = instance.getPayConfig = instance.refreshAsyncLoadControl = () => {};
instance.state.recordinfo = { formData: [] };
const validations: Validate[] = [];
instance.recordform = { current: {
  submitFormData: options => validations.push(options.onRecordSave),
  uniqueErrorUpdate: () => {}, updateRenderData: () => {},
} };
const payload: RecordSaveResult = {
  data: [], updateControlIds: [], handleRuleError: () => {}, handleServiceError: () => {}, alertLockError: () => {},
};
const callbacks: string[] = [];
const options = (id: string): SaveOptions => ({
  callback: value => callbacks.push(`${id}:${value?.error ? 'error' : value?.logId || 'ok'}`),
});
const fireTimer = () => {
  const next = timers.entries().next().value;
  assert.ok(next);
  const [id, timer] = next;
  assert.equal(timer.delay, 1000);
  timers.delete(id);
  timer.run();
};
const switchRecord = (id: string) => {
  const prev = instance.state;
  instance.state = { ...prev, recordId: id };
  instance.componentDidUpdate(instance.props, prev);
};

instance.onSubmit(options('A'));
instance.onSubmit(options('duplicate'));
assert.equal(timers.size, 1);
fireTimer();
validations.at(-1)!(false, payload);
assert.deepEqual(requests.map(request => request.recordId), ['A']);
switchRecord('B');
instance.onSubmit(options('B'));
fireTimer();
validations.at(-1)!(false, payload);
assert.deepEqual(requests.map(request => request.recordId), ['A', 'B']);
requests[0]!.reply(null, { rowid: 'A' }, 'log-A');
assert.equal(instance.state.submitLoading, true);
requests[1]!.reply(null, { rowid: 'B' }, 'log-B');
requests[1]!.reply(null, { rowid: 'B' }, 'again');
assert.deepEqual(callbacks, ['duplicate:error', 'A:log-A', 'B:log-B']);
assert.equal(instance.state.submitLoading, false);

instance.onSubmit(options('cancelled'));
switchRecord('C');
assert.equal(timers.size, 0);
instance.onSubmit(options('validation'));
fireTimer();
validations.at(-1)!(true, payload);
assert.equal(instance.state.submitLoading, false);
instance.onSubmit({ ...options('validate-only'), noSave: true });
fireTimer();
validations.at(-1)!(false, payload);
assert.equal(requests.length, 2);
assert.deepEqual(callbacks.slice(-3), ['cancelled:error', 'validation:error', 'validate-only:ok']);

instance.props = { ...instance.props, from: enums.DRAFT };
instance.onSubmit({ ...options('draft-error'), draftType: 'submit' });
fireTimer();
validations.at(-1)!(false, payload);
assert.equal(drafts[0]?.recordId, 'C');
drafts[0]!.reply(new Error('draft failed'));
instance.onSubmit({ ...options('draft-retry'), draftType: 'submit' });
fireTimer();
validations.at(-1)!(false, payload);
drafts[1]!.end();
assert.deepEqual(callbacks.slice(-2), ['draft-error:error', 'draft-retry:ok']);
assert.equal(instance.state.submitLoading, false);
instance.onSubmit(options('closed'));
instance.componentWillUnmount();
assert.equal(detached, 1);
assert.equal(timers.size, 0);
assert.equal(callbacks.at(-1), 'closed:error');
