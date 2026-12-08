/**
 * Permanent 2-Pass Babel AST Gate for Ant Design 6 removed & deprecated props.
 *
 * Pass 1: Build a cross-file export symbol table for `styled(AntdComp)` wrappers
 *         (including multi-hop chains and styled-consumed transient/style props).
 * Pass 2: Scope-aware JSX attribute, spread object literal, and imperative API
 *         (`Modal.*`, `notification.*`) checker across `src/`.
 *
 * Automatically discovered by `scripts/run-specs.ts`.
 */
import type { ParserOptions } from '@babel/parser';
import type { NodePath } from '@babel/traverse';
import type * as t from '@babel/types';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const parser: typeof import('@babel/parser') = require('@babel/parser');
const traverseModule: { default?: typeof import('@babel/traverse').default } & typeof import('@babel/traverse') =
  require('@babel/traverse');
const traverse = traverseModule.default ?? (traverseModule as unknown as typeof import('@babel/traverse').default);

const ROOT = path.resolve(__dirname, '../..');
const SRC_DIR = path.join(ROOT, 'src');
const MD_ANT_PICKERS_ABS = path.join(SRC_DIR, 'ming-ui/components/mdAntPickers.ts');
const ANTD_COMPONENTS_DIR = path.join(SRC_DIR, 'ming-ui/antd-components');
const ANTD_COMPONENTS_INDEX_ABS = path.join(ANTD_COMPONENTS_DIR, 'index.ts');
const MING_UI_INDEX_ABS = path.join(SRC_DIR, 'ming-ui/index.ts');

const PARSE_OPTS: ParserOptions = {
  sourceType: 'module',
  allowReturnOutsideFunction: true,
  plugins: ['jsx', 'typescript', 'decorators-legacy'],
};

type Severity = 'REMOVED' | 'DEPRECATED';

interface PropRule {
  severity: Severity;
  replacement: string;
}

interface BindingInfo {
  component: string;
  consumedProps: Set<string>;
}

interface Violation {
  file: string;
  line: number;
  component: string;
  prop: string;
  severity: Severity;
  replacement: string;
}

interface WhitelistEntry {
  file: string;
  component: string;
  prop: string;
  count: number;
  reason: string;
}

const SELECT_LIKE_REMOVED: Record<string, PropRule> = {
  dropdownClassName: { severity: 'REMOVED', replacement: 'classNames={{ popup: { root } }}' },
  dropdownStyle: { severity: 'REMOVED', replacement: 'styles={{ popup: { root } }}' },
  dropdownAlign: { severity: 'REMOVED', replacement: 'popupAlign / placement' },
};

const SELECT_LIKE_DEPRECATED: Record<string, PropRule> = {
  popupClassName: { severity: 'DEPRECATED', replacement: 'classNames={{ popup: { root } }}' },
  popupStyle: { severity: 'DEPRECATED', replacement: 'styles={{ popup: { root } }}' },
  bordered: { severity: 'DEPRECATED', replacement: 'variant="borderless"' },
  clearIcon: { severity: 'DEPRECATED', replacement: 'allowClear={{ clearIcon }}' },
  dropdownMatchSelectWidth: { severity: 'DEPRECATED', replacement: 'popupMatchSelectWidth' },
  dropdownRender: { severity: 'DEPRECATED', replacement: 'popupRender' },
  onDropdownVisibleChange: { severity: 'DEPRECATED', replacement: 'onOpenChange' },
};

const SELECT_SEARCH_DEPRECATED: Record<string, PropRule> = {
  filterOption: { severity: 'DEPRECATED', replacement: 'showSearch={{ filterOption }}' },
  optionFilterProp: { severity: 'DEPRECATED', replacement: 'showSearch={{ optionFilterProp }}' },
  onSearch: { severity: 'DEPRECATED', replacement: 'showSearch={{ onSearch }}' },
  searchValue: { severity: 'DEPRECATED', replacement: 'showSearch={{ searchValue }}' },
};

const TOOLTIP_LIKE_RULES: Record<string, PropRule> = {
  visible: { severity: 'REMOVED', replacement: 'open' },
  onVisibleChange: { severity: 'REMOVED', replacement: 'onOpenChange' },
  overlayClassName: { severity: 'DEPRECATED', replacement: 'classNames={{ root }}' },
  overlayStyle: { severity: 'DEPRECATED', replacement: 'styles={{ root }}' },
  overlayInnerStyle: { severity: 'DEPRECATED', replacement: 'styles={{ container }}' },
  destroyTooltipOnHide: { severity: 'DEPRECATED', replacement: 'destroyOnHidden' },
};

const INPUT_LIKE_RULES: Record<string, PropRule> = {
  bordered: { severity: 'DEPRECATED', replacement: 'variant="borderless"' },
  addonBefore: { severity: 'DEPRECATED', replacement: 'Space.Compact' },
  addonAfter: { severity: 'DEPRECATED', replacement: 'Space.Compact' },
};

