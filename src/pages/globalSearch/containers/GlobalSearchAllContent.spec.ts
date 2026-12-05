const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { transformFileSync }: import('../../../../scripts/spec-harness.ts').SpecHarness = require('../../../../scripts/spec-harness.ts');
const code = transformFileSync(`${__dirname}/GlobalSearchAllContent.tsx`)?.code;
const guards = transformFileSync(`${__dirname}/../utils.ts`)?.code;
assert.ok(code && guards);

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

const flush = () => new Promise<void>(resolve => setImmediate(resolve));

test('invalidates the A request as soon as AB arrives, before the AB debounce fires', async () => {
  const { RequestSequenceGuard } = (() => {
    const module = { exports: {} };
    new Function('exports', 'require', guards!)(module.exports, () => ({}));
    return module.exports;
  })() as { RequestSequenceGuard: unknown };
  let debounce: (() => void) | undefined;
  const queries: (ReturnType<typeof deferred<string[]>> & { aborted: boolean })[] = [];
  class Component {
    state: Record<string, unknown> = {};
    props: { searchKeyword: string };
    constructor(props: { searchKeyword: string }) { this.props = props; }
    setState(value: object, callback?: () => void) {
      this.state = { ...this.state, ...value };
      callback?.();
    }
  }
  const module = { exports: {} };
  new Function('exports', 'require', code!)(module.exports, (request: string) => {
    if (request === 'react') return { Component };
    if (request === 'lodash') return {
      ...require('lodash'),
      debounce(callback: (keyword: string) => void) {
        const wrapper = (keyword: string) => { debounce = () => callback(keyword); };
        return Object.assign(wrapper, { cancel: () => { debounce = undefined; } });
      },
    };
    if (request === 'react-redux') return { shallowEqual: require('react-redux').shallowEqual };
    if (request === '../utils') return { getCurrentProjectId: () => 'project', RequestSequenceGuard };
    if (request === 'src/api/smartSearch') return {
      searchByTypes() {
        const query = { ...deferred<string[]>(), aborted: false };
        queries.push(query);
        return Object.assign(query.promise, { abort: () => { query.aborted = true; } });
      },
    };
    return {};
  });
  type Content = Component & {
    getFilterCount: () => void;
    getAppData: () => Promise<void>;
    getAllAddressbookByKeywords: () => void;
    componentDidMount: () => void;
    componentDidUpdate: (prior: Component['props']) => void;
    componentWillUnmount: () => void;
  };
  const Content = (module.exports as { default: new (props: Component['props']) => Content }).default;
  const instance = new Content({ searchKeyword: 'A' });
  instance.getFilterCount = () => {};
  instance.getAppData = async () => {};
  instance.getAllAddressbookByKeywords = () => {};
  instance.componentDidMount();
  debounce!();
  assert.equal(queries.length, 1);
  const prior = instance.props;
  instance.props = { searchKeyword: 'AB' };
  instance.componentDidUpdate(prior);
  assert.equal(queries[0]!.aborted, true);
  queries[0]!.resolve(['old']);
  await flush();
  assert.equal(queries.length, 1);
  assert.equal(instance.state.result, false);
  assert.equal(instance.state.leftLoading, true);
  debounce!();
  queries[1]!.resolve(['current']);
  await flush();
  assert.deepEqual(instance.state.result, ['current']);
  instance.componentWillUnmount();
});
