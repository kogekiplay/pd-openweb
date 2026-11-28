const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { generateKeyPairSync }: typeof import('node:crypto') = require('node:crypto');
const { test }: typeof import('node:test') = require('node:test');
const {
  transformFileSync,
}: import('../../../../../scripts/spec-harness.ts').SpecHarness = require('../../../../../scripts/spec-harness.ts');
const JSEncrypt: typeof import('jsencrypt').default = require('jsencrypt');

type Payload = Record<string, unknown>;
type Options = {
  customParseResponse: boolean;
  silent: boolean;
  ajaxOptions: { type: string; url: string };
  abortController?: AbortController;
};
type Request = { args: Payload; options: Options };
type SensitiveRequest = (
  path: string,
  args: Payload,
  options?: { abortController?: AbortController },
  passwordField?: 'password' | 'sshPwd',
) => Promise<unknown> & { abort(): void };

function fixture(reply: (request: Request) => unknown) {
  const requests: Request[] = [];
  const code = transformFileSync(path.join(__dirname, 'sensitiveRequest.ts'))?.code;
  assert.ok(code);
  const moduleLike = { exports: {} };
  new Function('module', 'exports', 'require', 'mdyAPI', '_l', code)(
    moduleLike,
    moduleLike.exports,
    (name: string): unknown =>
      name === '../../api/base'
        ? {
            __esModule: true,
            default: { server: () => 'https://example.com/pipeline/' },
            controllerName: 'Integration',
          }
        : require(name),
    (_controller: string, _action: string, args: Payload, options: Options) => {
      const request = { args, options };
      requests.push(request);
      return Promise.resolve(reply(request));
    },
    (message: string) => message,
  );
  return {
    requests,
    sensitiveRequest: (moduleLike.exports as { sensitiveRequest: SensitiveRequest }).sensitiveRequest,
  };
}

function publicKeyResponse(id: string) {
  const { publicKey, privateKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
  });
  const keyId = id.repeat(32);
  const decryptor = new JSEncrypt();
  decryptor.setPrivateKey(privateKey);
  const decrypt = (value: unknown) => {
    assert.equal(typeof value, 'string');
    const text = String(value);
    const prefix = `ENC:1:${keyId}:`;
    assert.ok(text.startsWith(prefix));
    return decryptor.decrypt(text.slice(prefix.length));
  };
  return {
    decrypt,
    reply: {
      state: 1,
      data: {
        enabled: true,
        algorithm: 'RSA',
        transformation: 'RSA/ECB/PKCS1Padding',
        keySize: 2048,
        cipherPrefix: 'ENC:1:',
        keyId,
        publicKey,
        expireSeconds: 120,
      },
    },
  };
}

const initialKey = publicKeyResponse('a');
const refreshedKey = publicKeyResponse('b');

test('encrypts database and nested Kafka SSL passwords and keeps the original input', async () => {
  const { requests, sensitiveRequest } = fixture(({ options }) =>
    options.ajaxOptions.type === 'GET' ? initialKey.reply : { state: 1, data: 'source-1' },
  );
  const args = {
    password: 'database secret',
    extraParams: { trustStorePwd: 'trust secret', keyStorePwd: '************', keyPrivatePwd: '', protocol: 'SSL' },
  };
  assert.equal(await sensitiveRequest('datasource/addDatasource', args), 'source-1');
  const [lookup, submit] = requests;
  assert.ok(lookup && submit);
  assert.equal(lookup.options.ajaxOptions.url, 'https://example.com/pipeline/crypto/publicKey');
  assert.equal(submit.options.customParseResponse, true);
  assert.equal(submit.options.silent, true);
  assert.equal(initialKey.decrypt(submit.args['password']), 'database secret');
  const ssl = submit.args['extraParams'] as Payload;
  assert.equal(initialKey.decrypt(ssl['trustStorePwd']), 'trust secret');
  assert.equal(ssl['keyStorePwd'], '************');
  assert.equal(ssl['keyPrivatePwd'], '');
  assert.equal(ssl['protocol'], 'SSL');
  assert.equal(args.extraParams.trustStorePwd, 'trust secret');
});

test('explicitly disabled encryption submits plaintext and checks again on the next request', async () => {
  const { requests, sensitiveRequest } = fixture(({ options }) =>
    options.ajaxOptions.type === 'GET' ? { state: 1, data: { enabled: false } } : { state: 1, data: true },
  );
  for (let attempt = 0; attempt < 2; attempt += 1) {
    assert.equal(await sensitiveRequest('sshConfig/test', { sshPwd: 'ssh secret' }, {}, 'sshPwd'), true);
  }
  assert.deepEqual(
    requests.map(request => request.options.ajaxOptions.type),
    ['GET', 'POST', 'GET', 'POST'],
  );
  assert.equal(requests[1]?.args['sshPwd'], 'ssh secret');
});

test('refreshes the key once for either protocol rejection state', async () => {
  for (const failureState of [90001, 90003]) {
    let lookups = 0;
    let submissions = 0;
    const { sensitiveRequest } = fixture(({ args, options }) => {
      if (options.ajaxOptions.type === 'GET') return lookups++ === 0 ? initialKey.reply : refreshedKey.reply;
      const first = submissions++ === 0;
      assert.equal((first ? initialKey : refreshedKey).decrypt(args['sshPwd']), 'ssh secret');
      return { state: failureState };
    });
    await assert.rejects(sensitiveRequest('sshConfig/addSshConfig', { sshPwd: 'ssh secret' }, {}, 'sshPwd'), {
      errorCode: failureState,
    });
    assert.equal(lookups, 2);
    assert.equal(submissions, 2);
  }
});

test('aborts during shared key lookup before sending any cancelled payload', async () => {
  let completeLookup: (value: unknown) => void = () => {};
  const keyResponse = new Promise(resolve => {
    completeLookup = resolve;
  });
  const { requests, sensitiveRequest } = fixture(({ options }) =>
    options.ajaxOptions.type === 'GET' ? keyResponse : { state: 1, data: true },
  );
  const cancelled = sensitiveRequest('datasource/test', { password: 'cancelled' });
  const active = sensitiveRequest('datasource/test', { password: 'active' });
  cancelled.abort();
  await assert.rejects(cancelled, { name: 'AbortError' });
  completeLookup(initialKey.reply);
  assert.equal(await active, true);
  assert.equal(requests.length, 2);
  assert.equal(initialKey.decrypt(requests[1]?.args['password']), 'active');
});