const COMPONENT_PROP_RULES: Record<string, Record<string, PropRule>> = {
  Modal: {
    visible: { severity: 'REMOVED', replacement: 'open' },
    destroyOnClose: { severity: 'DEPRECATED', replacement: 'destroyOnHidden' },
    bodyStyle: { severity: 'DEPRECATED', replacement: 'styles={{ body }}' },
    maskStyle: { severity: 'DEPRECATED', replacement: 'styles={{ mask }}' },
    maskClosable: { severity: 'DEPRECATED', replacement: 'mask={{ closable }}' },
  },
  Drawer: {
    visible: { severity: 'REMOVED', replacement: 'open' },
    destroyOnClose: { severity: 'DEPRECATED', replacement: 'destroyOnHidden' },
    width: { severity: 'DEPRECATED', replacement: 'size' },
    height: { severity: 'DEPRECATED', replacement: 'size' },
    bodyStyle: { severity: 'DEPRECATED', replacement: 'styles={{ body }}' },
    headerStyle: { severity: 'DEPRECATED', replacement: 'styles={{ header }}' },
    maskStyle: { severity: 'DEPRECATED', replacement: 'styles={{ mask }}' },
    footerStyle: { severity: 'DEPRECATED', replacement: 'styles={{ footer }}' },
    contentWrapperStyle: { severity: 'DEPRECATED', replacement: 'styles={{ wrapper }}' },
    maskClosable: { severity: 'DEPRECATED', replacement: 'mask={{ closable }}' },
  },
  Card: {
    headStyle: { severity: 'DEPRECATED', replacement: 'styles={{ header }}' },
    bodyStyle: { severity: 'DEPRECATED', replacement: 'styles={{ body }}' },
    bordered: { severity: 'DEPRECATED', replacement: 'variant="borderless"' },
  },
  Dropdown: {
    visible: { severity: 'REMOVED', replacement: 'open' },
    onVisibleChange: { severity: 'REMOVED', replacement: 'onOpenChange' },
    overlay: { severity: 'DEPRECATED', replacement: 'menu' },
    overlayClassName: { severity: 'DEPRECATED', replacement: 'classNames={{ root }}' },
    overlayStyle: { severity: 'DEPRECATED', replacement: 'styles={{ root }}' },
    destroyPopupOnHide: { severity: 'DEPRECATED', replacement: 'destroyOnHidden' },
    dropdownRender: { severity: 'DEPRECATED', replacement: 'popupRender' },
  },
  Tooltip: TOOLTIP_LIKE_RULES,
  Popover: TOOLTIP_LIKE_RULES,
  Popconfirm: TOOLTIP_LIKE_RULES,
  Select: {
    ...SELECT_LIKE_REMOVED,
    ...SELECT_LIKE_DEPRECATED,
    ...SELECT_SEARCH_DEPRECATED,
  },
  AutoComplete: {
    ...SELECT_LIKE_REMOVED,
    ...SELECT_LIKE_DEPRECATED,
  },
  TreeSelect: {
    ...SELECT_LIKE_REMOVED,
    ...SELECT_LIKE_DEPRECATED,
  },
  Cascader: {
    ...SELECT_LIKE_REMOVED,
    ...SELECT_LIKE_DEPRECATED,
  },
  DatePicker: {
    ...SELECT_LIKE_REMOVED,
    ...SELECT_LIKE_DEPRECATED,
  },
  'DatePicker.RangePicker': {
    ...SELECT_LIKE_REMOVED,
    ...SELECT_LIKE_DEPRECATED,
  },
  'DatePicker.TimePicker': {
    ...SELECT_LIKE_REMOVED,
    ...SELECT_LIKE_DEPRECATED,
  },
  'DatePicker.MonthPicker': {
    ...SELECT_LIKE_REMOVED,
    ...SELECT_LIKE_DEPRECATED,
  },
  'DatePicker.WeekPicker': {
    ...SELECT_LIKE_REMOVED,
    ...SELECT_LIKE_DEPRECATED,
  },
  'DatePicker.YearPicker': {
    ...SELECT_LIKE_REMOVED,
    ...SELECT_LIKE_DEPRECATED,
  },
  'DatePicker.QuarterPicker': {
    ...SELECT_LIKE_REMOVED,
    ...SELECT_LIKE_DEPRECATED,
  },
  TimePicker: {
    ...SELECT_LIKE_REMOVED,
    ...SELECT_LIKE_DEPRECATED,
  },
  'TimePicker.RangePicker': {
    ...SELECT_LIKE_REMOVED,
    ...SELECT_LIKE_DEPRECATED,
  },
  Mentions: {
    ...SELECT_LIKE_REMOVED,
    ...SELECT_LIKE_DEPRECATED,
  },
  Tag: {
    visible: { severity: 'REMOVED', replacement: 'conditional rendering' },
  },
  Input: INPUT_LIKE_RULES,
  'Input.Search': INPUT_LIKE_RULES,
  'Input.TextArea': INPUT_LIKE_RULES,
  'Input.Password': INPUT_LIKE_RULES,
  InputNumber: INPUT_LIKE_RULES,
  Steps: {
    direction: { severity: 'DEPRECATED', replacement: 'orientation' },
    labelPlacement: { severity: 'DEPRECATED', replacement: 'titlePlacement' },
    progressDot: { severity: 'DEPRECATED', replacement: 'type="dot"' },
  },
  Space: {
    direction: { severity: 'DEPRECATED', replacement: 'orientation' },
  },
  Divider: {
    direction: { severity: 'DEPRECATED', replacement: 'orientation' },
  },
  Alert: {
    message: { severity: 'DEPRECATED', replacement: 'title' },
    closeText: { severity: 'DEPRECATED', replacement: 'closable={{ closeIcon }}' },
  },
  notification: {
    message: { severity: 'DEPRECATED', replacement: 'title' },
    btn: { severity: 'DEPRECATED', replacement: 'actions' },
  },
};

