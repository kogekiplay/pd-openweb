const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const {
  transformFileSync,
}: import('../../../../scripts/spec-harness').SpecHarness = require('../../../../scripts/spec-harness.ts');

const compiled = transformFileSync(`${__dirname}/index.tsx`);
assert.ok(compiled?.code);

test('task detail teardown leaves another owner’s click.task listener registered', () => {
  const classes = new Set<string>();
  const handlers = new Map<string, () => void>();
  const body = {
    on: (event: string, handler: () => void) => handlers.set(event, handler),
    off: (namespace: string) => {
      for (const event of handlers.keys()) {
        if (event === namespace || event.endsWith(namespace)) handlers.delete(event);
      }
    },
    click: () => handlers.get('click.task')?.(),
  };
  const jquery = (selector: string) => {
    if (selector === 'body') return body;
    assert.equal(selector, 'html');
    return { addClass: classes.add.bind(classes), removeClass: classes.delete.bind(classes) };
  };
  const mocks: Record<string, unknown> = {
    'react-redux': { connect: () => (component: unknown) => component },
    'src/router/withTitle': {},
    '../containers/taskDetail/taskDetail': {},
    './index.less': {},
  };
  const exports = {} as { default: new () => { componentDidMount(): void; componentWillUnmount(): void } };
  new Function('exports', 'require', '$', compiled.code!)(exports, (id: string) => mocks[id] || require(id), jquery);

  let calls = 0;
  body.on('click.task', () => calls++);
  const entrypoint = new exports.default();
  entrypoint.componentDidMount();
  assert.equal(classes.has('AppTaskDetail'), true);
  entrypoint.componentWillUnmount();
  assert.equal(classes.has('AppTaskDetail'), false);
  body.click();
  assert.equal(calls, 1);
});
