const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const { transformFileSync } = require('../../../../scripts/spec-harness.ts');

const numberChartPath = path.join(__dirname, 'NumberChart.tsx');
const numberChartSource = fs.readFileSync(numberChartPath, 'utf8');

const mod: { exports: Record<string, unknown> } = { exports: {} };
const transformed = transformFileSync(numberChartPath, {
  plugins: ['@babel/plugin-transform-modules-commonjs'],
});
assert.ok(transformed && typeof transformed.code === 'string');

const capturedWrapClasses: string[] = [];

const styledProxy = new Proxy(() => {}, {
  get: (_target, tag) => {
    return () => {
      const Comp = (props: Record<string, unknown>) => ({ $$type: String(tag), props });
      return Comp;
    };
  },
});

const localRequire = (req: string): unknown => {
  if (req === 'lodash') return require('lodash');
  if (req === 'classnames') return require('classnames');
  if (req === 'react' || req === 'react/jsx-runtime') return require(req);
  if (req === 'styled-components') return { __esModule: true, default: styledProxy };
  if (req === 'src/common/theme/chartTheme') {
    return {
      isChartDarkMode: () => false,
      resolveChartThemeTokens: () => ({
        textPrimary: 'var(--color-text-primary)',
        textSecondary: 'var(--color-text-secondary)',
        fontFamily: 'inherit',
      }),
      subscribeChartThemeChange: () => () => {},
    };
  }
  if (req === 'src/utils/common') {
    return { browserIsMobile: () => false };
  }
  if (req === 'src/utils/control') {
    return { toFixed: (n: number) => String(n) };
  }
  if (req === '../common/controlUtils') {
    return { isFormatNumber: () => false, isTimeControl: () => false };
  }
  if (req === '../common/timeUtils') {
    return { formatContrastTypes: () => [] };
  }
  if (req === '../enum') {
    return {
      defaultNumberChartStyle: {
        titleColor: 'var(--color-text-primary)',
        fontColor: 'var(--color-text-primary)',
        iconColor: 'var(--color-primary)',
        textAlign: 'center',
        fontSize: 28,
      },
      sizeTypes: [{ value: 28, titleValue: 15 }],
    };
  }
  if (req === './common') {
    return {
      formatrChartValue: (v: unknown) => String(v ?? 0),
      getStyleColor: () => 'var(--color-text-primary)',
    };
  }
  return new Proxy(
    {},
    {
      get: (_target, prop) => {
        if (prop === '__esModule') return true;
        if (prop === 'default') return () => null;
        return () => ({});
      },
    },
  );
};

// eslint-disable-next-line no-new-func
new Function('module', 'exports', 'require', '_l', transformed.code)(
  mod,
  mod.exports,
  localRequire,
  (text: string) => text,
);

const isNumberChartMultiRow = mod.exports['isNumberChartMultiRow'] as (args: {
  oneNumber: boolean;
  count: number;
  columnCount: number;
}) => boolean;
const NumberChart = mod.exports['default'] as new (props: Record<string, unknown>) => {
  render: () => { props: { className?: string } };
};

// 1. 纯函数多行判定覆盖典型单行、多行、单数字与空数据边界
assert.equal(
  isNumberChartMultiRow({ oneNumber: false, count: 6, columnCount: 4 }),
  true,
  '6 项按 4 列排布应判定为多行（2 行）',
);
assert.equal(
  isNumberChartMultiRow({ oneNumber: false, count: 5, columnCount: 4 }),
  true,
  '4 项 + 总计按 4 列排布应判定为多行',
);
assert.equal(
  isNumberChartMultiRow({ oneNumber: false, count: 4, columnCount: 4 }),
  false,
  '4 项按 4 列排布刚好单行',
);
assert.equal(
  isNumberChartMultiRow({ oneNumber: false, count: 3, columnCount: 3 }),
  false,
  '3 项单行卡片不应挂载 multiRow',
);
assert.equal(
  isNumberChartMultiRow({ oneNumber: true, count: 2, columnCount: 1 }),
  false,
  'oneNumber 单数字大卡绝不应判定为多行',
);
assert.equal(
  isNumberChartMultiRow({ oneNumber: false, count: 0, columnCount: 0 }),
  false,
  '空数据（0 项）不应判定为多行',
);

