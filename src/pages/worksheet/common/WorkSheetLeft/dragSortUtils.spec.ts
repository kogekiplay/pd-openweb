import type {
  ClosestCapableNode,
  DragNavItem,
  DropPosition,
  ResolveDropPositionInput,
} from './dragSortUtils.ts';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { installRequireHook } = require('../../../../../scripts/spec-harness.ts') as {
  installRequireHook: () => void;
};

installRequireHook();

const {
  canDropOnTailZone,
  extractSortWorkSheetIds,
  reorderNavTree,
  resolveDropPosition,
  shouldToggleGroupOnClick,
} = require('./dragSortUtils.ts') as {
  canDropOnTailZone: (
    current: DragNavItem | null | undefined,
    lastItem: DragNavItem | null | undefined,
    acceptLayer: 0 | 1,
    parentId?: string,
  ) => boolean;
  extractSortWorkSheetIds: (
    groups: DragNavItem[],
    parentId: string | undefined,
    layerIndex: number,
    currentPcNaviStyle: number,
  ) => string[];
  reorderNavTree: <T extends DragNavItem>(
    groups: T[],
    dragData: DragNavItem,
    targetData: DragNavItem,
    position: DropPosition,
  ) => T[];
  resolveDropPosition: (input: ResolveDropPositionInput) => DropPosition | null;
  shouldToggleGroupOnClick: (
    target: EventTarget | ClosestCapableNode | null | undefined,
    container?: { contains?: (node: unknown) => boolean } | null,
  ) => boolean;
};

interface MockElement extends ClosestCapableNode {
  classes: Set<string>;
  parentElement: MockElement | null;
  closest: (selector: string) => MockElement | null;
}

function makeElement(classes: string[], parent: MockElement | null = null): MockElement {
  const el: MockElement = {
    classes: new Set(classes),
    parentElement: parent,
    closest(selector: string) {
      const wanted = selector
        .split(',')
        .map(part => part.trim())
        .filter(Boolean)
        .map(part => (part.startsWith('.') ? part.slice(1) : part));
      let cur: MockElement | null = el;
      while (cur) {
        if (wanted.some(cls => cur!.classes.has(cls))) {
          return cur;
        }
        cur = cur.parentElement;
      }
      return null;
    },
  };
  return el;
}

// 1. 点击折叠判定（含 SVG 子节点、文本节点、操作区与 Portal 弹层隔离）
{
  const appGroup = makeElement(['appGroup']);
  const nameWrap = makeElement(['nameWrap'], appGroup);
  const titleTextNode: ClosestCapableNode = { parentElement: nameWrap };
  const arrowIcon = makeElement(['pd-lucide-icon', 'arrowIcon'], appGroup);
  const arrowSvg = makeElement([], arrowIcon);
  const arrowPath = makeElement([], arrowSvg);
  const moreWrap = makeElement(['moreWrap'], appGroup);
  const moreIcon = makeElement(['moreIcon'], moreWrap);
  const moreSvg = makeElement([], moreIcon);
  const editInput = makeElement(['editInput'], nameWrap);
  const visibilityIcon = makeElement(['visibilityIcon'], nameWrap);
  const visibilitySvg = makeElement([], visibilityIcon);
  const portalMenu = makeElement(['worksheetItemOperate']);
  const portalMenuItem = makeElement(['MenuItem'], portalMenu);

  const container = {
    contains(node: unknown) {
      let cur = node as ClosestCapableNode | null | undefined;
      while (cur) {
        if (cur === appGroup) return true;
        cur = cur.parentElement;
      }
      return false;
    },
  };

  assert.equal(shouldToggleGroupOnClick(appGroup, container), true, '点击分组行空白应展开/收起');
  assert.equal(shouldToggleGroupOnClick(nameWrap, container), true, '点击分组标题容器应展开/收起');
  assert.equal(shouldToggleGroupOnClick(titleTextNode, container), true, '点击文本子节点应展开/收起');
  assert.equal(shouldToggleGroupOnClick(arrowIcon, container), true, '点击箭头 <i> 应展开/收起');
  assert.equal(shouldToggleGroupOnClick(arrowSvg, container), true, '点击箭头内部 <svg> 应展开/收起');
  assert.equal(shouldToggleGroupOnClick(arrowPath, container), true, '点击箭头内部 <path> 应展开/收起');

  assert.equal(shouldToggleGroupOnClick(moreWrap, container), false, '点击 ... 按钮不应折叠分组');
  assert.equal(shouldToggleGroupOnClick(moreIcon, container), false, '点击 ... 图标不应折叠分组');
  assert.equal(shouldToggleGroupOnClick(moreSvg, container), false, '点击 ... 内部 SVG 不应折叠分组');
  assert.equal(shouldToggleGroupOnClick(editInput, container), false, '点击重命名输入框不应折叠分组');
  assert.equal(shouldToggleGroupOnClick(visibilityIcon, container), false, '点击隐藏状态图标不应折叠分组');
  assert.equal(shouldToggleGroupOnClick(visibilitySvg, container), false, '点击隐藏图标 SVG 不应折叠分组');
  assert.equal(shouldToggleGroupOnClick(portalMenuItem, container), false, '点击 Portal 下拉菜单项不应折叠分组');
  assert.equal(shouldToggleGroupOnClick(portalMenuItem), false, '无 container 时菜单类也应被过滤');
  assert.equal(shouldToggleGroupOnClick(null, container), false);
}