const TRACKED_ANTD_EXPORTS = new Set<string>([
  'Modal',
  'Drawer',
  'Card',
  'Dropdown',
  'Tooltip',
  'Popover',
  'Popconfirm',
  'Select',
  'AutoComplete',
  'TreeSelect',
  'Cascader',
  'DatePicker',
  'TimePicker',
  'Mentions',
  'Tag',
  'Input',
  'InputNumber',
  'Steps',
  'Space',
  'Divider',
  'Alert',
  'notification',
]);

const ANTD_SUBPATH_MAP: Record<string, string> = {
  modal: 'Modal',
  drawer: 'Drawer',
  card: 'Card',
  dropdown: 'Dropdown',
  tooltip: 'Tooltip',
  popover: 'Popover',
  popconfirm: 'Popconfirm',
  select: 'Select',
  'auto-complete': 'AutoComplete',
  'tree-select': 'TreeSelect',
  cascader: 'Cascader',
  'date-picker': 'DatePicker',
  'time-picker': 'TimePicker',
  mentions: 'Mentions',
  tag: 'Tag',
  input: 'Input',
  'input-number': 'InputNumber',
  steps: 'Steps',
  space: 'Space',
  divider: 'Divider',
  alert: 'Alert',
  notification: 'notification',
};

// ming-ui/antd-components wrappers with their own non-Antd or compatibility-translated prop contracts
const MING_UI_ANTD_COMPONENT_EXCLUSIONS = new Set<string>(['Cascader', 'Tooltip']);

// Imperative method sets
const MODAL_IMPERATIVE_METHODS = new Set<string>(['confirm', 'info', 'success', 'error', 'warning']);
const NOTIFICATION_IMPERATIVE_METHODS = new Set<string>(['open', 'info', 'success', 'error', 'warning']);

// Temporary unidirectional ratchet whitelist: ONLY the single byte-locked file.
// Removing a whitelisted violation in source without shrinking/removing this entry fails the gate.
const RATCHET_WHITELIST: readonly WhitelistEntry[] = [
  {
    file: 'src/pages/customPage/components/editWidget/carousel/Setting.tsx',
    component: 'Select',
    prop: 'clearIcon',
    count: 2,
    reason: 'Byte-locked by src/pages/FormSet/components/rangeDropdown.spec.ts:316 (strict-debt)',
  },
];

// ---- File & module resolution helpers ----

const SOURCE_EXTS = ['.ts', '.tsx', '.js', '.jsx'];
const existingFileCache = new Map<string, boolean>();
const resolvedModuleCache = new Map<string, string | null>();

function isExistingFile(absPath: string): boolean {
  const cached = existingFileCache.get(absPath);
  if (cached !== undefined) return cached;
  let result = false;
  try {
    result = fs.statSync(absPath).isFile();
  } catch {
    result = false;
  }
  existingFileCache.set(absPath, result);
  return result;
}

function tryResolveFile(basePath: string): string | null {
  if (isExistingFile(basePath)) return basePath;
  for (const ext of SOURCE_EXTS) {
    const withExt = basePath + ext;
    if (isExistingFile(withExt)) return withExt;
  }
  for (const ext of SOURCE_EXTS) {
    const indexPath = path.join(basePath, `index${ext}`);
    if (isExistingFile(indexPath)) return indexPath;
  }
  return null;
}

function resolveImportPath(fromFile: string, specifier: string): string | null {
  const cacheKey = `${fromFile}\0${specifier}`;
  if (resolvedModuleCache.has(cacheKey)) {
    return resolvedModuleCache.get(cacheKey) ?? null;
  }

  let resolved: string | null = null;
  if (specifier.startsWith('.')) {
    resolved = tryResolveFile(path.resolve(path.dirname(fromFile), specifier));
  } else if (specifier === 'ming-ui') {
    resolved = tryResolveFile(path.join(SRC_DIR, 'ming-ui'));
  } else if (specifier.startsWith('ming-ui/')) {
    resolved = tryResolveFile(path.join(SRC_DIR, specifier));
  } else if (specifier === 'worksheet') {
    resolved = tryResolveFile(path.join(SRC_DIR, 'pages/worksheet'));
  } else if (specifier.startsWith('worksheet/')) {
    resolved = tryResolveFile(path.join(SRC_DIR, 'pages/worksheet', specifier.slice('worksheet/'.length)));
  } else if (specifier === 'mobile') {
    resolved = tryResolveFile(path.join(SRC_DIR, 'pages/Mobile'));
  } else if (specifier.startsWith('mobile/')) {
    resolved = tryResolveFile(path.join(SRC_DIR, 'pages/Mobile', specifier.slice('mobile/'.length)));
  } else if (specifier === 'statistics') {
    resolved = tryResolveFile(path.join(SRC_DIR, 'pages/Statistics'));
  } else if (specifier.startsWith('statistics/')) {
    resolved = tryResolveFile(path.join(SRC_DIR, 'pages/Statistics', specifier.slice('statistics/'.length)));
  } else if (specifier.startsWith('src/')) {
    resolved = tryResolveFile(path.join(ROOT, specifier));
  } else if (!specifier.startsWith('@') && specifier.includes('/')) {
    resolved = tryResolveFile(path.join(SRC_DIR, specifier));
  }

  resolvedModuleCache.set(cacheKey, resolved);
  return resolved;
}

function walkSourceFiles(dir: string, out: string[] = []): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'library' || entry.name === 'node_modules') continue;
      walkSourceFiles(abs, out);
    } else if (
      /\.(tsx?|jsx?)$/.test(entry.name) &&
      !entry.name.endsWith('.d.ts') &&
      !/\.(spec|test)\.[tj]sx?$/.test(entry.name)
    ) {
      out.push(abs);
    }
  }
  return out;
}

