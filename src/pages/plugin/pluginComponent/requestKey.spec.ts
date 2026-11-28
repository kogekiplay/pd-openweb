const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const {
  ROOT,
  transformFileSync,
}: import('../../../../scripts/spec-harness.ts').SpecHarness = require('../../../../scripts/spec-harness.ts');
const { getPluginUpdateRequestKey, runPluginRequest } = require('./requestKey.ts') as typeof import('./requestKey');

test('same update fields share a lock while independent fields can save', async () => {
  const pending = new Set<string>();
  const fields = getPluginUpdateRequestKey({ icon: 'old', iconColor: 'old' });
  assert.equal(fields, getPluginUpdateRequestKey({ iconColor: 'new', icon: 'new' }));
  let settle = (_value: string) => {};
  let sent = 0;
  const edit = () => {
    sent += 1;
    return new Promise<string>(resolve => {
      settle = resolve;
    });
  };
  const first = runPluginRequest(pending, fields, edit);
  assert.equal(await runPluginRequest(pending, fields, edit), undefined);
  assert.equal(sent, 1);
  assert.equal(await runPluginRequest(pending, getPluginUpdateRequestKey({ name: 'other' }), async () => 4), 4);
  settle('saved');
  assert.equal(await first, 'saved');
  assert.equal(await runPluginRequest(pending, fields, async () => 'retry'), 'retry');
});

test('creation is locked immediately and failures unblock retries', async () => {
  const pending = new Set<string>();
  let reject = (_error: Error) => {};
  const request = runPluginRequest(
    pending,
    'create',
    () =>
      new Promise((_resolve, fail) => {
        reject = fail;
      }),
  );
  assert.equal(await runPluginRequest(pending, 'create', async () => 'duplicate'), undefined);
  reject(new Error('failed'));
  await assert.rejects(request, /failed/);
  assert.equal(await runPluginRequest(pending, 'create', async () => 'created'), 'created');
});

test('workflow plugin file operations select the plugin service and preserve passwords', async () => {
  type Method = (args: Record<string, unknown>, opts?: object) => Promise<unknown>;
  type Request = { action: string; args: string; options: { ajaxOptions: { url: string; type: string } } };
  const requests: Request[] = [];
  const moduleLike = { exports: {} };
  const code = transformFileSync(`${ROOT}/src/pages/workflow/api/Plugin.ts`)?.code;
  assert.ok(code);
  new Function('require', 'module', 'exports', 'mdyAPI', code)(
    (name: string) => {
      assert.equal(name, './base');
      return {
        __esModule: true,
        default: {
          server: (options: { isPlugin?: boolean; isIntegration?: boolean }) =>
            options.isIntegration ? '/integration' : options.isPlugin ? '/workflow-plugin/' : '/workflow',
        },
        controllerName: 'Workflow',
      };
    },
    moduleLike,
    moduleLike.exports,
    (_controller: string, action: string, args: string, options: Request['options']) => {
      requests.push({ action, args, options });
      return Promise.resolve(true);
    },
  );
  const plugin = (
    moduleLike.exports as {
      default: Record<'check' | 'getPluginListBySourece' | 'import' | 'export' | 'getExportHistory', Method>;
    }
  ).default;
  const endpoints = ['Check', 'GetPluginListBySourece', 'Import', 'Export', 'GetExportHistory'];
  await Promise.all([
    plugin.check({ projectId: 'org', password: 'fixture' }),
    plugin.getPluginListBySourece({ sourceId: 'source' }),
    plugin.import({ pluginId: 'plugin', password: 'fixture' }),
    plugin.export({ releaseId: 'version', profile: { password: 'fixture' } }),
    plugin.getExportHistory({ id: 'plugin' }, { isIntegration: true }),
  ]);
  assert.deepEqual(
    requests.map(item => item.action),
    endpoints.map(item => `Plugin${item}`),
  );
  assert.deepEqual(
    requests.map(item => item.options.ajaxOptions),
    endpoints.map(item => ({
      url: `/workflow-plugin/Plugin/${item}`,
      type: 'POST',
    })),
  );
  for (const index of [0, 2]) assert.equal(JSON.parse(requests[index]?.args || '{}').password, 'fixture');
  assert.deepEqual(JSON.parse(requests[3]?.args || '{}').profile, { password: 'fixture' });
});
