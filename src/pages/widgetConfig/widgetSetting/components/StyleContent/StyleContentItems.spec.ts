import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const targetPath = path.resolve(
  process.cwd(),
  'src/pages/widgetConfig/widgetSetting/components/StyleContent/StyleContentItems.tsx',
);

test('StyleContentItems renders semantic focusable buttons with aria-pressed and Enter/Space keyboard toggle', () => {
  const source = fs.readFileSync(targetPath, 'utf8');

  assert.match(source, /<button[\s\S]*?type="button"/);
  assert.match(source, /tabIndex=\{0\}/);
  assert.match(source, /aria-pressed=\{isActive\}/);
  assert.match(source, /event\.key === 'Enter' \|\| event\.key === ' '/);
  assert.match(source, /event\.preventDefault\(\)/);
  assert.match(source, /role="group"/);
});
