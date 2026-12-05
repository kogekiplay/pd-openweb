const { deferred }: import('../../../../scripts/spec-harness.ts').SpecHarness = require('../../../../scripts/spec-harness.ts');
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { readFileSync }: typeof import('node:fs') = require('node:fs');
const ts: typeof import('typescript') = require('typescript');
const source = ts.createSourceFile(
  'index.tsx',
  readFileSync(`${__dirname}/index.tsx`, 'utf8'),
  ts.ScriptTarget.Latest,
  true,
);
const component = source.statements.find(
  (statement): statement is import('typescript').ClassDeclaration =>
    ts.isClassDeclaration(statement) && statement.name?.text === 'MyProcess',
);
const method = component?.members.find(
  (member): member is import('typescript').PropertyDeclaration =>
    ts.isPropertyDeclaration(member) && member.name.getText(source) === 'handleAllRead',
);
assert.ok(method?.initializer);
const code = ts.transpileModule(`return ${method.initializer.getText(source)};`, {
  compilerOptions: { target: ts.ScriptTarget.ES2022 },
}).outputText;

async function run() {
  let requests = 0;
  let notifications = 0;
  const pendingCount = deferred<object>();
  let response = deferred<boolean>();
  const instanceVersion = {
    batch(args: unknown) {
      requests++;
      assert.deepEqual(args, { type: 5, processId: 'filter' });
      return response.promise;
    },
  };
  const state = { filter: { processId: 'filter' }, list: ['unread'], allReadLoading: false };
  const instance = {
    state,
    mounted: true,
    allReadRequest: undefined,
    setState: (change: Partial<typeof state>) => Object.assign(state, change),
    updateCountData: () => {},
  };
  const read = new Function('instanceVersion', 'getTodoCount', 'alert', '_l', code).call(
    instance,
    instanceVersion,
    () => pendingCount.promise,
    () => {
      notifications++;
    },
    (text: string) => text,
  ) as () => Promise<void>;
  const failed = read();
  assert.equal(state.allReadLoading, true);
  await read();
  assert.equal(requests, 1);
  response.resolve(false);
  await failed;
  assert.equal(state.allReadLoading, false);
  assert.deepEqual(state.list, ['unread']);
  response = deferred<boolean>();
  const rejected = read();
  response.reject(new Error('network'));
  await rejected;
  assert.equal(state.allReadLoading, false);
  response = deferred<boolean>();
  const retried = read();
  response.resolve(true);
  await retried;
  assert.equal(state.allReadLoading, false, 'An independent count request must not hold the batch loading state');
  assert.deepEqual(state.list, []);
  assert.equal(notifications, 1);
}
void run();
