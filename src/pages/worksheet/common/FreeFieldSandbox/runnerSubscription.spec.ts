const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { EventEmitter }: typeof import('node:events') = require('node:events');
const { readFileSync }: typeof import('node:fs') = require('node:fs');
const ts: typeof import('typescript') = require('typescript');
const {
  transformSync,
}: import('../../../../../scripts/spec-harness.ts').SpecHarness = require('../../../../../scripts/spec-harness.ts');
const source = ts.createSourceFile(
  'Runner.tsx',
  readFileSync(`${__dirname}/Runner.tsx`, 'utf8'),
  ts.ScriptTarget.Latest,
  true,
);
const getFullCode = source.statements.find(
  statement => ts.isFunctionDeclaration(statement) && statement.name?.text === 'getFullCode',
);
assert.ok(getFullCode);
const generator = new Function(
  ts.transpileModule(`${getFullCode.getText(source)}\nreturn getFullCode;`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022 },
  }).outputText,
)() as (code: string) => string;
const executable = transformSync(generator('function Sample() { return null; }'), { filename: 'Widget.tsx' })?.code;
assert.ok(executable);
const emitter = new EventEmitter();
const externalListener = () => {};
emitter.addListener('value-update-from-runner', externalListener);
const moduleLike = { exports: {} };
let stateUpdates = 0;
let release: (() => void) | undefined;
new Function('module', 'exports', 'require', 'useRef', 'useState', 'useEffect', 'emitter', executable)(
  moduleLike,
  moduleLike.exports,
  require,
  (value: unknown) => ({ current: value }),
  (value: unknown) => [
    value,
    () => {
      stateUpdates++;
    },
  ],
  (effect: () => () => void) => {
    release = effect();
  },
  emitter,
);
const Widget = (moduleLike.exports as { default: () => unknown }).default;
for (let remount = 0; remount < 20; remount++) {
  Widget();
  assert.equal(emitter.listenerCount('set-loading'), 1);
  assert.equal(emitter.listenerCount('value-update-from-runner'), 2);
  emitter.emit('set-loading', true);
  assert.equal(stateUpdates, remount + 1);
  assert.ok(release);
  release();
  assert.equal(emitter.listenerCount('set-loading'), 0);
  assert.deepEqual(emitter.listeners('value-update-from-runner'), [externalListener]);
}
