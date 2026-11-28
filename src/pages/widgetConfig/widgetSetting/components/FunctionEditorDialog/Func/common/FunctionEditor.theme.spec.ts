import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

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