// 2. 实际组件 render()：6 项 4 列挂载 multiRow，3 项 4 列与 oneNumber 不挂载 multiRow
function renderWrapClassName(itemCount: number, opts: { oneNumber?: boolean; columnCount?: number } = {}): string {
  const { oneNumber = false, columnCount = 4 } = opts;
  const instance = new NumberChart({
    isThumbnail: true,
    reportData: {
      name: '编码规则 · 适用对象',
      xaxes: oneNumber ? {} : { controlId: 'x-1', controlType: 9 },
      map: oneNumber
        ? [{ c_id: 'y-1', value: [{ v: 42 }] }]
        : [
            {
              c_id: 'y-1',
              value: Array.from({ length: itemCount }, (_, idx) => ({
                originalX: `id-${idx}`,
                x: `项 ${idx + 1}`,
                v: idx + 1,
              })),
            },
          ],
      yaxisList: [{ controlId: 'y-1', controlName: '数量', emptyShowType: 1 }],
      displaySetup: { showTitle: true, showTotal: false, colorRules: [] },
      summary: { sum: 0, name: '总计' },
      filter: { rangeType: 0 },
      style: { numberChartStyle: { columnCount, allowScroll: false } },
    },
  });
  const tree = instance.render();
  const cls = String(tree?.props?.className ?? '');
  capturedWrapClasses.push(cls);
  return cls;
}

const sixItemClass = renderWrapClassName(6, { columnCount: 4 });
assert.match(sixItemClass, /\bverticalAlign-center\b/);
assert.match(sixItemClass, /\bmultiRow\b/, '6 项 4 列应为 Wrap 挂载 multiRow 类名');

const threeItemClass = renderWrapClassName(3, { columnCount: 4 });
assert.match(threeItemClass, /\bverticalAlign-center\b/);
assert.doesNotMatch(threeItemClass, /\bmultiRow\b/, '3 项 4 列单行卡片不应挂载 multiRow');

const oneNumberClass = renderWrapClassName(1, { oneNumber: true, columnCount: 1 });
assert.doesNotMatch(oneNumberClass, /\bmultiRow\b/, 'oneNumber 单数字模式不应挂载 multiRow');
assert.equal(capturedWrapClasses.length, 3);

// 3. CSS 安全居中与 Chrome 103 兼容契约：无 overflow-y: hidden 死切、无 safe center、无裸 color-mix()
const extractBlock = (src: string, anchor: RegExp, label: string): string => {
  const m = anchor.exec(src);
  assert.ok(m, `缺少样式块：${label}`);
  const openIdx = src.indexOf('{', m.index);
  assert.ok(openIdx >= 0, `样式块缺少左大括号：${label}`);
  let depth = 0;
  for (let i = openIdx; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}') {
      depth--;
      if (depth === 0) return src.slice(openIdx + 1, i);
    }
  }
  throw new Error(`样式块未闭合：${label}`);
};

const centerBlock = extractBlock(numberChartSource, /&\.verticalAlign-center\s*\{/, '&.verticalAlign-center');
assert.match(centerBlock, /align-items:\s*flex-start;/, 'verticalAlign-center 必须使用 align-items: flex-start');
assert.match(centerBlock, /overflow-y:\s*auto;/, 'verticalAlign-center 溢出时必须允许纵向滚动');
assert.match(centerBlock, /overflow-x:\s*hidden;/, 'verticalAlign-center 必须保持横向防溢出');
assert.doesNotMatch(centerBlock, /overflow-y:\s*hidden/, 'verticalAlign-center 禁止使用 overflow-y: hidden 死切内容');
assert.doesNotMatch(centerBlock, /safe\s+center/i, '禁止使用 Chrome 103 不兼容的 safe center');
assert.match(centerBlock, />\s*\.ant-row\s*\{[\s\S]*width:\s*100%;[\s\S]*margin:\s*auto\s+0;/, 'verticalAlign-center 必须通过 > .ant-row { margin: auto 0; } 实现安全居中');

const topBlock = extractBlock(numberChartSource, /&\.verticalAlign-top\s*\{/, '&.verticalAlign-top');
assert.match(topBlock, />\s*\.ant-row\s*\{[\s\S]*width:\s*100%;/, 'verticalAlign-top 必须保持 > .ant-row 宽度 100%');

const multiRowBlock = extractBlock(numberChartSource, /&\.multiRow\s*\{/, '&.multiRow');
assert.match(multiRowBlock, /\.wrap-center\s*\{[\s\S]*padding:\s*var\(--space-2\)\s+var\(--space-2\);/);
assert.match(multiRowBlock, /\.wrap-left\s*\{[\s\S]*padding:\s*var\(--space-3\)\s+var\(--space-6\);/);
assert.doesNotMatch(multiRowBlock, /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/, 'multiRow 样式禁止引入硬编码色值');

assert.doesNotMatch(numberChartSource, /color-mix\s*\(/i, 'NumberChart.tsx 禁止包含裸 color-mix()');

console.log('NumberChart layout & safe-centering spec passed');
