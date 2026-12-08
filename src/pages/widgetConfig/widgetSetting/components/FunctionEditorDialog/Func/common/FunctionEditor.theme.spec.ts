import type { ReactNode } from 'react';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const React: typeof import('react') = require('react');
const { transformFileSync }: import('../../../../../../../../scripts/spec-harness').SpecHarness =
  require('../../../../../../../../scripts/spec-harness.ts');

const editorPath = path.resolve(
  process.cwd(),
  'src/pages/widgetConfig/widgetSetting/components/FunctionEditorDialog/Func/common/FunctionEditor.tsx',
);

test('FunctionEditor mounts defaultHighlightStyle fallback only for light-mode javascript editor', () => {
  const source = fs.readFileSync(editorPath, 'utf8');

  assert.match(source, /const\s*\{\s*HighlightStyle,\s*defaultHighlightStyle,\s*syntaxHighlighting\s*\}\s*=\s*language/);
  assert.match(
    source,
    /this\.type === 'javascript'\s*\?\s*syntaxHighlighting\(defaultHighlightStyle,\s*\{\s*fallback:\s*true\s*\}\)\s*:\s*\[\]/,
  );
  assert.match(source, /dark\s*\?\s*syntaxHighlighting\(darkStyle\)\s*:\s*lightHighlight/);
});

test('CM6 React tags use the shared root and unmount once after the current turn', async () => {
  const mounts: Array<{ content?: ReactNode; unmounts: number }> = [];
  const doc = { createElement: () => ({ classList: { add: () => {} } }) };
  const dependencies = (id: string) => {
    if (['react', 'react/jsx-runtime', 'lodash', 'classnames', 'prop-types'].includes(id)) return require(id);
    if (id === 'src/common/theme/createRootWithAntdConfig') {
      return () => {
        const mount: (typeof mounts)[number] = { unmounts: 0 };
        mounts.push(mount);
        return { render: (content: ReactNode) => (mount.content = content), unmount: () => mount.unmounts++ };
      };
    }
    if (id === './formulaMarks') return { computeFormulaMarks: () => ({ marks: [{ kind: 'control', id: 'field' }], errors: [] }) };
    if (id === './enum') return { MODE: { TEXT: 'text' } };
    return {};
  };
  const load = (file: string, expose = '') => {
    const compiled = transformFileSync(file);
    assert.ok(compiled?.code);
    const output = { exports: {} as Record<string, unknown> };
    new Function('module', 'exports', 'require', 'document', 'window', compiled.code + expose)(
      output, output.exports, dependencies, doc, {},
    );
    return output.exports;
  };

  class WidgetType {}
  const tag = React.createElement('span', null, 'Field');
  type Widget = { toDOM: () => unknown; destroy(node: unknown): void };
  const cm = {
    state: { StateField: { define: (field: unknown) => field }, Annotation: { define: () => ({}) } },
    view: {
      WidgetType,
      Decoration: {
        replace: ({ widget }: { widget: Widget }) => ({ range: () => widget }),
        set: (widgets: Widget[]) => widgets,
      },
    },
  };
  const formula = load(editorPath)['default'] as { prototype: { marksField(): { create(state: unknown): Widget[] } } };
  const [formulaTag] = formula.prototype.marksField.call({
    codeMirror: () => cm,
    renderTag: () => tag,
    reportError: () => {},
  }).create({ doc: '' });
  assert.ok(formulaTag);

  const tagTextareaPath = path.resolve(process.cwd(), 'src/ming-ui/components/TagTextarea/TagTextarea.tsx');
  const createTagWidget = load(tagTextareaPath, '\nexports.initCmGlobals = initCmGlobals;')['initCmGlobals'] as
    (modules: typeof cm) => new (owner: unknown, mark: unknown) => Widget;
  const TagWidget = createTagWidget(cm);
  const textareaTag = new TagWidget({ props: { renderTag: () => tag } }, { kind: 'tag', tag: 'field' });

  for (const widget of [formulaTag, textareaTag]) {
    const dom = widget.toDOM();
    const mount = mounts.at(-1);
    assert.ok(mount?.content);
    widget.destroy(dom);
    widget.destroy(dom);
    assert.equal(mount.unmounts, 0);
    await Promise.resolve();
    assert.equal(mount.unmounts, 1);
  }
  assert.equal(mounts.length, 2);
});