function parseSource(source: string): t.File | null {
  try {
    return parser.parse(source, PARSE_OPTS);
  } catch {
    return null;
  }
}

// ---- AST helpers ----

function getPropertyKeyName(key: t.Expression | t.PrivateName, computed: boolean): string | null {
  if (!computed && key.type === 'Identifier') return key.name;
  if (key.type === 'StringLiteral') return key.value;
  return null;
}

function getMemberChain(node: t.Node): string[] | null {
  if (node.type === 'Identifier') return [node.name];
  if (node.type === 'JSXIdentifier') return [node.name];
  if (node.type === 'MemberExpression' && !node.computed && node.property.type === 'Identifier') {
    const left = getMemberChain(node.object);
    return left ? [...left, node.property.name] : null;
  }
  if (node.type === 'JSXMemberExpression') {
    const left = getMemberChain(node.object);
    return left ? [...left, node.property.name] : null;
  }
  return null;
}

/**
 * Extract custom prop names consumed inside styled-components template interpolations
 * (e.g. `${props => props.direction}`, `${({ direction }) => ...}`).
 */
function extractStyledConsumedProps(node: t.Node | null | undefined): Set<string> {
  const consumed = new Set<string>();
  if (!node) return consumed;

  const inspectFn = (fn: t.ArrowFunctionExpression | t.FunctionExpression): void => {
    const firstParam = fn.params[0];
    if (!firstParam) return;
    if (firstParam.type === 'ObjectPattern') {
      for (const prop of firstParam.properties) {
        if (prop.type === 'ObjectProperty') {
          const name = getPropertyKeyName(prop.key as t.Expression, prop.computed);
          if (name) consumed.add(name);
        }
      }
      return;
    }
    if (firstParam.type === 'Identifier') {
      const paramName = firstParam.name;
      const walkBody = (cur: unknown): void => {
        if (!cur || typeof cur !== 'object') return;
        if (Array.isArray(cur)) {
          for (const item of cur) walkBody(item);
          return;
        }
        const astNode = cur as t.Node;
        if (
          astNode.type === 'MemberExpression' &&
          astNode.object.type === 'Identifier' &&
          astNode.object.name === paramName
        ) {
          const key = getPropertyKeyName(astNode.property as t.Expression, astNode.computed);
          if (key) consumed.add(key);
        }
        for (const k of Object.keys(astNode)) {
          if (k === 'loc' || k === 'start' || k === 'end' || k === 'leadingComments' || k === 'trailingComments') {
            continue;
          }
          walkBody((astNode as unknown as Record<string, unknown>)[k]);
        }
      };
      walkBody(fn.body);
    }
  };

  if (node.type === 'TaggedTemplateExpression') {
    for (const expr of node.quasi.expressions) {
      if (expr.type === 'ArrowFunctionExpression' || expr.type === 'FunctionExpression') {
        inspectFn(expr);
      }
    }
  }
  return consumed;
}

/**
 * Unwrap `styled(Target)` / `styled(Target).attrs(...)` / `styled(Target)`...``
 * and return the wrapped target expression plus consumed props.
 */
function unwrapStyledExpression(
  init: t.Expression | null | undefined,
): { target: t.Expression; consumedProps: Set<string> } | null {
  if (!init) return null;
  const consumedProps = extractStyledConsumedProps(init);
  let cur: t.Expression = init;

  if (cur.type === 'TaggedTemplateExpression') {
    cur = cur.tag;
  }
  // Unwrap chained `.attrs(...)` or `.withConfig(...)` calls: styled(X).attrs(...)
  while (
    cur.type === 'CallExpression' &&
    cur.callee.type === 'MemberExpression' &&
    cur.callee.object.type !== 'Super' &&
    cur.callee.property.type === 'Identifier' &&
    (cur.callee.property.name === 'attrs' || cur.callee.property.name === 'withConfig')
  ) {
    cur = cur.callee.object;
  }

  if (cur.type === 'CallExpression') {
    const callee = cur.callee;
    const isStyledCall =
      (callee.type === 'Identifier' && callee.name === 'styled') ||
      (callee.type === 'MemberExpression' && callee.object.type === 'Identifier' && callee.object.name === 'styled');
    const firstArg = cur.arguments[0];
    if (isStyledCall && firstArg && firstArg.type !== 'SpreadElement' && firstArg.type !== 'ArgumentPlaceholder') {
      return { target: firstArg as t.Expression, consumedProps };
    }
  }

  return null;
}

