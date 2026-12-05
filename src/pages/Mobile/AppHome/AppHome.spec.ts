import type { SpecHarness } from '../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const harness: SpecHarness = require('../../../../scripts/spec-harness.ts');

async function main() {
  const code = harness.transformFileSync(path.join(__dirname, 'index.tsx'))?.code;
  assert.ok(code);
  const module = { exports: {} };
  const removeEvents: string[] = [];
  const scrollPositions: number[] = [];
  const mocks: Record<string, unknown> = {
    'react-redux': { connect: () => (component: unknown) => component },
    './components/ApplicationItem': () => null,
    'src/utils/retryableComponent': () => () => null,
  };
  const globals = {
    localStorage: {}, document: { documentElement: { clientWidth: 400 } },
    window: { removeEventListener: (event: string) => removeEvents.push(event) },
    $: () => ({ removeClass() {} }),
  };
  new Function('module', 'exports', 'require', ...Object.keys(globals), code)(
    module, module.exports,
    (name: string) => name in mocks ? mocks[name] : /^(?:src\/|mobile\/|ming-ui|\.)/.test(name) ? {} : require(name),
    ...Object.values(globals),
  );
  type SearchItem = { id: string; name: string };
  const { default: AppHome } = module.exports as {
    default: new (props: object) => {
      state: { searchResult: SearchItem[] };
      handleScroll: (event: { currentTarget: { scrollTop: number } | null }) => void;
      componentWillUnmount: () => void;
      renderSearchResult: () => {
        props: { children: { props: { children: { key: string }[] } } };
      };
    };
  };
  const home = new AppHome({ updateAppHomeScrollY: (value: number) => scrollPositions.push(value) });
  const event = { currentTarget: { scrollTop: 125 } as { scrollTop: number } | null };
  home.handleScroll(event);
  event.currentTarget = null;
  await new Promise(resolve => setTimeout(resolve, 330));
  assert.deepEqual(scrollPositions, [125]);
  home.handleScroll({ currentTarget: { scrollTop: 450 } });
  home.componentWillUnmount();
  await new Promise(resolve => setTimeout(resolve, 330));
  assert.deepEqual(scrollPositions, [125]);
  assert.deepEqual(removeEvents, ['popstate']);

  home.state.searchResult = [{ id: 'application-A', name: 'A' }, { id: 'application-B', name: 'B' }];
  const keys = () => home.renderSearchResult().props.children.props.children.map(item => item.key);
  assert.deepEqual(keys(), ['application-A', 'application-B']);
  home.state.searchResult.reverse();
  assert.deepEqual(keys(), ['application-B', 'application-A']);
}

main().catch(error => { console.error(error); process.exitCode = 1; });
