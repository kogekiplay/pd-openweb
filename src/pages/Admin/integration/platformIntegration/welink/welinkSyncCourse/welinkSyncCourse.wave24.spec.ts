import type { SpecHarness } from '../../../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { deferred, transformFileSync }: SpecHarness = require('../../../../../../../scripts/spec-harness.ts');
const code = transformFileSync(`${__dirname}/welinkSyncCourse.tsx`)?.code;
assert.ok(code);

function load<T>(stubs: Record<string, unknown>): T {
  const target = { exports: {} };
  new Function('require', 'module', 'exports', '_l', code!)(
    (request: string) => (Object.hasOwn(stubs, request) ? stubs[request] : require(request)),
    target,
    target.exports,
    (text: string) => text,
  );
  return (target.exports as { default: T }).default;
}

type Props = { match: { params: { projectId?: string } } };
type State = { loading: boolean; homeUrl: string };
type Instance = { state: State; componentDidMount(): void };
const tick = () => new Promise<void>(resolve => setImmediate(resolve));

test('missing project, rejected request, and successful request all end loading', async () => {
  const calls: ReturnType<typeof deferred<string>>[] = [];
  const images = Object.fromEntries(Array.from({ length: 7 }, (_, i) => ['./img/' + (i + 1) + '.png', '']));
  const Course = load<new (props: Props) => Instance>({
    ...images,
    'src/utils/copyToClipboard': {},
    'pages/PageHeader/util.js': {},
    'ming-ui': {},
    './style.less': {},
    'src/api/workWeiXin': {
      getWelinkSsoUrlInfo({ projectId }: { projectId: string }) {
        assert.equal(projectId, 'P');
        const response = deferred<string>();
        calls.push(response);
        return response.promise;
      },
    },
  });
  const mount = (projectId?: string) => {
    const course = new Course({ match: { params: projectId ? { projectId } : {} } });
    Object.assign(course, {
      setState(state: Partial<State>) {
        Object.assign(course.state, state);
      },
    });
    assert.equal(course.state.loading, true);
    course.componentDidMount();
    return course;
  };
  const missing = mount();
  assert.equal(calls.length, 0);
  assert.deepEqual(missing.state, { loading: false, homeUrl: '' });

  const failed = mount('P');
  calls[0]!.reject(new Error('offline'));
  await tick();
  assert.deepEqual(failed.state, { loading: false, homeUrl: '' });

  const success = mount('P');
  calls[1]!.resolve('https://fixture.example/welink');
  await tick();
  assert.deepEqual(success.state, { loading: false, homeUrl: 'https://fixture.example/welink' });
});