function resolveBindingFromImport(
  fromFile: string,
  specifier: string,
  importedName: string,
  crossFileStyledMap: Map<string, Map<string, BindingInfo>>,
): BindingInfo | null {
  // 1. Direct 'antd'
  if (specifier === 'antd') {
    if (TRACKED_ANTD_EXPORTS.has(importedName)) {
      return { component: importedName, consumedProps: new Set<string>() };
    }
    return null;
  }

  // 2. 'antd/es/<comp>' or 'antd/lib/<comp>'
  const subpathMatch = /^antd\/(?:es|lib)\/([^/]+)(?:\/index)?$/.exec(specifier);
  if (subpathMatch) {
    const comp = ANTD_SUBPATH_MAP[subpathMatch[1] ?? ''];
    if (comp && (importedName === 'default' || importedName === comp)) {
      return { component: comp, consumedProps: new Set<string>() };
    }
    return null;
  }

  // 3. Explicitly ignore antd-mobile & @rc-component/*
  if (specifier === 'antd-mobile' || specifier.startsWith('antd-mobile/') || specifier.startsWith('@rc-component/')) {
    return null;
  }

  const resolvedAbs = resolveImportPath(fromFile, specifier);
  if (!resolvedAbs) return null;

  // 4. mdAntPickers
  if (resolvedAbs === MD_ANT_PICKERS_ABS) {
    if (importedName === 'default' || importedName === 'DatePicker') {
      return { component: 'DatePicker', consumedProps: new Set<string>() };
    }
    if (importedName === 'RangePicker') {
      return { component: 'DatePicker.RangePicker', consumedProps: new Set<string>() };
    }
    if (importedName === 'TimePicker') {
      return { component: 'TimePicker', consumedProps: new Set<string>() };
    }
    return null;
  }

  // 5. ming-ui barrel: ONLY MdAntDatePicker wraps antd; all other ming-ui components are custom APIs
  if (resolvedAbs === MING_UI_INDEX_ABS) {
    if (importedName === 'MdAntDatePicker') {
      return { component: 'DatePicker', consumedProps: new Set<string>() };
    }
    return null;
  }

  // 6. ming-ui/antd-components barrel or subpath
  if (resolvedAbs === ANTD_COMPONENTS_INDEX_ABS) {
    if (MING_UI_ANTD_COMPONENT_EXCLUSIONS.has(importedName)) return null;
    if (TRACKED_ANTD_EXPORTS.has(importedName)) {
      return { component: importedName, consumedProps: new Set<string>() };
    }
    return null;
  }
  if (resolvedAbs.startsWith(ANTD_COMPONENTS_DIR + path.sep)) {
    const relSub = path.relative(ANTD_COMPONENTS_DIR, resolvedAbs).split(path.sep)[0] ?? '';
    if (MING_UI_ANTD_COMPONENT_EXCLUSIONS.has(relSub)) return null;
    if (importedName === 'default' && TRACKED_ANTD_EXPORTS.has(relSub)) {
      return { component: relSub, consumedProps: new Set<string>() };
    }
    if (TRACKED_ANTD_EXPORTS.has(importedName)) {
      return { component: importedName, consumedProps: new Set<string>() };
    }
    return null;
  }

  // 7. Pass 1 cross-file styled(AntdComp) symbol table
  const exportedTable = crossFileStyledMap.get(resolvedAbs);
  if (exportedTable) {
    const hit = exportedTable.get(importedName);
    if (hit) {
      return { component: hit.component, consumedProps: new Set(hit.consumedProps) };
    }
  }

  return null;
}

function resolveExpressionToBinding(
  expr: t.Expression,
  localBindings: Map<string, BindingInfo>,
): BindingInfo | null {
  const chain = getMemberChain(expr);
  if (!chain || chain.length === 0) return null;
  const rootName = chain[0];
  if (!rootName) return null;
  const rootBinding = localBindings.get(rootName);
  if (!rootBinding) return null;
  if (chain.length === 1) return rootBinding;
  const fullComp = `${rootBinding.component}.${chain.slice(1).join('.')}`;
  if (COMPONENT_PROP_RULES[fullComp]) {
    return { component: fullComp, consumedProps: new Set(rootBinding.consumedProps) };
  }
  return null;
}

function collectLocalBindings(
  absFile: string,
  ast: t.File,
  crossFileStyledMap: Map<string, Map<string, BindingInfo>>,
): Map<string, BindingInfo> {
  const localBindings = new Map<string, BindingInfo>();

  // Step A: Direct top-level imports
  for (const stmt of ast.program.body) {
    if (stmt.type !== 'ImportDeclaration' || stmt.importKind === 'type') continue;
    const spec = stmt.source.value;
    for (const s of stmt.specifiers) {
      if (s.type === 'ImportSpecifier') {
        if (s.importKind === 'type') continue;
        const importedName = s.imported.type === 'Identifier' ? s.imported.name : s.imported.value;
        const info = resolveBindingFromImport(absFile, spec, importedName, crossFileStyledMap);
        if (info) localBindings.set(s.local.name, info);
      } else if (s.type === 'ImportDefaultSpecifier') {
        const info = resolveBindingFromImport(absFile, spec, 'default', crossFileStyledMap);
        if (info) localBindings.set(s.local.name, info);
      }
    }
  }

  if (localBindings.size === 0) return localBindings;

  // Step B: Local derivations (`styled(X)`, `const { RangePicker } = TimePicker`, `const R = TimePicker.RangePicker`)
  let grew = true;
  while (grew) {
    grew = false;
    traverse(ast, {
      VariableDeclarator(p: NodePath<t.VariableDeclarator>) {
        const { id, init } = p.node;
        if (!init) return;

        // Pattern 1: const Foo = styled(Bar)`...`
        if (id.type === 'Identifier' && !localBindings.has(id.name)) {
          const styledInfo = unwrapStyledExpression(init);
          if (styledInfo) {
            const targetBinding = resolveExpressionToBinding(styledInfo.target, localBindings);
            if (targetBinding) {
              localBindings.set(id.name, {
                component: targetBinding.component,
                consumedProps: new Set([...targetBinding.consumedProps, ...styledInfo.consumedProps]),
              });
              grew = true;
              return;
            }
          }
          // Pattern 2: const RangePicker = DatePicker.RangePicker
          const memberBinding = resolveExpressionToBinding(init, localBindings);
          if (memberBinding) {
            localBindings.set(id.name, {
              component: memberBinding.component,
              consumedProps: new Set(memberBinding.consumedProps),
            });
            grew = true;
            return;
          }
        }

        // Pattern 3: const { RangePicker, TimePicker: TP } = DatePicker
        if (id.type === 'ObjectPattern' && init.type === 'Identifier') {
          const base = localBindings.get(init.name);
          if (!base) return;
          for (const prop of id.properties) {
            if (prop.type !== 'ObjectProperty') continue;
            const keyName = getPropertyKeyName(prop.key as t.Expression, prop.computed);
            const localId = prop.value.type === 'Identifier' ? prop.value.name : null;
            if (!keyName || !localId || localBindings.has(localId)) continue;
            const subComp = `${base.component}.${keyName}`;
            if (COMPONENT_PROP_RULES[subComp]) {
              localBindings.set(localId, {
                component: subComp,
                consumedProps: new Set(base.consumedProps),
              });
              grew = true;
            }
          }
        }
      },
    });
  }

  return localBindings;
}

