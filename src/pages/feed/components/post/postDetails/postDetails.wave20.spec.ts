const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { EventEmitter }: typeof import('node:events') = require('node:events');
const { test }: typeof import('node:test') = require('node:test');
const {
  transformFileSync,
}: import('../../../../../../scripts/spec-harness').SpecHarness = require('../../../../../../scripts/spec-harness.ts');

type Props = { postItem?: { postID: string }; onRemove?: (id: string) => void };
type Details = {
  props: Props;
  componentDidMount(): void;
  componentDidUpdate(prev: Props): void;
  componentWillUnmount(): void;
};
const compiled = transformFileSync(__filename.replace('.wave20.spec.ts', '.tsx'))?.code;
assert.ok(compiled);

function fixture() {
  const emitter = new EventEmitter();
  const location = { href: '/current' };
  const subscribers = new Set<() => void>();
  const stubs: Record<string, unknown> = {
    'ming-ui': { Icon: () => null },
    'src/redux/configureStore': {
      dispatch: () => {},
      subscribe(callback: () => void) {
        subscribers.add(callback);
        return () => subscribers.delete(callback);
      },
    },
    'src/utils/common': { emitter, pathCompletion: (url: string) => url },
    '../../../redux/postActions': { addSuccess: () => ({}) },
    '../post/postBody': () => null,
    '../post/postCard': () => null,
  };
  const exports = {} as { default: new (props: Props) => Details };
  new Function('require', 'exports', 'window', compiled!)(
    (id: string) => (id.endsWith('.css') ? {} : (stubs[id] ?? require(id))),
    exports,
    { location },
  );
  const event = 'POST_REMOVE_SUCCESS';
  const mount = (props: Props) => {
    const instance = new exports.default(props);
    instance.componentDidMount();
    return instance;
  };
  return { emitter, event, location, subscribers, mount, remove: (postId: string) => emitter.emit(event, { postId }) };
}

test('unmount cancels redirects, removes listeners and does not accumulate subscriptions on remount', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const f = fixture();
  const a = f.mount({ postItem: { postID: 'A' } });
  assert.equal(f.emitter.listenerCount(f.event), 1);
  f.remove('A');
  t.mock.timers.tick(1500);
  a.componentWillUnmount();
  assert.equal(f.emitter.listenerCount(f.event), 0);
  assert.equal(f.subscribers.size, 0);
  f.remove('A');
  t.mock.timers.tick(3000);
  assert.equal(f.location.href, '/current');

  const b = f.mount({ postItem: { postID: 'A' } });
  assert.equal(f.emitter.listenerCount(f.event), 1);
  f.remove('A');
  t.mock.timers.tick(3000);
  assert.equal(f.location.href, '/feed');
  b.componentWillUnmount();
  assert.equal(f.emitter.listenerCount(f.event), 0);
});

test('switching posts clears the old timer and delegates removal to the current onRemove', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const f = fixture();
  const instance = f.mount({ postItem: { postID: 'A' } });
  f.remove('A');
  const removed: string[] = [];
  const old = instance.props;
  instance.props = { postItem: { postID: 'B' }, onRemove: id => removed.push(id) };
  instance.componentDidUpdate(old);
  assert.equal(f.emitter.listenerCount(f.event), 1);
  f.remove('A');
  f.remove('B');
  t.mock.timers.tick(3000);
  assert.deepEqual(removed, ['B']);
  assert.equal(f.location.href, '/current');
  instance.componentWillUnmount();
});
