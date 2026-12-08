/**
 * Permanent zero-whitelist React 19 removed-API AST gate across src/.
 *
 * Prevents regressions of syntax/APIs removed or silently ignored in React 19:
 *   1. Function/HOC component `.defaultProps = ...` or `Object.assign(X, { defaultProps })`
 *   2. Class component non-static instance property `defaultProps = ...`
 *   3. String `ref="..."` (including `ref={'...'}` / `ref={`...`}`)
 *   4. `this.refs` access
 *   5. Removed `react-dom` APIs (`findDOMNode`, `unmountComponentAtNode`,
 *      `unstable_renderSubtreeIntoContainer`)
 *   6. Non-block assignment arrow callbacks on JSX `ref` / `manualRef`
 *      (e.g. `ref={el => (this.el = el)}`, which returns a DOM element instead of void/cleanup)
 */
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const parser: typeof import('@babel/parser') = require('@babel/parser');

type AstNode = {
  type?: string;
  loc?: { start?: { line?: number; column?: number } };
  [key: string]: unknown;
};

type ViolationKind =
  | 'function-default-props'
  | 'non-static-class-default-props'
  | 'string-ref'
  | 'this-refs'
  | 'removed-react-dom-api'
  | 'assignment-callback-ref';

interface Violation {
  file: string;
  line: number;
  kind: ViolationKind;
  detail: string;
}

const ROOT = path.resolve(__dirname, '../..');
const SRC_DIR = path.join(ROOT, 'src');

const REMOVED_REACT_DOM_APIS = new Set([
  'findDOMNode',
  'unmountComponentAtNode',
  'unstable_renderSubtreeIntoContainer',
]);

const CALLBACK_REF_ATTRS = new Set(['ref', 'manualRef']);

const FAST_PREFILTER =
  /\b(?:defaultProps|refs|findDOMNode|unmountComponentAtNode|unstable_renderSubtreeIntoContainer)\b|\b(?:ref|manualRef)\s*=/;

function walkSourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'library' && path.resolve(dir) === SRC_DIR) continue;
      walkSourceFiles(fullPath, out);
    } else if (/\.(?:ts|tsx|js|jsx)$/.test(entry.name) && !/\.spec\.[^.]+$/.test(entry.name)) {
      out.push(fullPath);
    }
  }
  return out;
}

function getKeyName(node: AstNode | null | undefined, computed?: boolean): string | null {
  if (!node || typeof node !== 'object') return null;
  if (!computed && node.type === 'Identifier' && typeof node.name === 'string') {
    return node.name;
  }
  if (node.type === 'StringLiteral' && typeof node.value === 'string') {
    return node.value;
  }
  return null;
}

function unwrapExpr(node: AstNode | null | undefined): AstNode | null {
  let cur = node ?? null;
  while (
    cur &&
    (cur.type === 'ParenthesizedExpression' ||
      cur.type === 'TSAsExpression' ||
      cur.type === 'TSTypeAssertion' ||
      cur.type === 'TSNonNullExpression' ||
      cur.type === 'TSSatisfiesExpression')
  ) {
    cur = (cur.expression as AstNode | undefined) ?? null;
  }
  return cur;
}

function containsAssignmentExpr(node: AstNode | null | undefined): boolean {
  const expr = unwrapExpr(node);
  if (!expr) return false;
  if (expr.type === 'AssignmentExpression') return true;
  if (expr.type === 'LogicalExpression') {
    return (
      containsAssignmentExpr(expr.left as AstNode | undefined) ||
      containsAssignmentExpr(expr.right as AstNode | undefined)
    );
  }
  if (expr.type === 'ConditionalExpression') {
    return (
      containsAssignmentExpr(expr.consequent as AstNode | undefined) ||
      containsAssignmentExpr(expr.alternate as AstNode | undefined)
    );
  }
  if (expr.type === 'SequenceExpression' && Array.isArray(expr.expressions)) {
    return (expr.expressions as AstNode[]).some(containsAssignmentExpr);
  }
  return false;
}

function isRequireReactDom(node: AstNode | null | undefined): boolean {
  const expr = unwrapExpr(node);
  if (!expr || expr.type !== 'CallExpression') return false;
  const callee = expr.callee as AstNode | undefined;
  const args = expr.arguments as AstNode[] | undefined;
  if (!callee || callee.type !== 'Identifier' || callee.name !== 'require') return false;
  const first = args?.[0];
  return (
    !!first &&
    first.type === 'StringLiteral' &&
    typeof first.value === 'string' &&
    (first.value === 'react-dom' || first.value.startsWith('react-dom/'))
  );
}

function getLine(node: AstNode | null | undefined): number {
  return node?.loc?.start?.line ?? 0;
}