// ---- Pass 1: Cross-file styled(AntdComp) export symbol table ----

function buildCrossFileStyledMap(allFiles: string[]): Map<string, Map<string, BindingInfo>> {
  const crossFileMap = new Map<string, Map<string, BindingInfo>>();
  const candidateFiles: Array<{ absFile: string; ast: t.File }> = [];

  for (const absFile of allFiles) {
    const src = fs.readFileSync(absFile, 'utf8');
    if (!src.includes('styled') || !src.includes('export')) continue;
    const ast = parseSource(src);
    if (ast) candidateFiles.push({ absFile, ast });
  }

  let changed = true;
  while (changed) {
    changed = false;
    for (const { absFile, ast } of candidateFiles) {
      const localBindings = collectLocalBindings(absFile, ast, crossFileMap);
      let fileExports = crossFileMap.get(absFile);

      const recordExport = (exportName: string, info: BindingInfo): void => {
        if (!fileExports) {
          fileExports = new Map<string, BindingInfo>();
          crossFileMap.set(absFile, fileExports);
        }
        const existing = fileExports.get(exportName);
        if (!existing || existing.component !== info.component || existing.consumedProps.size !== info.consumedProps.size) {
          fileExports.set(exportName, info);
          changed = true;
        }
      };

      for (const stmt of ast.program.body) {
        // export const DrawerWrap = styled(Drawer)`...`
        if (stmt.type === 'ExportNamedDeclaration') {
          if (stmt.declaration?.type === 'VariableDeclaration') {
            for (const decl of stmt.declaration.declarations) {
              if (decl.id.type === 'Identifier') {
                const info = localBindings.get(decl.id.name);
                if (info) recordExport(decl.id.name, info);
              }
            }
          }
          if (!stmt.source) {
            for (const spec of stmt.specifiers) {
              if (spec.type === 'ExportSpecifier') {
                const localName = spec.local.type === 'Identifier' ? spec.local.name : spec.local.value;
                const info = localBindings.get(localName);
                const exportedName = spec.exported.type === 'Identifier' ? spec.exported.name : spec.exported.value;
                if (info) recordExport(exportedName, info);
              }
            }
          }
        }
        // export default styled(Drawer)`...` or export default DrawerWrap
        if (stmt.type === 'ExportDefaultDeclaration') {
          const decl = stmt.declaration;
          if (decl.type === 'Identifier') {
            const info = localBindings.get(decl.name);
            if (info) recordExport('default', info);
          } else if (decl.type !== 'FunctionDeclaration' && decl.type !== 'ClassDeclaration' && decl.type !== 'TSDeclareFunction') {
            const styledInfo = unwrapStyledExpression(decl as t.Expression);
            if (styledInfo) {
              const targetBinding = resolveExpressionToBinding(styledInfo.target, localBindings);
              if (targetBinding) {
                recordExport('default', {
                  component: targetBinding.component,
                  consumedProps: new Set([...targetBinding.consumedProps, ...styledInfo.consumedProps]),
                });
              }
            }
          }
        }
      }
    }
  }

  return crossFileMap;
}

// ---- Pass 2: Scope-aware JSX + Spread literal + Imperative call check ----

function isProgramLevelOrTrackedBinding(path: NodePath, rootName: string): boolean {
  const binding = path.scope.getBinding(rootName);
  if (!binding) return true;
  // Import bindings or top-level module variable declarations are valid tracked bindings;
  // local parameter / inner const shadowing a top-level Antd import is rejected.
  if (binding.kind === 'module') return true;
  return binding.scope.path.isProgram();
}

function checkObjectLiteralProps(
  objExpr: t.ObjectExpression,
  relFile: string,
  component: string,
  consumedProps: Set<string>,
  violations: Violation[],
): void {
  const rules = COMPONENT_PROP_RULES[component];
  if (!rules) return;
  for (const prop of objExpr.properties) {
    if (prop.type !== 'ObjectProperty') continue;
    const key = getPropertyKeyName(prop.key as t.Expression, prop.computed);
    if (!key || consumedProps.has(key)) continue;
    const rule = rules[key];
    if (rule) {
      violations.push({
        file: relFile,
        line: prop.loc?.start.line ?? 0,
        component,
        prop: key,
        severity: rule.severity,
        replacement: rule.replacement,
      });
    }
  }
}

