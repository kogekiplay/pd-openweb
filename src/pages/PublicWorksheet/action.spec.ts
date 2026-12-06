import type { SpecHarness } from '../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { deferred, transformFileSync }: SpecHarness = require('../../../scripts/spec-harness.ts');

test('loads public form metadata and bootstrap concurrently, and retries a failed bootstrap', async () => {
  const compiled = transformFileSync(`${__dirname}/action.ts`, {
    plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(compiled?.code);
  const requests: Array<ReturnType<typeof deferred<object>>> = [];
  type Bootstrap = { __esModule: true; default: (...args: unknown[]) => void };
  const imports: Array<ReturnType<typeof deferred<Bootstrap>>> = [];
  const received: unknown[] = [];
  const bootstrapped: unknown[][] = [];
  const module = { exports: {} };
  new Function('module', 'exports', 'require', 'getCurrentLangCode', 'safeLocalStorageSetItem', 'window', compiled.code)(
    module,
    module.exports,
    (name: string) => {
      if (name === 'src/api/publicWorksheet') {
        return {
          getPublicWorksheet(params: object) {
            assert.deepEqual(params, { shareId: 'fixture', langType: 'en' });
            const request = deferred<object>();
            requests.push(request);
            return request.promise;
          },
        };
      }
      if (name === 'src/common/preall') {
        const pending = deferred<Bootstrap>();
        imports.push(pending);
        return Object.assign(pending.promise, { __esModule: true });
      }
      if (name === './enum') return { FILL_STATUS: { FIXED: 'fixed' } };
      if (name === 'src/pages/FormExtend/enum') return { themes: [] };
      if (/^(src\/|\.)/.test(name)) return {};
      return require(name);
    },
    () => 'en',
    () => {},
    {},
  );
  const { getPublicWorksheet } = module.exports as {
    getPublicWorksheet: (params: { shareId: string }, callback: (result: unknown) => void) => Promise<unknown>;
  };
  const load = () => getPublicWorksheet({ shareId: 'fixture' }, result => received.push(result));
  const flush = () => new Promise<void>(resolve => setImmediate(resolve));
  const data = { fixed: true, projectId: 'project' };

  const first = load();
  await flush();
  assert.equal(requests.length, 1);
  assert.equal(imports.length, 1, 'Bootstrap import starts before metadata resolves');
  requests[0]!.resolve(data);
  await flush();
  assert.deepEqual(received, [], 'Rendering waits for the bootstrap');
  imports[0]!.reject(new Error('Chunk unavailable'));
  await first;
  assert.deepEqual(received, [false]);

  const retry = load();
  await flush();
  assert.equal(requests.length, 2);
  assert.equal(imports.length, 2);
  imports[1]!.resolve({ __esModule: true, default: (...args) => bootstrapped.push(args) });
  await flush();
  assert.deepEqual(bootstrapped, [], 'Bootstrap initialization waits for the project ID');
  requests[1]!.resolve(data);
  await retry;
  assert.deepEqual(bootstrapped, [[
    { type: 'function' },
    { allowNotLogin: true, requestParams: { projectId: 'project' } },
  ]]);
  const result: unknown = received[1];
  assert.ok(result && typeof result === 'object' && 'status' in result);
  assert.equal(result.status, 'fixed');

  const restricted = load();
  await flush();
  imports[2]!.reject(new Error('Another unavailable chunk'));
  await flush();
  requests[2]!.reject({ errorCode: 300016 });
  await restricted;
  assert.deepEqual(received[2], { status: 300016 });
});