function parseFile(code: string, filename: string): AstNode {
  const isPureTs = /\.ts$/i.test(filename);
  const isTs = /\.tsx?$/i.test(filename);
  const plugins: import('@babel/parser').ParserPlugin[] = ['decorators-legacy'];
  if (!isPureTs) plugins.push('jsx');
  if (isTs) plugins.push('typescript');

  return parser.parse(code, {
    sourceType: 'unambiguous',
    errorRecovery: true,
    plugins,
  }) as unknown as AstNode;
}

function scanSource(code: string, fileLabel: string): Violation[] {
  if (!FAST_PREFILTER.test(code)) return [];

  const ast = parseFile(code, fileLabel);
  const violations: Violation[] = [];
  const classBindings = new Set<string>();
  const pendingDefaultPropsChecks: Array<{ targetName: string | null; line: number; detail: string }> = [];

  function visit(node: unknown): void {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      for (const item of node) visit(item);
      return;
    }
    const n = node as AstNode;
    const type = n.type;

    if (type === 'ClassDeclaration') {
      const id = n.id as AstNode | undefined;
      if (id?.type === 'Identifier' && typeof id.name === 'string') {
        classBindings.add(id.name);
      }
    } else if (type === 'VariableDeclarator') {
      const id = n.id as AstNode | undefined;
      const init = unwrapExpr(n.init as AstNode | undefined);
      if (id?.type === 'Identifier' && typeof id.name === 'string' && init?.type === 'ClassExpression') {
        classBindings.add(id.name);
      }
      if (id?.type === 'ObjectPattern' && isRequireReactDom(init)) {
        const props = id.properties as AstNode[] | undefined;
        for (const prop of props ?? []) {
          if (prop.type === 'ObjectProperty') {
            const keyName = getKeyName(prop.key as AstNode | undefined, Boolean(prop.computed));
            if (keyName && REMOVED_REACT_DOM_APIS.has(keyName)) {
              violations.push({
                file: fileLabel,
                line: getLine(prop),
                kind: 'removed-react-dom-api',
                detail: `require('react-dom').${keyName}`,
              });
            }
          }
        }
      }
    } else if (type === 'ClassProperty' || type === 'PropertyDefinition') {
      if (!n.static) {
        const keyName = getKeyName(n.key as AstNode | undefined, Boolean(n.computed));
        if (keyName === 'defaultProps') {
          violations.push({
            file: fileLabel,
            line: getLine(n),
            kind: 'non-static-class-default-props',
            detail: 'instance field defaultProps is ignored by React; use static defaultProps',
          });
        }
      }
    } else if (type === 'AssignmentExpression') {
      const left = n.left as AstNode | undefined;
      if (left?.type === 'MemberExpression') {
        const propName = getKeyName(left.property as AstNode | undefined, Boolean(left.computed));
        if (propName === 'defaultProps') {
          const obj = unwrapExpr(left.object as AstNode | undefined);
          const targetName = obj?.type === 'Identifier' && typeof obj.name === 'string' ? obj.name : null;
          pendingDefaultPropsChecks.push({
            targetName,
            line: getLine(n),
            detail: `${targetName ?? '<expr>'}.defaultProps = ...`,
          });
        }
      }
    } else if (type === 'CallExpression') {
      const callee = unwrapExpr(n.callee as AstNode | undefined);
      const args = (n.arguments as AstNode[] | undefined) ?? [];

      // Object.assign(Component, { defaultProps: ... })
      if (callee?.type === 'MemberExpression') {
        const obj = unwrapExpr(callee.object as AstNode | undefined);
        const propName = getKeyName(callee.property as AstNode | undefined, Boolean(callee.computed));
        if (obj?.type === 'Identifier' && obj.name === 'Object' && propName === 'assign' && args.length >= 2) {
          const first = unwrapExpr(args[0]);
          const targetName = first?.type === 'Identifier' && typeof first.name === 'string' ? first.name : null;
          for (let i = 1; i < args.length; i++) {
            const arg = unwrapExpr(args[i]);
            if (arg?.type !== 'ObjectExpression') continue;
            const properties = (arg.properties as AstNode[] | undefined) ?? [];
            for (const prop of properties) {
              if (prop.type === 'ObjectProperty' || prop.type === 'ObjectMethod') {
                const keyName = getKeyName(prop.key as AstNode | undefined, Boolean(prop.computed));
                if (keyName === 'defaultProps') {
                  pendingDefaultPropsChecks.push({
                    targetName,
                    line: getLine(prop),
                    detail: `Object.assign(${targetName ?? '<expr>'}, { defaultProps })`,
                  });
                }
              }
            }
          }
        }
        if (propName && REMOVED_REACT_DOM_APIS.has(propName)) {
          violations.push({
            file: fileLabel,
            line: getLine(n),
            kind: 'removed-react-dom-api',
            detail: `call .${propName}()`,
          });
        }
      } else if (
        callee?.type === 'Identifier' &&
        typeof callee.name === 'string' &&
        REMOVED_REACT_DOM_APIS.has(callee.name)
      ) {
        violations.push({
          file: fileLabel,
          line: getLine(n),
          kind: 'removed-react-dom-api',
          detail: `call ${callee.name}()`,
        });
      }
    } else if (type === 'ImportDeclaration') {
      const source = n.source as AstNode | undefined;
      if (
        source?.type === 'StringLiteral' &&
        typeof source.value === 'string' &&
        (source.value === 'react-dom' || source.value.startsWith('react-dom/'))
      ) {
        const specifiers = (n.specifiers as AstNode[] | undefined) ?? [];
        for (const spec of specifiers) {
          if (spec.type === 'ImportSpecifier') {
            const imported = spec.imported as AstNode | undefined;
            const importedName = getKeyName(imported, false);
            if (importedName && REMOVED_REACT_DOM_APIS.has(importedName)) {
              violations.push({
                file: fileLabel,
                line: getLine(spec),
                kind: 'removed-react-dom-api',
                detail: `import { ${importedName} } from '${source.value}'`,
              });
            }
          }
        }
      }
    } else if (type === 'MemberExpression') {
      const obj = unwrapExpr(n.object as AstNode | undefined);
      const propName = getKeyName(n.property as AstNode | undefined, Boolean(n.computed));
      if (obj?.type === 'ThisExpression' && propName === 'refs') {
        violations.push({
          file: fileLabel,
          line: getLine(n),
          kind: 'this-refs',
          detail: 'this.refs is removed in React 19',
        });
      }
      if (
        obj?.type === 'Identifier' &&
        typeof obj.name === 'string' &&
        /^ReactDOM$/i.test(obj.name) &&
        propName &&
        REMOVED_REACT_DOM_APIS.has(propName)
      ) {
        violations.push({
          file: fileLabel,
          line: getLine(n),
          kind: 'removed-react-dom-api',
          detail: `${obj.name}.${propName}`,
        });
      }
    } else if (type === 'JSXAttribute') {
      const attrNameNode = n.name as AstNode | undefined;
      const attrName =
        attrNameNode?.type === 'JSXIdentifier' && typeof attrNameNode.name === 'string'
          ? attrNameNode.name
          : null;
      const value = n.value as AstNode | undefined;

      if (attrName === 'ref' && value) {
        if (value.type === 'StringLiteral') {
          violations.push({
            file: fileLabel,
            line: getLine(n),
            kind: 'string-ref',
            detail: `ref="${String(value.value)}"`,
          });
        } else if (value.type === 'JSXExpressionContainer') {
          const expr = unwrapExpr(value.expression as AstNode | undefined);
          if (
            expr?.type === 'StringLiteral' ||
            (expr?.type === 'TemplateLiteral' &&
              Array.isArray(expr.expressions) &&
              expr.expressions.length === 0)
          ) {
            violations.push({
              file: fileLabel,
              line: getLine(n),
              kind: 'string-ref',
              detail: 'string literal ref expression',
            });
          }
        }
      }

      if (attrName && CALLBACK_REF_ATTRS.has(attrName) && value?.type === 'JSXExpressionContainer') {
        const expr = unwrapExpr(value.expression as AstNode | undefined);
        if (expr?.type === 'ArrowFunctionExpression') {
          const body = expr.body as AstNode | undefined;
          if (body && body.type !== 'BlockStatement' && containsAssignmentExpr(body)) {
            violations.push({
              file: fileLabel,
              line: getLine(n),
              kind: 'assignment-callback-ref',
              detail: `${attrName} arrow callback returns assignment expression`,
            });
          }
        }
      }
    }

    for (const key of Object.keys(n)) {
      if (key === 'loc' || key === 'start' || key === 'end' || key === 'leadingComments' || key === 'trailingComments') {
        continue;
      }
      visit(n[key]);
    }
  }

  visit(ast.program);

  for (const check of pendingDefaultPropsChecks) {
    if (!check.targetName || !classBindings.has(check.targetName)) {
      violations.push({
        file: fileLabel,
        line: check.line,
        kind: 'function-default-props',
        detail: check.detail,
      });
    }
  }

  return violations;
}

