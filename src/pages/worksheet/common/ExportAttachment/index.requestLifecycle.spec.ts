const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const {
  deferred,
  transformFileSync,
}: import('../../../../../scripts/spec-harness').SpecHarness = require('../../../../../scripts/spec-harness.ts');

interface Dialog {
  handleExport(): Promise<void> | void;
}
interface Props {
  attachmentControls: { controlId: string }[];
  searchArgs: object;
  onCancel: () => void;
}

const code = transformFileSync(`${__dirname}/index.tsx`)?.code;
assert.ok(code);

function fixture() {
  const requests: ReturnType<typeof deferred<{ exception?: string }>>[] = [];
  const alerts: [string, number][] = [];
  let closes = 0;
  const moduleStub = { exports: {} as { exportAttachment: (props: Props) => Dialog } };
  new Function('exports', 'require', 'window', 'md', '_l', 'alert', code)(
    moduleStub.exports,
    (name: string) => {
      if (name === 'antd') return { Select: {} };
      if (name === 'styled-components') return { div: () => 'div' };
      if (name === 'ming-ui') return {};
      if (name === 'ming-ui/components/FunctionWrap') {
        return (Component: new (props: Props) => Dialog, props: Props) => new Component(props);
      }
      if (name === 'src/utils/filter') return { formatQuickFilter: (filters: unknown) => filters };
      return require(name);
    },
    {
      mdyAPI: () => {
        const request = deferred<{ exception?: string }>();
        requests.push(request);
        return request.promise;
      },
    },
    { global: { Config: { AjaxApiUrl: '/ajax/' } } },
    (message: string) => message,
    (message: string, level: number) => alerts.push([message, level]),
  );
  const dialog = moduleStub.exports.exportAttachment({
    attachmentControls: [{ controlId: 'attachment' }],
    searchArgs: {},
    onCancel: () => {
      closes++;
    },
  });
  return { dialog, requests, alerts, getCloses: () => closes };
}

test('double submit is locked and a transport failure leaves the dialog open for retry', async () => {
  const { dialog, requests, alerts, getCloses } = fixture();
  const unhandled: unknown[] = [];
  const capture = (error: unknown) => unhandled.push(error);
  process.on('unhandledRejection', capture);
  try {
    const submit = dialog.handleExport();
    const duplicate = dialog.handleExport();
    assert.equal(requests.length, 1);
    requests[0]!.reject(new Error('network error'));
    await Promise.all([submit, duplicate]);
    await new Promise<void>(resolve => setImmediate(resolve));
    assert.equal(getCloses(), 0);
    assert.deepEqual(alerts, [['导出失败，请稍后重试', 2]]);
    assert.deepEqual(unhandled, []);

    const retry = dialog.handleExport();
    assert.equal(requests.length, 2);
    assert.equal(getCloses(), 0);
    requests[1]!.resolve({});
    await retry;
    assert.equal(getCloses(), 1);
    assert.equal(alerts.length, 1);
  } finally {
    process.off('unhandledRejection', capture);
  }
});

test('a server exception is shown once and keeps the export dialog open', async () => {
  const { dialog, requests, alerts, getCloses } = fixture();
  const submit = dialog.handleExport();
  requests[0]!.resolve({ exception: 'export unavailable' });
  await submit;
  assert.equal(getCloses(), 0);
  assert.deepEqual(alerts, [['export unavailable', 2]]);
});