const rowRect = { top: 100, bottom: 140, left: 0, right: 240 };

// 2. 一级分组对称上下 50% 命中 + 邻位无意义原地落位抑制
{
  const g0: DragNavItem = { workSheetId: 'g0', layerIndex: 0, index: 0, type: 2 };
  const g1: DragNavItem = { workSheetId: 'g1', layerIndex: 0, index: 1, type: 2 };
  const g2: DragNavItem = { workSheetId: 'g2', layerIndex: 0, index: 2, type: 2 };

  // 拖 g2 到 g1：上半 50% 插入 g1 之前，下半 50% 是邻位原地（g2 本来就在 g1 后），应抑制
  assert.equal(
    resolveDropPosition({ current: g2, target: g1, rect: rowRect, point: { x: 80, y: 110 }, currentPcNaviStyle: 1 }),
    'before',
    '非首项（index=1）上半区也必须允许插入目标之前',
  );
  assert.equal(
    resolveDropPosition({ current: g2, target: g1, rect: rowRect, point: { x: 80, y: 130 }, currentPcNaviStyle: 1 }),
    null,
    '拖第 2 项到第 1 项下半区属于原地落位，应抑制',
  );

  // 拖 g0 到 g1：上半区原地抑制，下半区插入 g1 后
  assert.equal(
    resolveDropPosition({ current: g0, target: g1, rect: rowRect, point: { x: 80, y: 108 }, currentPcNaviStyle: 1 }),
    null,
    '拖第 0 项到第 1 项上半区属于原地落位，应抑制',
  );
  assert.equal(
    resolveDropPosition({ current: g0, target: g1, rect: rowRect, point: { x: 80, y: 132 }, currentPcNaviStyle: 1 }),
    'after',
  );

  // 拖 g0 到 g2：上半区 before，下半区 after
  assert.equal(
    resolveDropPosition({ current: g0, target: g2, rect: rowRect, point: { x: 80, y: 115 }, currentPcNaviStyle: 3 }),
    'before',
  );
  assert.equal(
    resolveDropPosition({ current: g0, target: g2, rect: rowRect, point: { x: 80, y: 125 }, currentPcNaviStyle: 3 }),
    'after',
  );
}

