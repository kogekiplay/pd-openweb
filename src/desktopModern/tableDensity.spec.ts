const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { installRequireHook } = require('../../scripts/spec-harness.ts') as { installRequireHook: () => void };

installRequireHook();

interface TableDimensionAdapterLike {
  densityKey: string;
  resolveRowHeight: (baseRowHeight: number, rowHeightEnum?: number) => number;
  resolveHeadHeight?: (baseHeadHeight: number) => number;
}

const {
  DESKTOP_GRID_ROW_HEIGHTS,
  DESKTOP_GRID_HEAD_HEIGHTS,
  createDesktopTableDimensionAdapter,
} = require('./tableDensity.ts') as {
  DESKTOP_GRID_ROW_HEIGHTS: Readonly<Record<'compact' | 'default' | 'comfortable', number>>;
  DESKTOP_GRID_HEAD_HEIGHTS: Readonly<Record<'compact' | 'default' | 'comfortable', number>>;
  createDesktopTableDimensionAdapter: (density: 'compact' | 'default' | 'comfortable') => TableDimensionAdapterLike;
};

// 1. 常量与三档单行行高 / 表头行高精确映射
assert.deepEqual(DESKTOP_GRID_ROW_HEIGHTS, { compact: 32, default: 38, comfortable: 44 });
assert.deepEqual(DESKTOP_GRID_HEAD_HEIGHTS, { compact: 32, default: 36, comfortable: 40 });

const expected: Array<['compact' | 'default' | 'comfortable', number, number]> = [
  ['compact', 32, 32],
  ['default', 38, 36],
  ['comfortable', 44, 40],
];

for (const [density, expectedRow, expectedHead] of expected) {
  const adapter = createDesktopTableDimensionAdapter(density);
  assert.equal(adapter.densityKey, density);
  assert.equal(adapter.resolveRowHeight(34), expectedRow, `${density} 单行默认 34 -> ${expectedRow}`);
  assert.equal(adapter.resolveRowHeight(34, 0), expectedRow, `${density} 单行 enum=0 34 -> ${expectedRow}`);
  assert.equal(adapter.resolveHeadHeight?.(34), expectedHead, `${density} 表头 34 -> ${expectedHead}`);

  // 2. 多行模式（62 / 88 / 142 或 rowHeightEnum > 0）与自定义高度一律原样保留
  for (const multiHeight of [62, 88, 142, 48, 120]) {
    assert.equal(adapter.resolveRowHeight(multiHeight), multiHeight, `${density} 不得改写高度 ${multiHeight}`);
  }
  for (const multiEnum of [1, 2, 3]) {
    assert.equal(adapter.resolveRowHeight(34, multiEnum), 34, `${density} rowHeightEnum=${multiEnum} 必须保留原值`);
  }
  for (const customHead of [44, 56, 68]) {
    assert.equal(adapter.resolveHeadHeight?.(customHead), customHead, `${density} 自定义表头 ${customHead} 必须保留`);
  }

  // 3. 同档位返回冻结单例同一引用（===），防止 WorksheetTable 无关重渲染
  assert.equal(createDesktopTableDimensionAdapter(density), adapter);
  assert.equal(Object.isFrozen(adapter), true);
}

assert.notEqual(createDesktopTableDimensionAdapter('compact'), createDesktopTableDimensionAdapter('default'));
assert.notEqual(createDesktopTableDimensionAdapter('default'), createDesktopTableDimensionAdapter('comfortable'));

console.log('desktopModern/tableDensity.spec: 三档网格行高/表头映射、多行原样保留与冻结单例引用断言全部通过');
