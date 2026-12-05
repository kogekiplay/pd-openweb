const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { setImmediate }: typeof import('node:timers/promises') = require('node:timers/promises');
const test: typeof import('node:test').test = Reflect.get(globalThis, 'test') ?? require('node:test').test;
const { transformFileSync } = require('../../../../../../scripts/spec-harness.ts');

const compiled = transformFileSync('src/pages/worksheet/common/WorksheetBody/ImportDataFromExcel/wsexcelSocket.ts', {
  plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'],
});
assert.ok(compiled?.code);

type Notice = { key: string; message: string; description: string; btnText: string; onBtnClick: () => void };
type SocketPayload = {
  accountIds: string[];
  addCount: number;
  errorCount: number;
  repeatCount: number;
  skipCount: number;
  updateCount: number;
  id: string;
  wsServiceErrorCount: number;
  repeated: number;
  isErrorMsg: boolean;
};

test('Excel imports register without the UI and open the report only when requested', async () => {
  const notifications: Notice[] = [];
  const closed: string[] = [];
  const opened: { fileKey: string }[] = [];
  let onResult: ((payload: SocketPayload) => void) | undefined;
  const socket = {
    on: (event: string, handler: typeof onResult) => {
      assert.equal(event, 'wsexcel');
      onResult = handler;
    },
  };
  const target = { exports: {} as { wsexcelSocketInit: () => void } };
  const siteWindow: { IM?: { socket: typeof socket } } = {};
  new Function('module', 'exports', 'require', 'window', 'IM', 'md', '_l', compiled.code)(
    target,
    target.exports,
    (id: string) => {
      if (id === 'ming-ui')
        return {
          antNotification: {
            close: (key: string) => closed.push(key),
            success: (notice: Notice) => notifications.push(notice),
          },
        };
      if (id === './ErrorDialog') return (report: { fileKey: string }) => opened.push(report);
      assert.equal(id, 'lodash');
      return require(id);
    },
    siteWindow,
    { socket },
    { global: { Account: { accountId: 'current' } } },
    (text: string, ...args: string[]) => text.replace(/%(\d)/g, (_, index: string) => args[Number(index)] || ''),
  );
  target.exports.wsexcelSocketInit();
  assert.equal(onResult, undefined);
  siteWindow.IM = { socket };
  target.exports.wsexcelSocketInit();
  const handleResult = onResult as undefined | ((payload: SocketPayload) => void);
  assert.ok(handleResult);

  const result = {
    accountIds: ['someone-else'],
    addCount: 1234,
    errorCount: 2,
    repeatCount: 3,
    skipCount: 5,
    updateCount: 1,
    id: 'upload',
    wsServiceErrorCount: 0,
    repeated: 0,
    isErrorMsg: true,
  };
  handleResult(result);
  assert.deepEqual(notifications, []);
  handleResult({ ...result, accountIds: ['current'] });
  const notice = notifications[0];
  assert.ok(notice);
  assert.equal(notice.message, '导入完成');
  assert.equal(notice.btnText, '查看错误报告');
  assert.equal(notice.description, '新增1,234行, 更新1行, 其中2行错误；跳过5行（3行重复，2行错误）');
  assert.deepEqual(closed, ['upload']);
  assert.deepEqual(opened, []);
  notice.onBtnClick();
  await setImmediate();
  assert.deepEqual(opened, [{ fileKey: 'upload', isBatch: false, isAttachment: false }]);
  assert.deepEqual(closed, ['upload', 'wsServiceErrorCountDialog']);
});