function scanFileAst(
  absFile: string,
  ast: t.File,
  crossFileStyledMap: Map<string, Map<string, BindingInfo>>,
  violations: Violation[],
): void {
  const localBindings = collectLocalBindings(absFile, ast, crossFileStyledMap);
  if (localBindings.size === 0) return;

  const relFile = path.relative(ROOT, absFile).split(path.sep).join('/');

  traverse(ast, {
    JSXOpeningElement(p: NodePath<t.JSXOpeningElement>) {
      const chain = getMemberChain(p.node.name);
      if (!chain || chain.length === 0) return;
      const rootName = chain[0];
      if (!rootName) return;
      const rootBinding = localBindings.get(rootName);
      if (!rootBinding) return;
      if (!isProgramLevelOrTrackedBinding(p, rootName)) return;

      const component =
        chain.length === 1 ? rootBinding.component : `${rootBinding.component}.${chain.slice(1).join('.')}`;
      const rules = COMPONENT_PROP_RULES[component];
      if (!rules) return;

      for (const attr of p.node.attributes) {
        if (attr.type === 'JSXAttribute') {
          if (attr.name.type !== 'JSXIdentifier') continue;
          const propName = attr.name.name;
          if (rootBinding.consumedProps.has(propName)) continue;
          const rule = rules[propName];
          if (rule) {
            violations.push({
              file: relFile,
              line: attr.loc?.start.line ?? 0,
              component,
              prop: propName,
              severity: rule.severity,
              replacement: rule.replacement,
            });
          }
        } else if (attr.type === 'JSXSpreadAttribute') {
          const arg = attr.argument;
          if (arg.type === 'ObjectExpression') {
            checkObjectLiteralProps(arg, relFile, component, rootBinding.consumedProps, violations);
          } else if (arg.type === 'Identifier') {
            const spreadBinding = p.scope.getBinding(arg.name);
            if (
              spreadBinding &&
              spreadBinding.constant &&
              spreadBinding.path.isVariableDeclarator() &&
              spreadBinding.path.node.init?.type === 'ObjectExpression'
            ) {
              checkObjectLiteralProps(
                spreadBinding.path.node.init,
                relFile,
                component,
                rootBinding.consumedProps,
                violations,
              );
            }
          }
        }
      }
    },

    CallExpression(p: NodePath<t.CallExpression>) {
      const callee = p.node.callee;
      if (callee.type !== 'MemberExpression' || callee.computed || callee.property.type !== 'Identifier') return;
      if (callee.object.type !== 'Identifier') return;
      const objName = callee.object.name;
      const methodName = callee.property.name;
      const binding = localBindings.get(objName);
      if (!binding) return;
      if (!isProgramLevelOrTrackedBinding(p, objName)) return;

      let targetComponent: string | null = null;
      if (binding.component === 'Modal' && MODAL_IMPERATIVE_METHODS.has(methodName)) {
        targetComponent = 'Modal';
      } else if (binding.component === 'notification' && NOTIFICATION_IMPERATIVE_METHODS.has(methodName)) {
        targetComponent = 'notification';
      }
      if (!targetComponent) return;

      const firstArg = p.node.arguments[0];
      if (!firstArg) return;
      if (firstArg.type === 'ObjectExpression') {
        checkObjectLiteralProps(firstArg, relFile, targetComponent, binding.consumedProps, violations);
      } else if (firstArg.type === 'Identifier') {
        const argBinding = p.scope.getBinding(firstArg.name);
        if (
          argBinding &&
          argBinding.constant &&
          argBinding.path.isVariableDeclarator() &&
          argBinding.path.node.init?.type === 'ObjectExpression'
        ) {
          checkObjectLiteralProps(
            argBinding.path.node.init,
            relFile,
            targetComponent,
            binding.consumedProps,
            violations,
          );
        }
      }
    },
  });
}

function scanAllFiles(): {
  violations: Violation[];
  crossFileStyledMap: Map<string, Map<string, BindingInfo>>;
} {
  const allFiles = walkSourceFiles(SRC_DIR);
  const crossFileStyledMap = buildCrossFileStyledMap(allFiles);

  // Build quick substring needles for Pass 1 exported modules so we skip unrelated files fast
  const styledExportNeedles = new Set<string>();
  for (const [, exportsMap] of crossFileStyledMap) {
    for (const exportName of exportsMap.keys()) {
      if (exportName !== 'default') styledExportNeedles.add(exportName);
    }
  }
  const styledBaseNames = new Set<string>();
  for (const absFile of crossFileStyledMap.keys()) {
    styledBaseNames.add(path.basename(absFile, path.extname(absFile)));
  }

  const violations: Violation[] = [];

  for (const absFile of allFiles) {
    const src = fs.readFileSync(absFile, 'utf8');
    let mayReferenceAntd =
      src.includes('antd') || src.includes('mdAntPickers') || src.includes('MdAntDatePicker');

    if (!mayReferenceAntd) {
      for (const needle of styledExportNeedles) {
        if (src.includes(needle)) {
          mayReferenceAntd = true;
          break;
        }
      }
    }
    if (!mayReferenceAntd) {
      for (const base of styledBaseNames) {
        if (src.includes(base)) {
          mayReferenceAntd = true;
          break;
        }
      }
    }
    if (!mayReferenceAntd) continue;

    const ast = parseSource(src);
    if (!ast) continue;

    scanFileAst(absFile, ast, crossFileStyledMap, violations);
  }

  return { violations, crossFileStyledMap };
}

// ---- Execute gate, self-tests & unidirectional ratchet ----

const startMs = Date.now();
const { violations, crossFileStyledMap } = scanAllFiles();
const elapsedMs = Date.now() - startMs;

