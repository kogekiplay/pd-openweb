const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { readFileSync }: typeof import('node:fs') = require('node:fs');
const { resolve }: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const less: typeof import('less') = require('less');

const REPO_ROOT = resolve(__dirname, '../../../../../..');
const BASIC_CSS_PATH = resolve(REPO_ROOT, 'src/common/mdcss/basic.css');
const RECORD_INFO_LESS_PATH = resolve(REPO_ROOT, 'src/pages/worksheet/common/recordInfo/RecordInfo.less');
const CELL_CONTROLS_LESS_PATH = resolve(REPO_ROOT, 'src/pages/worksheet/components/CellControls/CellControls.less');
const PRIMITIVES_LESS_PATH = resolve(REPO_ROOT, 'src/desktopModern/styles/primitives.less');

function extractRuleBlock(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
  const match = css.match(new RegExp(`${escaped}\\s*\\{([^{}]*)\\}`));
  assert.ok(match, `Expected CSS rule block for selector: ${selector}`);
  return match[1];
}

test('basic.css defines global .recordCustomButton and .customButtonConfirm rules in pure standard CSS', () => {
  const basicCss = readFileSync(BASIC_CSS_PATH, 'utf8');

  // Pure standard CSS: no // line comments and no Less & nesting syntax
  const withoutUrlsAndComments = basicCss.replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\([^)]*\)/g, '');
  assert.doesNotMatch(withoutUrlsAndComments, /(?:^|[\s;{}])\/\//m, 'basic.css must not contain // comments');

  const migratedStart = basicCss.indexOf('.recordCustomButton.ming.Button {');
  const migratedEnd = basicCss.indexOf('.ming.Input:not(.ant-input):not(.ant-input-affix-wrapper) {');
  assert.ok(migratedStart > -1 && migratedEnd > migratedStart, 'Expected migrated custom button section in basic.css');
  const migratedSection = basicCss.slice(migratedStart, migratedEnd);
  assert.doesNotMatch(migratedSection, /&/, 'Migrated custom button CSS must not use Less & nesting');

  // Verify no nested braces inside migrated rules (flat CSS blocks only)
  const strippedMigrated = migratedSection.replace(/\/\*[\s\S]*?\*\//g, '');
  let braceDepth = 0;
  for (const ch of strippedMigrated) {
    if (ch === '{') {
      braceDepth += 1;
      assert.ok(braceDepth <= 1, 'Migrated custom button CSS must not use nested blocks');
    } else if (ch === '}') {
      braceDepth -= 1;
      assert.ok(braceDepth >= 0, 'Unbalanced closing brace in migrated custom button CSS');
    }
  }
  assert.equal(braceDepth, 0, 'Unclosed brace in migrated custom button CSS');

  // Base rule & descendants
  const baseBlock = extractRuleBlock(migratedSection, '.recordCustomButton.ming.Button');
  assert.match(baseBlock, /position:\s*relative;/);
  assert.match(baseBlock, /overflow:\s*hidden;/);
  assert.match(baseBlock, /font-weight:\s*bold;/);
  assert.match(baseBlock, /padding:\s*0 var\(--space-4\) !important;/);
  assert.match(baseBlock, /height:\s*34px !important;/);
  assert.match(baseBlock, /min-width:\s*72px;/);
  assert.match(baseBlock, /line-height:\s*32px !important;/);
  assert.match(baseBlock, /color:\s*var\(--color-primary-text\);/);
  assert.match(baseBlock, /border-color:\s*var\(--color-primary\);/);
  assert.match(baseBlock, /box-shadow:\s*none;/);
  assert.match(baseBlock, /transition:\s*none;/);
  assert.match(baseBlock, /vertical-align:\s*middle;/);
  assert.match(baseBlock, /display:\s*inline-block;/);

  const contentBlock = extractRuleBlock(migratedSection, '.recordCustomButton.ming.Button .content');
  assert.match(contentBlock, /display:\s*flex;/);

  const contentIconBlock = extractRuleBlock(migratedSection, '.recordCustomButton.ming.Button .content i');
  assert.match(contentIconBlock, /width:\s*20px;/);

  const contentSpanBlock = extractRuleBlock(migratedSection, '.recordCustomButton.ming.Button .content span');
  assert.match(contentSpanBlock, /flex:\s*1;/);

  const iconBlock = extractRuleBlock(migratedSection, '.recordCustomButton.ming.Button .icon:not(svg)');
  assert.match(iconBlock, /font-size:\s*var\(--font-xl\);/);
  assert.match(iconBlock, /margin-right:\s*var\(--space-1\);/);

  // Hover guards prevent hover overlay on both :disabled and .Button--disabled
  const hoverBlock = extractRuleBlock(
    migratedSection,
    '.recordCustomButton.ming.Button:not(:disabled):not(.Button--disabled):hover::before',
  );
  assert.match(hoverBlock, /background-color:\s*var\(--color-overlay-ink-5\);/);

  const transparentHoverBlock = extractRuleBlock(
    migratedSection,
    '.recordCustomButton.ming.Button.transparentButton:not(:disabled):not(.Button--disabled):hover::before',
  );
  assert.match(transparentHoverBlock, /background-color:\s*var\(--color-overlay-ink-2\);/);

  // Disabled rule with three !important overrides for both :disabled and .Button--disabled
  const disabledBlock = extractRuleBlock(
    migratedSection,
    '.recordCustomButton.ming.Button:disabled, .recordCustomButton.ming.Button.Button--disabled',
  );
  assert.match(disabledBlock, /color:\s*var\(--color-text-disabled\) !important;/);
  assert.match(disabledBlock, /background-color:\s*var\(--color-border-secondary\) !important;/);
  assert.match(disabledBlock, /border-color:\s*var\(--color-border-secondary\) !important;/);

  // Confirm dialog rules
  const confirmTitleBlock = extractRuleBlock(migratedSection, '.customButtonConfirm .mui-dialog-default-title');
  assert.match(confirmTitleBlock, /line-height:\s*1\.3em;/);

  const confirmBodyBlock = extractRuleBlock(migratedSection, '.customButtonConfirmDialog .mui-dialog-body');
  assert.match(confirmBodyBlock, /overflow:\s*initial !important;/);
});