// 3. 二级/三级项拖向分组标题（上 25% / 中 50% 移入 / 下 25%）与普通工作表（上 50% / 下 50%）
{
  const g0: DragNavItem = { workSheetId: 'g0', layerIndex: 0, index: 0, type: 2 };
  const g1: DragNavItem = { workSheetId: 'g1', layerIndex: 0, index: 1, type: 2 };
  const subA: DragNavItem = { workSheetId: 'subA', layerIndex: 1, isAppItem: false, parentId: 'g0', index: 0, type: 2 };
  const subB: DragNavItem = { workSheetId: 'subB', layerIndex: 1, isAppItem: false, parentId: 'g0', index: 2, type: 2 };
  const sheetA: DragNavItem = { workSheetId: 'sA', layerIndex: 1, isAppItem: true, parentId: 'g0', index: 1, type: 0 };
  const sheetB: DragNavItem = { workSheetId: 'sB', layerIndex: 1, isAppItem: true, parentId: 'g0', index: 3, type: 0 };
  const sheetInSubA: DragNavItem = {
    workSheetId: 'sA1',
    layerIndex: 2,
    isAppItem: true,
    parentId: 'subA',
    index: 0,
    type: 0,
  };

  // 工作表拖向二级分组 subB（index=2，sheetA 在 index=1）：上 25% 与自己相邻应抑制，中 50% 移入，下 25% 插后
  assert.equal(
    resolveDropPosition({ current: sheetA, target: subB, rect: rowRect, point: { x: 50, y: 105 }, currentPcNaviStyle: 0 }),
    null,
  );
  assert.equal(
    resolveDropPosition({ current: sheetA, target: subB, rect: rowRect, point: { x: 50, y: 120 }, currentPcNaviStyle: 0 }),
    'into',
  );
  assert.equal(
    resolveDropPosition({ current: sheetA, target: subB, rect: rowRect, point: { x: 50, y: 136 }, currentPcNaviStyle: 0 }),
    'after',
  );

  // 工作表拖向非相邻二级分组 subA（sheetB index=3 -> subA index=0）：上 25% before / 中 50% into / 下 25% after
  assert.equal(
    resolveDropPosition({ current: sheetB, target: subA, rect: rowRect, point: { x: 50, y: 105 }, currentPcNaviStyle: 0 }),
    'before',
  );
  assert.equal(
    resolveDropPosition({ current: sheetB, target: subA, rect: rowRect, point: { x: 50, y: 120 }, currentPcNaviStyle: 0 }),
    'into',
  );
  assert.equal(
    resolveDropPosition({ current: sheetB, target: subA, rect: rowRect, point: { x: 50, y: 136 }, currentPcNaviStyle: 0 }),
    'after',
  );

  // 三级工作表拖向自己所属的二级分组 subA：中 50% 移入自身应抑制，上/下 25% 可移出到二级
  assert.equal(
    resolveDropPosition({ current: sheetInSubA, target: subA, rect: rowRect, point: { x: 50, y: 120 }, currentPcNaviStyle: 0 }),
    null,
  );
  assert.equal(
    resolveDropPosition({ current: sheetInSubA, target: subA, rect: rowRect, point: { x: 50, y: 104 }, currentPcNaviStyle: 0 }),
    'before',
  );
  assert.equal(
    resolveDropPosition({ current: sheetInSubA, target: subA, rect: rowRect, point: { x: 50, y: 136 }, currentPcNaviStyle: 0 }),
    'after',
  );

  // 工作表拖向其他一级分组标题：整行可移入；拖向自身所在一级分组：抑制
  assert.equal(
    resolveDropPosition({ current: sheetA, target: g1, rect: rowRect, point: { x: 50, y: 102 }, currentPcNaviStyle: 1 }),
    'into',
  );
  assert.equal(
    resolveDropPosition({ current: sheetA, target: g0, rect: rowRect, point: { x: 50, y: 120 }, currentPcNaviStyle: 1 }),
    null,
  );

  // 二级分组拖向另一二级分组：仅上下 50% 排序，禁止嵌套 into
  assert.equal(
    resolveDropPosition({ current: subA, target: subB, rect: rowRect, point: { x: 50, y: 118 }, currentPcNaviStyle: 1 }),
    'before',
  );
  assert.equal(
    resolveDropPosition({ current: subA, target: subB, rect: rowRect, point: { x: 50, y: 122 }, currentPcNaviStyle: 1 }),
    'after',
  );
}

// 4. 水平卡片模式（currentPcNaviStyle === 2）：左 50% / 右 50% 对称，且分组禁止落到卡片
{
  const cardRect = { top: 0, bottom: 120, left: 100, right: 260 };
  const card0: DragNavItem = { workSheetId: 'c0', layerIndex: 2, isAppItem: true, parentId: 'p1', index: 0, type: 0 };
  const card2: DragNavItem = { workSheetId: 'c2', layerIndex: 2, isAppItem: true, parentId: 'p1', index: 2, type: 0 };
  const portalGroup: DragNavItem = { workSheetId: 'p1', layerIndex: 1, isAppItem: false, parentId: 'g0', type: 2 };

  assert.equal(
    resolveDropPosition({ current: card0, target: card2, rect: cardRect, point: { x: 140, y: 60 }, currentPcNaviStyle: 2 }),
    'before',
  );
  assert.equal(
    resolveDropPosition({ current: card0, target: card2, rect: cardRect, point: { x: 220, y: 60 }, currentPcNaviStyle: 2 }),
    'after',
  );
  assert.equal(
    resolveDropPosition({ current: portalGroup, target: card2, rect: cardRect, point: { x: 140, y: 60 }, currentPcNaviStyle: 2 }),
    null,
    '卡片视图下分组不可落到卡片上',
  );
}

