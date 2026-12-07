import type { SpecHarness } from '../../../../../scripts/spec-harness';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { transformFileSync, deferred }: SpecHarness = require('../../../../../scripts/spec-harness.ts');

const compiled = transformFileSync(path.join(__dirname, 'index.tsx'));
assert.ok(compiled?.code);
const compiledModule = { exports: {} };
const load = new Function('require', 'module', 'exports', compiled.code);
function loadComponent<T>(stubs: Record<string, unknown>): T {
  load(
    (request: string): unknown => {
      if (Object.hasOwn(stubs, request)) return stubs[request];
      if (/\.(css|less)$/.test(request)) return {};
      return require(request);
    },
    compiledModule,
    compiledModule.exports,
  );
  return compiledModule.exports as T;
}

type Job = { jobId: string; jobName: string };
type Query = { projectId: string; keywords?: string; pageIndex: number };
type SelectJob = {
  state: { keywords?: string; jobList: Job[]; isLoading: boolean };
  componentDidMount(): void;
  handleSearch(): void;
  onScrollEnd(): void;
};
const request = () => deferred<{ list: Job[] }>();
const requests: { query: Query; pending: ReturnType<typeof request> }[] = [];
const { default: SelectJob } = loadComponent<{ default: new (props: object) => SelectJob }>({
  'antd-mobile': {},
  'ming-ui': {},
  'src/api/job.js': {
    getJobs(query: Query) {
      const pending = request();
      requests.push({ query, pending });
      return pending.promise;
    },
  },
});
const tick = () => new Promise<void>((resolve) => setImmediate(resolve));
const jobs = (name: string, count = 1) => ({
  list: Array.from({ length: count }, (_, i) => ({ jobId: name + i, jobName: name })),
});

async function main() {
  const component = new SelectJob({ projectId: 'project' });
  Object.assign(component, {
    setState(patch: Record<string, unknown>, done?: () => void) {
      Object.assign(component.state, patch);
      done?.();
    },
  });
  component.componentDidMount();
  requests[0]!.pending.resolve(jobs('first', 20));
  await tick();
  // A second scroll callback can run before React commits the first loading update.
  const queued: Record<string, unknown>[] = [];
  const { setState } = component as SelectJob & { setState(patch: Record<string, unknown>): void };
  Object.assign(component, { setState: (patch: Record<string, unknown>) => queued.push(patch) });
  component.onScrollEnd();
  component.onScrollEnd();
  Object.assign(component, { setState });
  for (const patch of queued) setState(patch);
  assert.equal(requests.length, 2);
  assert.equal(requests[1]!.query.pageIndex, 2);

  component.state.keywords = 'new';
  component.handleSearch();
  assert.deepEqual(requests[2]!.query, { projectId: 'project', keywords: 'new', pageIndex: 1, pageSize: 20 });
  requests[2]!.pending.resolve(jobs('new'));
  await tick();
  requests[1]!.pending.resolve(jobs('late'));
  await tick();
  assert.deepEqual(
    component.state.jobList.map((item) => item.jobName),
    ['new'],
  );

  component.state.keywords = 'retry';
  component.handleSearch();
  requests[3]!.pending.resolve(jobs('retry', 20));
  await tick();
  component.onScrollEnd();
  requests[4]!.pending.reject(new Error('page unavailable'));
  await tick();
  assert.equal(component.state.isLoading, false);
  assert.equal(component.state.jobList.length, 20);
  component.onScrollEnd();
  assert.deepEqual(requests[5]!.query, requests[4]!.query);
  requests[5]!.pending.resolve(jobs('last'));
  await tick();
  assert.equal(component.state.jobList.at(-1)?.jobName, 'last');
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
