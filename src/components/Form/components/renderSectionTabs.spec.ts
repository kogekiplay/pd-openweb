import type { ReactElement, ReactNode } from 'react';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { Children }: typeof import('react') = require('react');
const { transformFileSync }: import('../../../../scripts/spec-harness').SpecHarness =
  require('../../../../scripts/spec-harness.ts');

type Element = ReactElement<Record<string, unknown>>;

test('fixed sidebars retain icon placement and only change selection when a different tab is clicked', () => {
  const code = transformFileSync(`${__dirname}/renderSectionTabs.tsx`)?.code;
  assert.ok(code);
  const module = { exports: {} };
  const styles: Array<(props: { isFixedRight: boolean }) => string> = [];
  const localImports: Record<string, unknown> = {
    'styled-components': {
      div: () => 'div',
      span: (_strings: TemplateStringsArray, style: (props: { isFixedRight: boolean }) => string) => {
        styles.push(style);
        return 'span';
      },
    },
    'ming-ui': { Icon: 'i', SvgIcon: 'svg' },
    'ming-ui/antd-components': { Tooltip: 'tooltip' },
    'src/utils/controlCommon': { getTitleStyle: () => '' },
    'src/utils/subListStoreTypes': { isRelateRecordTableStore: () => false },
  };
  new Function('module', 'exports', 'require', code)(module, module.exports, (name: string) => {
    assert.notEqual(name, 'motion/react');
    return localImports[name] ?? require(name);
  });
  const controls = [
    { controlId: 'children', controlName: 'Children', type: 34, iconUrl: '/icon.svg', value: 2, advancedSetting: {} },
    { controlId: 'details', controlName: 'Details', type: 52, advancedSetting: {} },
  ];
  const { renderTabs } = module.exports as {
    renderTabs: (props: {
      controls: typeof controls;
      activeControlId: string;
      widgetStyle: { tabposition: string };
      isFixedLeft: boolean;
      showTip: boolean;
      onClick: (id: string, control: (typeof controls)[number]) => void;
    }) => Element;
  };
  const clicks: unknown[][] = [];
  for (const tabposition of ['3', '4']) {
    const isFixedLeft = tabposition === '3';
    const result = renderTabs({
      controls,
      activeControlId: 'children',
      widgetStyle: { tabposition },
      isFixedLeft,
      showTip: !isFixedLeft,
      onClick: (...args) => clicks.push(args),
    });
    const [first, second] = Children.toArray(result.props['children'] as ReactNode) as Element[];
    assert.ok(first && second);
    assert.equal(first.props['title'], isFixedLeft ? '' : 'Children');
    const active = first.props['children'] as Element;
    const inactive = second.props['children'] as Element;
    assert.match(String(active.props['className']), /\bactive\b/);
    const [icon, , count] = active.props['children'] as [Element, Element, Element];
    assert.equal(icon.props['isFixedRight'], !isFixedLeft);
    assert.equal((icon.props['children'] as Element).props['fill'], 'var(--color-primary)');
    assert.equal(count.props['children'], isFixedLeft ? 2 : '（2）');
    (active.props['onClick'] as () => void)();
    (inactive.props['onClick'] as () => void)();
  }
  assert.deepEqual(clicks, [['details', controls[1]], ['details', controls[1]]]);
  assert.match(styles[0]?.({ isFixedRight: false }) ?? '', /margin-right: 10px/);
  assert.match(styles[0]?.({ isFixedRight: true }) ?? '', /margin-left: 10px/);
});
