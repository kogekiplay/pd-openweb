import type { SpecHarness } from '../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { deferred, transformFileSync }: SpecHarness = require('../../../../../scripts/spec-harness.ts');
const code = transformFileSync(`${__dirname}/index.tsx`)?.code;
assert.ok(code);

function load<T>(stubs: Record<string, unknown>, window: unknown): T {
  const target = { exports: {} };
  new Function('require', 'module', 'exports', '_l', 'window', code!)(
    (request: string) => (Object.hasOwn(stubs, request) ? stubs[request] : require(request)),
    target,
    target.exports,
    (text: string) => text,
    window,
  );
  return (target.exports as { default: T }).default;
}

type Props = { match: { params: { type: string } } };
type Instance = { componentDidMount(): void; componentWillUnmount(): void };

test('only the mounted invoice page writes state and normalizes the route', async () => {
  const calls: ReturnType<typeof deferred<{ taxInfos: never[] }>>[] = [];
  const navigation: string[] = [];
  const Invoice = load<new (props: Props) => Instance>(
    {
      'ming-ui': {},
      'src/api/merchantInvoice': {
        getTaxInfoList() {
          const response = deferred<{ taxInfos: never[] }>();
          calls.push(response);
          return response.promise;
        },
      },
      'src/components/checkPermission': { getMyPermissions: () => [], hasPermission: () => true },
      'src/components/upgradeVersion': {},
      'src/pages/Admin/common/AdminTitle': {},
      'src/router/navigateTo': {},
      'src/utils/common': { pathCompletion: (value: string) => value },
      'src/utils/enum': {},
      'src/utils/project': {},
      '../../config': { projectId: 'P' },
      './components/InvoiceList': {},
      './components/TaxNumber': {},
      './config': { TABS: [{ key: 'list' }, { key: 'taxNo' }] },
    },
    { history: { replaceState: (_state: unknown, _title: string, url: string) => navigation.push(url) } },
  );
  const props = { match: { params: { type: 'list' } } };
  const old = new Invoice(props);
  let oldWrites = 0;
  Object.assign(old, {
    setState() {
      oldWrites++;
    },
  });
  old.componentDidMount();
  old.componentWillUnmount();
  calls[0]!.resolve({ taxInfos: [] });
  await calls[0]!.promise;
  assert.equal(oldWrites, 0);
  assert.deepEqual(navigation, []);

  const current = new Invoice(props);
  const writes: object[] = [];
  Object.assign(current, {
    setState(state: object) {
      writes.push(state);
    },
  });
  current.componentDidMount();
  calls[1]!.resolve({ taxInfos: [] });
  await calls[1]!.promise;
  assert.deepEqual(navigation, ['/admin/invoice/P/taxNo']);
  assert.deepEqual(writes, [
    { currentTab: 'taxNo', loading: false, myPermissions: [], showCreateTaxBtn: false, taxList: [] },
  ]);
});
