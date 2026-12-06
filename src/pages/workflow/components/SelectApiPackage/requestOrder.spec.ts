import type { Deferred } from '../../../../../scripts/spec-fixtures/deferred';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const { transformSync } = require('@babel/core');
const { deferred }: { deferred: <T>() => Deferred<T> } = require('../../../../../scripts/spec-fixtures/deferred.ts');

const filename = join(__dirname, 'index.tsx');
const { code } = transformSync(readFileSync(filename, 'utf8'), {
  filename,
  babelrc: false,
  configFile: false,
  presets: ['@babel/preset-typescript', ['@babel/preset-react', { development: false }]],
  plugins: ['@babel/plugin-transform-modules-commonjs'],
})!;

test('only the latest search can write the list and unmount cancels queued work', async t => {
  type Package = { name: string };
  const requests = new Map<string, Deferred<Package[]>>();
  const writes: string[][] = [];
  let list: Package[] | null = [{ name: 'initial' }];
  let stateIndex = 0;
  let cleanup: (() => void) | undefined;
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'] });
  const react = {
    useState(initial: unknown) {
      if (stateIndex++ !== 0) return [initial, () => {}];
      return [
        list,
        (update: Package[] | ((previous: Package[] | null) => Package[])) => {
          list = typeof update === 'function' ? update(list) : update;
          writes.push(list.map(item => item.name));
        },
      ];
    },
    useEffect(effect: () => (() => void) | undefined) {
      cleanup = effect();
    },
    useRef: (current: number) => ({ current }),
    useCallback: (callback: unknown) => callback,
    useMemo: (factory: () => unknown) => factory(),
  };
  let onChange: (event: { target: { value: string } }) => void = () => assert.fail('search input missing');
  const jsx = (tag: unknown, props: { onChange: typeof onChange }) => {
    if (tag === 'input') onChange = props.onChange;
  };
  const localRequire = (id: string) => {
    if (id === 'react') return react;
    if (id === 'react/jsx-runtime') return { jsx, jsxs: jsx };
    if (id === 'lodash') return require(id);
    if (id === '../../api/packageVersion')
      return {
        getList: ({ keyword }: { keyword: string }) => {
          const response = deferred<Package[]>();
          requests.set(keyword, response);
          return response.promise;
        },
      };
    return {};
  };
  const sourceExports = {} as { default: (props: object) => void };
  new Function('require', 'exports', '_l', code!)(localRequire, sourceExports, (text: string) => text);
  sourceExports.default({ visible: true, allowAdd: false });
  const search = (value: string) => {
    onChange({ target: { value } });
    t.mock.timers.tick(500);
  };
  const respond = async (keyword: string) => {
    const request = requests.get(keyword)!;
    request.resolve([{ name: keyword }]);
    await request.promise;
  };
  search('A');
  search('B');
  await respond('B');
  await respond('A');
  assert.deepEqual(writes, [['B']]);

  search('in flight');
  onChange({ target: { value: 'still queued' } });
  cleanup?.();
  t.mock.timers.tick(500);
  await respond('in flight');
  assert.equal(requests.has('still queued'), false);
  assert.deepEqual(writes, [['B']]);
});
