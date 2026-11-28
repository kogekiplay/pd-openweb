const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const {
  transformFileSync,
}: import('../../scripts/spec-harness.ts').SpecHarness = require('../../scripts/spec-harness.ts');
const path: typeof import('node:path') = require('node:path');

type Match = { params: Record<string, string | undefined> };
type GuardProps = {
  param: string;
  prefix: string;
  allowExact?: string[];
  sensitive?: boolean;
  component: string;
  fallback?: string;
  match: Match;
};
type Element = { type: string; props: { match?: Match } };
const compiled = transformFileSync(path.join(__dirname, 'SegmentPrefixGuard.tsx'))?.code;
assert.ok(compiled);
const moduleLike = { exports: {} };
new Function('module', 'exports', 'require', compiled)(moduleLike, moduleLike.exports, (name: string): unknown =>
  name === './NotFoundRedirect' ? 'not-found' : require(name),
);
const guard = (moduleLike.exports as { default: (props: GuardProps) => Element }).default;

const calendar = (segment: string, sensitive = false) =>
  guard({
    param: 'detailSeg',
    prefix: 'detail_',
    sensitive,
    match: { params: { detailSeg: segment } },
    component: 'article',
  });
const user = (segment?: string) =>
  guard({
    param: 'userSeg',
    prefix: 'user_',
    allowExact: ['user'],
    component: 'article',
    match: { params: { userSeg: segment } },
  });

assert.equal(calendar('DETAIL_Demo').props.match?.params['id'], 'Demo');
assert.equal(calendar('DETAIL_Demo', true).type, 'not-found');
assert.equal(calendar('detail_').type, 'not-found');
assert.equal(calendar('detail_decoy').props.match?.params['id'], 'decoy');
assert.equal(user('user_').type, 'not-found');
assert.equal(user('USER').type, 'article');
assert.equal(user().type, 'article');
