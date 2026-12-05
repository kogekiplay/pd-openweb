import type { SpecHarness } from '../../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const React: typeof import('react') = require('react');
const { renderToString }: typeof import('react-dom/server') = require('react-dom/server');
const harness: SpecHarness = require('../../../../../../scripts/spec-harness.ts');

async function main() {
  const code = harness.transformFileSync(path.join(__dirname, 'WorksheetRecordLogSubList.tsx'), {
    plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'],
  })?.code;
  assert.ok(code);
  let mobile = true;
  let visible = false;
  let tableLoads = 0;
  let hook = 0;
  let summary = { add: [], update: [], remove: [] };
  const react = {
    ...React,
    useState: () => hook++ === 0 ? [visible, (value: boolean) => { visible = value; }] : [summary, (value: typeof summary) => { summary = value; }],
    useEffect: (effect: () => void) => effect(),
  };
  const module = { exports: {} };
  const dialog = ({ children }: { children: import('react').ReactNode }) => React.createElement('section', null, children);
  const mocks: Record<string, unknown> = {
    react,
    'ming-ui': { Dialog: dialog, LoadDiv: () => React.createElement('div', { 'data-loading': true }) },
    'src/utils/common': { browserIsMobile: () => mobile },
    '../WorksheetRecordLogValue.less': {},
  };
  new Function('module', 'exports', 'require', 'safeParse', '_l', code)(
    module, module.exports,
    (name: string) => {
      if (name === './WorksheetRecordLogSubTable') {
        tableLoads++;
        return () => React.createElement('table', { 'data-details': true });
      }
      return name in mocks ? mocks[name] : require(name);
    },
    JSON.parse,
    (text: string, count?: number) => text.replace('%0', String(count)),
  );
  const { default: SubList } = module.exports as {
    default: (props: object) => import('react').ReactElement<{
      children: [unknown, import('react').ReactElement<{ onClick: () => void }>, unknown];
    }>;
  };
  const render = () => {
    hook = 0;
    return SubList({ prop: { editType: 1, newValue: '["new","updated"]', oldValue: '["old","updated"]', name: 'Details' } });
  };
  render();
  const phone = render();
  const html = renderToString(phone);
  assert.match(html, /新增了1条/);
  assert.match(html, /更新了1条/);
  assert.match(html, /移除了1条/);
  assert.match(html, /hideEle/);
  phone.props.children[1].props.onClick();
  assert.doesNotMatch(renderToString(render()), /data-loading|data-details/);
  assert.equal(tableLoads, 0);

  mobile = false;
  visible = false;
  const desktop = render();
  assert.doesNotMatch(renderToString(desktop), /data-loading|data-details/);
  assert.equal(tableLoads, 0);
  desktop.props.children[1].props.onClick();
  assert.match(renderToString(render()), /data-loading/);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(tableLoads, 1);
  assert.match(renderToString(render()), /data-details/);
}

main().catch(error => { console.error(error); process.exitCode = 1; });