// Self-tests: verify Pass 1 cross-file styled discovery & Pass 2 zero-false-positive boundaries
{
  const widgetStyledAbs = path.join(SRC_DIR, 'pages/widgetConfig/widgetSetting/content/styled.ts');
  const stepsWrapAbs = path.join(SRC_DIR, 'pages/Admin/pay/components/StepsWrap.ts');
  assert.equal(crossFileStyledMap.get(widgetStyledAbs)?.get('DrawerWrap')?.component, 'Drawer');
  assert.equal(crossFileStyledMap.get(stepsWrapAbs)?.get('StepsWrap')?.component, 'Steps');

  const syntheticPos = parseSource(`
    import { Drawer, Modal, Select, notification } from 'antd';
    import { DrawerWrap } from '../widgetSetting/content/styled';
    const modalCfg = { destroyOnClose: true };
    export function Demo() {
      notification.open({ message: 'hi', btn: null });
      return (
        <>
          <Drawer visible width={300} />
          <DrawerWrap visible width={320} />
          <Modal {...modalCfg} />
          <Select showSearch filterOption={false} />
        </>
      );
    }
  `);
  assert.ok(syntheticPos);
  const posViolations: Violation[] = [];
  scanFileAst(
    path.join(SRC_DIR, 'pages/widgetConfig/content/__synthetic__.tsx'),
    syntheticPos,
    crossFileStyledMap,
    posViolations,
  );
  const posKeys = posViolations.map(v => `${v.component}.${v.prop}`).sort();
  assert.deepEqual(posKeys, [
    'Drawer.visible',
    'Drawer.visible',
    'Drawer.width',
    'Drawer.width',
    'Modal.destroyOnClose',
    'Select.filterOption',
    'notification.btn',
    'notification.message',
  ]);

  const syntheticNeg = parseSource(`
    import { Table, Collapse, Menu, Drawer as AntdDrawer, Steps } from 'antd';
    import { Popup, Modal as MobileModal } from 'antd-mobile';
    import { Dialog, Modal as MingModal } from 'ming-ui';
    import { Cascader, Tooltip } from 'ming-ui/antd-components';
    import styled from 'styled-components';
    const CustomSteps = styled(Steps)\`flex-direction: \${props => props.direction};\`;
    export function Safe() {
      const AntdDrawer = (_p: { visible?: boolean }) => null;
      return (
        <>
          <Table bordered />
          <Collapse bordered={false} />
          <Menu><Menu.SubMenu popupClassName="ok" /></Menu>
          <Cascader popupClassName="ok" onDropdownVisibleChange={() => {}} />
          <Tooltip overlayClassName="ok" />
          <Popup visible destroyOnClose bodyStyle={{}} />
          <MobileModal visible bodyStyle={{}} />
          <Dialog visible />
          <MingModal visible />
          <AntdDrawer visible />
          <CustomSteps direction="row" />
        </>
      );
    }
  `);
  assert.ok(syntheticNeg);
  const negViolations: Violation[] = [];
  scanFileAst(path.join(SRC_DIR, '__synthetic_safe__.tsx'), syntheticNeg, crossFileStyledMap, negViolations);
  assert.deepEqual(negViolations, []);
}

const whitelistKey = (file: string, component: string, prop: string): string => `${file}|${component}|${prop}`;
const observedCounts = new Map<string, Violation[]>();
for (const v of violations) {
  const key = whitelistKey(v.file, v.component, v.prop);
  const list = observedCounts.get(key) ?? [];
  list.push(v);
  observedCounts.set(key, list);
}

const whitelistMap = new Map<string, WhitelistEntry>();
for (const entry of RATCHET_WHITELIST) {
  whitelistMap.set(whitelistKey(entry.file, entry.component, entry.prop), entry);
}

const unwhitelistedErrors: string[] = [];
for (const [key, list] of observedCounts) {
  const entry = whitelistMap.get(key);
  if (!entry) {
    for (const v of list) {
      unwhitelistedErrors.push(
        `[${v.severity}] ${v.file}:${v.line} <${v.component} ${v.prop}> -> use ${v.replacement}`,
      );
    }
  } else if (list.length > entry.count) {
    unwhitelistedErrors.push(
      `[RATCHET OVERFLOW] ${entry.file} <${entry.component} ${entry.prop}> expected <= ${entry.count}, found ${list.length}`,
    );
  }
}

const staleWhitelistErrors: string[] = [];
for (const entry of RATCHET_WHITELIST) {
  const key = whitelistKey(entry.file, entry.component, entry.prop);
  const actualCount = observedCounts.get(key)?.length ?? 0;
  if (actualCount < entry.count) {
    staleWhitelistErrors.push(
      `[STALE WHITELIST] ${entry.file} <${entry.component} ${entry.prop}> expected ${entry.count}, found ${actualCount}. Please shrink/remove this entry from RATCHET_WHITELIST.`,
    );
  }
}

assert.equal(
  unwhitelistedErrors.length,
  0,
  `Found ${unwhitelistedErrors.length} forbidden Antd 6 prop usage(s):\n${unwhitelistedErrors.join('\n')}`,
);
assert.equal(
  staleWhitelistErrors.length,
  0,
  `Found ${staleWhitelistErrors.length} stale ratchet whitelist entry(ies):\n${staleWhitelistErrors.join('\n')}`,
);

console.log(
  `antd6PropsGate passed in ${elapsedMs}ms (0 unwhitelisted violations; ${RATCHET_WHITELIST.length} byte-locked ratchet entry verified)`,
);
