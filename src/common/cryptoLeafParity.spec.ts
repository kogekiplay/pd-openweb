const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { execFileSync }: typeof import('node:child_process') = require('node:child_process');

const program = String.raw`
const leaf = process.argv[1] === 'leaf';
const core = require(leaf ? 'crypto-js/core' : 'crypto-js');
const aes = leaf ? require('crypto-js/aes') : core.AES;
const ecb = leaf ? require('crypto-js/mode-ecb') : core.mode.ECB;
const sha1 = leaf ? require('crypto-js/sha1') : core.SHA1;
const sha256 = leaf ? require('crypto-js/sha256') : core.SHA256;
const base64url = leaf ? require('crypto-js/enc-base64url') : core.enc.Base64url;
const message = '密码：%?&🧪';
const key = core.enc.Hex.parse('00112233445566778899aabbccddeeff');
const iv = core.enc.Hex.parse('ffeeddccbbaa99887766554433221100');
const cbc = { iv, mode: core.mode.CBC, padding: core.pad.Pkcs7 };
const merchant = { mode: ecb, padding: core.pad.Pkcs7 };
const transportKey = core.enc.Utf8.parse('1234567890123456');
const transport = { iv: core.enc.Utf8.parse('abcdefghijklmnop') };
const payload = JSON.stringify({ message, status: 1 });
const output = {
  CBC: aes.encrypt(message, key, cbc).toString(),
  ECB: aes.encrypt(message, key, merchant).toString(),
  SHA1: sha1(payload).toString(),
  SHA256Base64url: sha256('abcdefghijklmnopqrstuvwxyz1234567890').toString(base64url),
  UTF8: aes.encrypt(payload, transportKey, transport).toString(),
};
if (process.argv[2]) {
  const fixture = JSON.parse(process.argv[2]);
  output.CBC = aes.decrypt(fixture.CBC, key, cbc).toString(core.enc.Utf8);
  output.ECB = aes.decrypt(fixture.ECB, key, merchant).toString(core.enc.Utf8);
  output.UTF8 = aes.decrypt(fixture.UTF8, transportKey, transport).toString(core.enc.Utf8);
}
process.stdout.write(JSON.stringify(output));
`;

// Separate processes prevent the full entry from registering algorithms on the leaf's shared core.
const run = (mode: string, fixture = ''): Record<string, string> =>
  JSON.parse(execFileSync(process.execPath, ['-e', program, mode, fixture], { encoding: 'utf8' }));
const full = run('full');
const leaf = run('leaf');
assert.deepEqual(leaf, full);
const expected = {
  CBC: '密码：%?&🧪',
  ECB: '密码：%?&🧪',
  SHA1: full['SHA1'],
  SHA256Base64url: full['SHA256Base64url'],
  UTF8: '{"message":"密码：%?&🧪","status":1}',
};
assert.deepEqual(run('leaf', JSON.stringify(full)), expected);
assert.deepEqual(run('full', JSON.stringify(leaf)), expected);
assert.match(leaf['SHA1'] || '', /^[0-9a-f]{40}$/);
assert.match(leaf['SHA256Base64url'] || '', /^[A-Za-z0-9_-]{43}$/);
console.log('CryptoJS full entry and algorithm leaves agree on 5/5 vectors, including cross-decryption');
