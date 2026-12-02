const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const { transformSync } = require('../../../../../scripts/spec-harness.ts') as {
  transformSync: (source: string, options: { filename: string }) => { code: string };
};

const file = path.resolve(__dirname, 'index.tsx');
const source = fs.readFileSync(file, 'utf8');

interface VNode {
  type: unknown;
  props: Record<string, unknown>;
}

function isVNode(value: unknown): value is VNode {
  return value !== null && typeof value === 'object' && 'type' in value && 'props' in value;
}

function walkNodes(node: unknown, visitor: (vnode: VNode) => void): void {
  if (Array.isArray(node)) {
    for (const child of node) walkNodes(child, visitor);
    return;
  }
  if (!isVNode(node)) return;
  visitor(node);
  walkNodes(node.props['children'], visitor);
}

const ConComp = () => null;
const TriggerComp = ({ children }: { children?: unknown }) => children;

const moduleObj = { exports: {} as Record<string, unknown> };
const compiled = transformSync(source, { filename: file }).code;
new Function('module', 'exports', 'require', compiled)(
  moduleObj,
  moduleObj.exports,
  (specifier: string): unknown => {
    switch (specifier) {
      case 'react/jsx-runtime':
        return require('react/jsx-runtime');
      case '@rc-component/trigger':
        return TriggerComp;
      case 'classnames':
        return require('classnames');
      case 'prop-types':
        return require('prop-types');
      case 'styled-components':
        return { div: () => ConComp };
      case 'ming-ui/components/ClickAway':
        return { wrap: (Comp: unknown) => Comp };
      case './EditableCellCon.less':
        return {};
      default:
        throw new Error(`Unexpected import: ${specifier}`);
    }
  },
);

type RenderFn = (props: Record<string, unknown>) => VNode;
const EditableCellConWrapper = moduleObj.exports['default'] as RenderFn;

function renderEditableCell(props: Record<string, unknown>): VNode {
  const outer = EditableCellConWrapper(props);
  assert.equal(typeof outer.type, 'function');
  return (outer.type as RenderFn)(outer.props);
}

// 1. iconRef 只能唯一绑定在 .editIcon 容器上，不得重复挂到编辑/清空双 <i> 上造成引用覆盖
{
  const iconRef = { current: null as unknown };
  const conRef = { current: null as unknown };
  const outerRef = { current: null as unknown };
  let iconClicked = 0;

  const tree = renderEditableCell({
    isediting: false,
    iconName: 'bellSchedule',
    iconClassName: 'dateEditIcon',
    iconRef,
    conRef,
    ref: outerRef,
    onIconClick: () => {
      iconClicked += 1;
    },
    onClear: undefined,
  });

  const nodesWithIconRef: VNode[] = [];
  let editSpan: VNode | undefined;
  let conNode: VNode | undefined;

  walkNodes(tree, vnode => {
    if (vnode.type === ConComp) conNode = vnode;
    if (vnode.props['ref'] === iconRef) nodesWithIconRef.push(vnode);
    if (
      vnode.type === 'span' &&
      typeof vnode.props['className'] === 'string' &&
      vnode.props['className'].includes('editIcon')
    ) {
      editSpan = vnode;
    }
  });

  assert.equal(nodesWithIconRef.length, 1, 'iconRef 必须且只能绑定到一个元素');
  assert.strictEqual(nodesWithIconRef[0], editSpan, 'iconRef 应绑定在 .editIcon 容器 span 上');

  const icons: VNode[] = [];
  walkNodes(editSpan, vnode => {
    if (vnode.type === 'i') icons.push(vnode);
  });
  assert.equal(icons.length, 2, '应保留 editbtn 与 clearbtn 两个图标节点');
  for (const icon of icons) {
    assert.equal(icon.props['ref'], undefined, '子 <i> 不得重复挂载 iconRef');
  }

  // 验证 conRef 与外部 ref 合并回调且无返回值（React 19 ref cleanup 契约）
  assert.ok(conNode, '应渲染 Con 容器');
  const mergedRef = conNode.props['ref'] as (node: unknown) => unknown;
  const fakeEl = { tagName: 'DIV' };
  const cleanup = mergedRef(fakeEl);
  assert.equal(cleanup, undefined, '合并 callback ref 不得返回非 cleanup 值');
  assert.strictEqual(conRef.current, fakeEl);
  assert.strictEqual(outerRef.current, fakeEl);

  // 验证未传 onClear 时点击 .editIcon 触发 onIconClick
  let stopped = false;
  const onEditSpanClick = editSpan?.props['onClick'] as (e: { stopPropagation: () => void }) => void;
  onEditSpanClick({
    stopPropagation: () => {
      stopped = true;
    },
  });
  assert.equal(stopped, true);
  assert.equal(iconClicked, 1);
}

// 2. 传入 onClear 时点击 .editIcon 或 .clearbtn 均触发 onClear 且阻断冒泡
{
  let cleared = 0;
  let iconClicked = 0;
  const tree = renderEditableCell({
    isediting: false,
    iconName: 'bellSchedule',
    iconClassName: 'dateEditIcon',
    onIconClick: () => {
      iconClicked += 1;
    },
    onClear: () => {
      cleared += 1;
    },
  });

  let clearBtn: VNode | undefined;
  let editSpan: VNode | undefined;
  walkNodes(tree, vnode => {
    if (
      vnode.type === 'span' &&
      typeof vnode.props['className'] === 'string' &&
      vnode.props['className'].includes('editIcon')
    ) {
      editSpan = vnode;
    }
    if (
      vnode.type === 'i' &&
      typeof vnode.props['className'] === 'string' &&
      vnode.props['className'].includes('clearbtn')
    ) {
      clearBtn = vnode;
    }
  });

  assert.ok(editSpan && String(editSpan.props['className']).includes('canClear'));
  assert.ok(clearBtn);
  let stopped = false;
  const onClearBtnClick = clearBtn.props['onClick'] as (e: { stopPropagation: () => void }) => void;
  onClearBtnClick({
    stopPropagation: () => {
      stopped = true;
    },
  });
  assert.equal(stopped, true);
  assert.equal(cleared, 1);
  assert.equal(iconClicked, 0);
}

console.log('EditableCellCon/index.spec: iconRef 唯一绑定与编辑/清空交互契约通过');
