const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const {
  deferred,
  transformFileSync,
  ROOT,
}: import('../../../../../../scripts/spec-harness').SpecHarness = require('../../../../../../scripts/spec-harness.ts');

async function main() {
  const token = deferred<unknown>();
  const signed = deferred<string>();
  const signedRequests: object[] = [];
  const viewRequests: unknown[] = [];
  const code = transformFileSync(path.join(__dirname, 'action.ts'))?.code;
  assert.ok(code);
  const stubs: Record<string, unknown> = {
    'src/utils/common': {
      getToken: (args: unknown) => {
        assert.deepEqual(args, [{ bucket: 3, ext: '.pdf' }]);
        return token.promise;
      },
    },
    'src/api/file': {
      getChatFileUrl: (args: object) => {
        signedRequests.push(args);
        return signed.promise;
      },
    },
    'src/utils/project': { getFeatureStatus: () => '0' },
    'src/utils/enum': { VersionProductType: { editAttachment: 'editAttachment' } },
    '../constant/util': {
      canPreviewHtml: () => false,
      isHtmlPreviewExt: () => false,
      splitFileName: () => ({ name: 'hello', ext: 'pdf' }),
    },
    '../ajax': {
      fetchViewUrl: async (attachment: object) => {
        viewRequests.push(attachment);
        return { ...attachment, viewUrl: 'view-result' };
      },
    },
  };
  const moduleLike = { exports: {} };
  new Function('module', 'exports', 'require', 'window', 'md', 'location', '_l', code)(
    moduleLike,
    moduleLike.exports,
    (name: string) => {
      if (Object.hasOwn(stubs, name)) return stubs[name];
      if (name === 'src/utils/commonRequestBoundary') return require(path.join(ROOT, name + '.ts'));
      if (name === '../constant/enum') return require(path.join(__dirname, '../constant/enum.ts'));
      return name === 'lodash' ? require(name) : {};
    },
    { platformENV: { isLocal: true } },
    { global: { Account: {} } },
    { href: 'https://test.invalid/chat', pathname: '/chat' },
    (value: string) => value,
  );
  const { init } = moduleLike.exports as {
    init: (
      options: object,
      extra: object,
    ) => (dispatch: (action: Record<string, unknown>) => void, getState: () => object) => void;
  };
  const source = { name: 'hello.pdf', path: 'https://file.example.invalid/bucket/hello.pdf' };
  const timeline: Array<{
    attachment?: { sourceNode: { privateDownloadUrl?: string }; viewUrl?: string };
    error?: { text?: string; status?: unknown };
  }> = [];
  const start = () =>
    init({ attachments: [{ ...source }], callFrom: 'chat' }, {})(
      (action: Record<string, unknown>) => {
        if (action['type'] === 'FILE_PREVIEW_LOAD_FILE_SUCESS') timeline.push(action);
      },
      () => ({}),
    );
  const flush = () => new Promise<void>(resolve => setImmediate(resolve));
  start();
  await flush();
  assert.equal(timeline.length, 0, 'Init must wait for the upload token');
  token.resolve([{ serverName: 'bucket/' }]);
  await flush();
  assert.deepEqual(signedRequests, [{ serverName: 'bucket/', key: 'hello.pdf' }]);
  assert.equal(timeline.length, 0, 'A token alone cannot publish a successful preview');
  assert.equal(viewRequests.length, 0);
  signed.resolve('signed-result');
  await flush();
  assert.equal(timeline.length, 1);
  assert.equal(timeline[0]?.attachment?.sourceNode.privateDownloadUrl, 'signed-result');
  assert.equal(timeline[0]?.attachment?.viewUrl, 'view-result');
  assert.equal(timeline[0]?.error, undefined);

  const endpoint = stubs['src/api/file'] as { getChatFileUrl: () => Promise<string> };
  endpoint.getChatFileUrl = () => Promise.reject(new Error('signature offline'));
  start();
  await flush();
  assert.equal(timeline.length, 2);
  assert.equal(timeline[1]?.error?.text, 'signature offline');
  assert.equal(timeline[1]?.attachment?.sourceNode.privateDownloadUrl, undefined);

  const file = stubs['src/utils/common'] as { getToken: () => Promise<unknown> };
  file.getToken = () => Promise.reject(new Error('token offline'));
  start();
  await flush();
  assert.equal(timeline.length, 3);
  assert.equal(timeline[2]?.error?.text, 'token offline');
  assert.equal(timeline[2]?.attachment?.sourceNode.privateDownloadUrl, undefined);
  assert.equal(viewRequests.length, 1);
  console.log('Attachment preview waits for a signed PDF and routes token failures into the existing error state');
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