// 5. 尾部空白区落位（Tail Drop Zone）判定与原地抑制
{
  const g0: DragNavItem = { workSheetId: 'g0', layerIndex: 0, index: 0, type: 2 };
  const gLast: DragNavItem = { workSheetId: 'g2', layerIndex: 0, index: 2, type: 2 };
  const s0: DragNavItem = { workSheetId: 's0', layerIndex: 1, isAppItem: true, parentId: 'g0', index: 0, type: 0 };
  const sLast: DragNavItem = { workSheetId: 's2', layerIndex: 1, isAppItem: true, parentId: 'g0', index: 2, type: 0 };
  const sLevel2: DragNavItem = { workSheetId: 's2a', layerIndex: 2, isAppItem: true, parentId: 'sub1', index: 0, type: 0 };

  assert.equal(canDropOnTailZone(g0, gLast, 0), true, '一级分组拖到尾部空白区应允许落位');
  assert.equal(canDropOnTailZone(gLast, gLast, 0), false, '已是末尾的一级分组拖到尾部空白区应抑制');
  assert.equal(canDropOnTailZone(s0, gLast, 0), false, '非一级分组不应触发一级尾部空白区');

  assert.equal(canDropOnTailZone(s0, sLast, 1, 'g0'), true, '经典顶栏下二级项拖到尾部空白区应允许落位');
  assert.equal(canDropOnTailZone(sLast, sLast, 1, 'g0'), false, '已是末尾的二级项拖到尾部空白区应抑制');
  assert.equal(canDropOnTailZone(sLevel2, sLast, 1, 'g0'), true, '三级工作表拖到顶部列表尾部空白区应允许移出并置尾');
}

// 6. 树结构重排（不可变）与后端排序 ID 提取
{
  const tree: DragNavItem[] = [
    {
      workSheetId: 'g0',
      layerIndex: 0,
      type: 2,
      items: [
        { workSheetId: 's1', layerIndex: 1, isAppItem: true, parentId: 'g0', type: 0 },
        {
          workSheetId: 'sub1',
          layerIndex: 1,
          isAppItem: false,
          parentId: 'g0',
          type: 2,
          items: [{ workSheetId: 's1a', layerIndex: 2, isAppItem: true, parentId: 'sub1', type: 0 }],
        },
      ],
    },
    {
      workSheetId: 'g1',
      layerIndex: 0,
      type: 2,
      items: [{ workSheetId: 's2', layerIndex: 1, isAppItem: true, parentId: 'g1', type: 0 }],
    },
    {
      workSheetId: 'g2',
      layerIndex: 0,
      type: 2,
      items: [],
    },
  ];

  // 一级分组 g0 拖到末尾（after g2）
  const tailReordered = reorderNavTree(tree, tree[0]!, tree[2]!, 'after');
  assert.deepEqual(
    tailReordered.map(item => item.workSheetId),
    ['g1', 'g2', 'g0'],
  );
  // 原数组不被修改
  assert.deepEqual(
    tree.map(item => item.workSheetId),
    ['g0', 'g1', 'g2'],
  );

  // 一级分组 g2 拖到 g1 之前（before g1）
  const beforeReordered = reorderNavTree(tree, tree[2]!, tree[1]!, 'before');
  assert.deepEqual(
    beforeReordered.map(item => item.workSheetId),
    ['g0', 'g2', 'g1'],
  );

  // 跨一级分组移动：将 g0 下的 s1 插入到 g1 下的 s2 之前，并校验 styles 1/3 的子排序 ID 提取
  const crossGroup = reorderNavTree(tree, tree[0]!.items![0]!, tree[1]!.items![0]!, 'before');
  assert.deepEqual(extractSortWorkSheetIds(crossGroup, 'g1', 1, 1), ['s1', 's2']);
  assert.deepEqual(extractSortWorkSheetIds(crossGroup, 'g0', 1, 1), ['sub1']);

  // 移入分组：将 s2 移入 g0 下的 sub1，并校验三级子排序 ID 提取
  const intoSubGroup = reorderNavTree(tree, tree[1]!.items![0]!, tree[0]!.items![1]!, 'into');
  assert.deepEqual(extractSortWorkSheetIds(intoSubGroup, 'sub1', 2, 3), ['s1a', 's2']);

  // 经典顶栏模式（style=0）直接列表提取
  const flatList = tree[0]!.items!;
  assert.deepEqual(extractSortWorkSheetIds(flatList, 'g0', 1, 0), ['s1', 'sub1']);
  assert.deepEqual(extractSortWorkSheetIds(flatList, 'sub1', 2, 0), ['s1a']);
}

console.log('PASS dragSortUtils: 点击折叠判定、对称/三区命中、尾部空白区落位、邻位抑制与树重排全部通过');
