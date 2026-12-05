import type { SpecHarness } from '../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const harness: SpecHarness = require('../../../../../scripts/spec-harness.ts');

async function main() {
  const source = harness.transformFileSync(path.join(__dirname, 'RecordInfo.tsx'));
  assert.ok(source?.code);
  const module = { exports: {} };
  const listeners = new Map<string, (...args: unknown[]) => void>();
  const pay = new Map<string, (value: object) => void>();
  const records = new Map<string, (value: object) => void>();
  const lockCallbacks: ((error: unknown, value: object) => void)[] = [];
  const lockInputs: object[] = [];
  const log: string[] = [];
  const stubs = [
    'antd-mobile', 'ming-ui', 'src/api/externalPortal', 'mobile/components/ChatCount',
    'mobile/RelationRow/redux/actions', 'mobile/RelationRow/RelationAction',
    'worksheet/common/newRecord/MobileNewRecord/components/RecordRecoverConfirm',
    'worksheet/common/recordInfo/RecordEditLock', 'src/components/restrictAccessStatus',
    'src/components/ShareCardConfig', 'src/components/ShareCardConfig/config', 'src/pages/FormSet/config.js',
    'src/pages/FormSet/util.js', 'src/utils/control', 'src/utils/record', 'src/utils/tempRecordCache',
    './RecordFooter', './RecordForm', './RecordState', './RecordInfo.less',
  ];
  const mocks: Record<string, unknown> = {
    ...Object.fromEntries(stubs.map(name => [name, {}])),
    'react-redux': { connect: () => (component: unknown) => component },
    'src/api/payment': {
      checkPayOrderForRowDetail: ({ rowId }: { rowId: string }) =>
        new Promise(resolve => pay.set(rowId, resolve)),
    },
    'src/api/worksheet': { getSwitchPermit: async () => [] },
    'src/utils/common': {
      emitter: {
        addListener: (name: string, handler: (...args: unknown[]) => void) => listeners.set(name, handler),
        removeListener: (name: string) => listeners.delete(name),
      },
      getRowGetType: () => 1,
    },
    'worksheet/common/recordInfo/crtl': {
      loadRecord: ({ recordId }: { recordId: string }) => new Promise(resolve => records.set(recordId, resolve)),
      updateRecordLockStatus: (input: object, callback: (error: unknown, value: object) => void) => {
        lockInputs.push(input);
        lockCallbacks.push(callback);
      },
    },
    'worksheet/constants/enum': { RECORD_INFO_FROM: { DRAFT: 21 } },
    'src/components/Form/core/formUtils': { checkRuleLocked: () => false },
    'src/components/Form/core/utils': { isPublicLink: () => false },
    'src/utils/app': { getTranslateInfo: () => ({}) },
    'src/utils/enum': { VersionProductType: { editProtect: 1 } },
    'src/utils/project': { getFeatureStatus: () => '', addBehaviorLog: () => log.push('refresh') },
    'src/utils/translate': { replaceControlsTranslateInfo: () => [] },
  };
  const globals = {
    window: { appInfo: { id: 'app' } },
    location: new URL('https://example.test/mobile/record'),
    safeParse: () => ({}),
    alert: () => assert.fail('stale lock callback showed an alert'),
  };
  new Function('module', 'exports', 'require', ...Object.keys(globals), source.code)(
    module, module.exports,
    (name: string) => name in mocks ? mocks[name] : require(name),
    ...Object.values(globals),
  );
  type Props = {
    recordId: string;
    worksheetId: string;
    viewId: string;
    appId: string;
    enablePayment: boolean;
    currentSheetRows: { rowid: string }[];
  };
  const { default: RecordInfo } = module.exports as {
    default: new (props: Props) => {
      props: Props;
      state: Record<string, unknown>;
      setState: (patch: object, callback?: () => void) => void;
      componentDidMount: () => void;
      componentDidUpdate: (props: Props) => void;
      componentWillUnmount: () => void;
      updateRecordLock: () => void;
      loadSwitchRecord: () => void;
    };
  };
  const row = (id: string) => ({ rowId: id, projectId: 'project', roleType: 2, isViewData: true, advancedSetting: {}, formData: [] });
  const settle = () => new Promise<void>(resolve => setImmediate(resolve));
  const record = new RecordInfo({
    recordId: 'A',
    worksheetId: 'sheet',
    viewId: 'view',
    appId: 'app',
    enablePayment: true,
    currentSheetRows: [{ rowid: 'A' }, { rowid: 'B' }],
  });
  let writes = 0;
  record.setState = (patch, callback) => {
    writes++;
    record.state = { ...record.state, ...patch };
    callback?.();
  };
  const select = (recordId: string) => {
    const previous = record.props;
    record.props = { ...previous, recordId };
    record.componentDidUpdate(previous);
  };
  record.componentDidMount();
  records.get('A')?.(row('A'));
  await settle();
  record.updateRecordLock();
  assert.equal(Reflect.get(lockInputs[0]!, 'recordId'), 'A');

  record.state['isNextRecord'] = true;
  record.loadSwitchRecord();
  assert.deepEqual(record.state['payConfig'], {});
  pay.get('B')?.({ orderId: 'B' });
  records.get('B')?.(row('B'));
  await settle();
  pay.get('A')?.({ orderId: 'A' });
  lockCallbacks[0]?.(null, { sys_lock: true });
  await settle();
  assert.deepEqual(record.state['payConfig'], { orderId: 'B' });
  assert.equal(record.state['isRecordLock'], undefined);
  record.updateRecordLock();
  assert.equal(Reflect.get(lockInputs[1]!, 'recordId'), 'B');

  select('C');
  select('D');
  records.get('D')?.(row('D'));
  await settle();
  records.get('C')?.(row('C'));
  await settle();
  assert.equal(Reflect.get(record.state['recordInfo'] as object, 'rowId'), 'D');

  listeners.get('MOBILE_RELOAD_RECORD_INFO')?.({ worksheetId: 'sheet', recordId: 'D' });
  record.componentWillUnmount();
  const count = writes;
  pay.get('D')?.({ orderId: 'D' });
  await settle();
  assert.equal(writes, count);
  assert.equal(listeners.size, 0);
  await new Promise(resolve => setTimeout(resolve, 1050));
  assert.deepEqual(log, ['refresh']);
}

main().catch(error => { console.error(error); process.exitCode = 1; });