function runSyntheticTests(): void {
  // Positive cases (must be intercepted)
  const badCases: Array<[string, string, ViolationKind]> = [
    [
      'function component defaultProps assignment',
      `function Card({ title }) { return <div>{title}</div>; }\nCard.defaultProps = { title: 'x' };`,
      'function-default-props',
    ],
    [
      'memo/forwardRef defaultProps assignment',
      `const Box = React.memo(function Box({ a }) { return <div />; });\nBox.defaultProps = { a: 1 };`,
      'function-default-props',
    ],
    [
      'Object.assign defaultProps on non-class',
      `const Btn = () => <button />;\nObject.assign(Btn, { defaultProps: { size: 'sm' } });`,
      'function-default-props',
    ],
    [
      'non-static class defaultProps instance property',
      `class Panel extends React.Component { defaultProps = { open: true }; render() { return null; } }`,
      'non-static-class-default-props',
    ],
    [
      'JSX string ref attribute',
      `const el = <div ref="root" />;`,
      'string-ref',
    ],
    [
      'JSX string expression ref',
      `const el = <div ref={'root'} />;`,
      'string-ref',
    ],
    [
      'this.refs access',
      `class Old extends React.Component { focus() { return this.refs.input; } }`,
      'this-refs',
    ],
    [
      'removed react-dom import findDOMNode',
      `import { findDOMNode } from 'react-dom';\nexport const x = findDOMNode;`,
      'removed-react-dom-api',
    ],
    [
      'removed ReactDOM.unmountComponentAtNode call',
      `ReactDOM.unmountComponentAtNode(node);`,
      'removed-react-dom-api',
    ],
    [
      'removed unstable_renderSubtreeIntoContainer call',
      `import { unstable_renderSubtreeIntoContainer } from 'react-dom';\nunstable_renderSubtreeIntoContainer(a, b, c);`,
      'removed-react-dom-api',
    ],
    [
      'JSX ref non-block assignment arrow callback',
      `const el = <input ref={node => (this.input = node)} />;`,
      'assignment-callback-ref',
    ],
    [
      'JSX manualRef non-block assignment arrow callback',
      `const el = <Input manualRef={node => (ref.current = node)} />;`,
      'assignment-callback-ref',
    ],
  ];

  for (const [label, snippet, expectedKind] of badCases) {
    const found = scanSource(snippet, 'synthetic.tsx');
    assert.ok(
      found.some(v => v.kind === expectedKind),
      `Expected synthetic violation "${expectedKind}" for [${label}], got: ${JSON.stringify(found)}`,
    );
  }

  // Negative cases (must produce zero violations)
  const goodCases: Array<[string, string]> = [
    [
      'class static defaultProps',
      `class Modal extends React.Component { static defaultProps = { visible: false }; render() { return null; } }`,
    ],
    [
      'class external defaultProps on ClassDeclaration',
      `class Legacy extends React.Component { render() { return null; } }\nLegacy.defaultProps = { visible: false };`,
    ],
    [
      'class expression external Object.assign defaultProps',
      `const Legacy = class extends React.Component { render() { return null; } };\nObject.assign(Legacy, { defaultProps: { visible: false } });`,
    ],
    [
      'function component parameter defaults',
      `function Card({ title = 'ok' }: { title?: string }) { return <div>{title}</div>; }`,
    ],
    [
      'block-body ref and manualRef callbacks',
      `const el = <><div ref={node => { this.el = node; }} /><Input manualRef={node => { ref.current = node; }} /></>;`,
    ],
    [
      'React 19 cleanup-returning ref callback',
      `const el = <div ref={node => () => { node?.blur(); }} />;`,
    ],
    [
      'modern createRoot / createPortal from react-dom',
      `import { createPortal } from 'react-dom';\nimport { createRoot } from 'react-dom/client';\nexport { createPortal, createRoot };`,
    ],
  ];

  for (const [label, snippet] of goodCases) {
    const found = scanSource(snippet, 'synthetic.tsx');
    assert.deepEqual(found, [], `Expected zero violations for valid case [${label}], got: ${JSON.stringify(found)}`);
  }
}

function runRepoScan(): void {
  const files = walkSourceFiles(SRC_DIR);
  assert.ok(files.length > 4000, `Expected > 4000 source files under src/, got ${files.length}`);

  const violations: Violation[] = [];
  for (const file of files) {
    const code = fs.readFileSync(file, 'utf8');
    const rel = path.relative(ROOT, file);
    const hits = scanSource(code, rel);
    for (const hit of hits) violations.push(hit);
  }

  assert.equal(
    violations.length,
    0,
    `React 19 removed-API gate failed with ${violations.length} violation(s):\n` +
      violations.map(v => `  - ${v.file}:${v.line} [${v.kind}] ${v.detail}`).join('\n'),
  );
  console.log(`  ✓ scanned ${files.length} src files with 0 React 19 removed-API violations`);
}

function main(): void {
  runSyntheticTests();
  console.log('  ✓ synthetic positive & negative AST gate tests passed');
  runRepoScan();
}

main();