test('RecordInfo.less no longer defines .recordCustomButton or .customButtonConfirm* and compiles cleanly', async () => {
  const recordInfoLess = readFileSync(RECORD_INFO_LESS_PATH, 'utf8');

  assert.doesNotMatch(recordInfoLess, /\.recordCustomButton\.ming\.Button/);
  assert.doesNotMatch(recordInfoLess, /\.customButtonConfirm(?:Dialog)?\b/);
  assert.match(recordInfoLess, /@keyframes rotate/);
  assert.match(recordInfoLess, /\.DropdownPrintTrigger/);

  const compiled = await less.render(recordInfoLess, { filename: RECORD_INFO_LESS_PATH });
  assert.ok(compiled.css.length > 0, 'Expected RecordInfo.less to compile to non-empty CSS');
  assert.doesNotMatch(compiled.css, /\.recordCustomButton\b/);
  assert.doesNotMatch(compiled.css, /\.customButtonConfirm(?:Dialog)?\b/);
});

test('CellControls.less compiles cleanly and preserves compact operates button padding, font-weight, and vertical centering', async () => {
  const cellControlsLess = readFileSync(CELL_CONTROLS_LESS_PATH, 'utf8');
  const compiled = await less.render(cellControlsLess, { filename: CELL_CONTROLS_LESS_PATH });
  assert.ok(compiled.css.length > 0, 'Expected CellControls.less to compile to non-empty CSS');

  const operatesAutosizeBlock = extractRuleBlock(compiled.css, '.control-operates:not(.baseColumnHead) > .autosize');
  assert.match(operatesAutosizeBlock, /display:\s*flex;/);
  assert.match(operatesAutosizeBlock, /align-items:\s*center;/);

  const operatesInlineBlock = extractRuleBlock(
    compiled.css,
    '.control-operates:not(.baseColumnHead) .customButtonsCon > .InlineBlock',
  );
  assert.match(operatesInlineBlock, /display:\s*inline-flex !important;/);
  assert.match(operatesInlineBlock, /align-items:\s*center;/);

  const operatesButtonBlock = extractRuleBlock(
    compiled.css,
    '.control-operates:not(.baseColumnHead) .ming.Button.isOperates',
  );
  assert.match(operatesButtonBlock, /font-weight:\s*500 !important;/);

  const operatesPaddingBlock = extractRuleBlock(
    compiled.css,
    '.control-operates:not(.baseColumnHead) .ming.Button.isOperates:not(.operates-icon):not(.groupStyle-icon):not(.moreButtons)',
  );
  assert.match(operatesPaddingBlock, /padding:\s*0 6px !important;/);
});

test('primitives.less compiles cleanly and removes default Antd 6 button drop shadow without affecting focus-visible', async () => {
  const primitivesLess = readFileSync(PRIMITIVES_LESS_PATH, 'utf8');
  const compiled = await less.render(primitivesLess, { filename: PRIMITIVES_LESS_PATH });
  assert.ok(compiled.css.length > 0, 'Expected primitives.less to compile to non-empty CSS');

  const btnResetBlock = extractRuleBlock(compiled.css, "html[data-pd-desktop='1'] .ant-btn:not(:focus-visible)");
  assert.match(btnResetBlock, /box-shadow:\s*none;/);
});
