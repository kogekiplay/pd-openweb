const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { transformFileSync }: import('../../../../scripts/spec-harness').SpecHarness = require('../../../../scripts/spec-harness.ts');

interface RelationControlExports {
  mergeRelationControl: (control?: Record<string, unknown>, data?: Record<string, unknown>) => Record<string, unknown>;
  getRelationCoverControlId: (control?: Record<string, unknown>) => string | undefined;
  isUnsupportedRelationCardControl: (control?: Record<string, unknown>) => boolean;
  getRelationTitleAdvancedSetting: (args: {
    relationAdvancedSetting?: Record<string, unknown>;
    sourceAdvancedSetting?: Record<string, unknown>;
    titleAdvancedSetting?: Record<string, unknown>;
    sourceControlType?: number;
  }) => Record<string, unknown>;
  getRelationCardPrintConfig: (
    control?: Record<string, unknown>,
    showControlIds?: string[],
    titleControlId?: string,
  ) => {
    showControlsList: Array<Record<string, unknown>>;
    coverControlId?: string;
    hasCoverControl: boolean;
  };
}

function loadRelationControl(): RelationControlExports {
  const compiled = transformFileSync(path.join(__dirname, 'relationControl.ts'), {
    babelrc: false,
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(compiled?.code);
  const mod: { exports: Partial<RelationControlExports> } = { exports: {} };
  new Function('module', 'exports', 'require', compiled.code)(mod, mod.exports, require);
  return mod.exports as RelationControlExports;
}

const rc = loadRelationControl();

// Cover source: dropdown (showtype '3') uses choosecoverid; card uses coverCid
assert.equal(
  rc.getRelationCoverControlId({ coverCid: 'card_cover', advancedSetting: { showtype: '3', choosecoverid: 'drop_cover' } }),
  'drop_cover',
);
assert.equal(
  rc.getRelationCoverControlId({ coverCid: 'card_cover', advancedSetting: { showtype: '1', choosecoverid: 'drop_cover' } }),
  'card_cover',
);

// Unsupported card fields: direct 14/41 and foreign-sheet (type 30) wrapping 14/41
assert.equal(rc.isUnsupportedRelationCardControl({ type: 14 }), true);
assert.equal(rc.isUnsupportedRelationCardControl({ type: 41 }), true);
assert.equal(rc.isUnsupportedRelationCardControl({ type: 30, sourceControlType: 14 }), true);
assert.equal(rc.isUnsupportedRelationCardControl({ type: 30, sourceControl: { type: 41 } }), true);
assert.equal(rc.isUnsupportedRelationCardControl({ type: 30, sourceControlType: 2 }), false);

// getRelationCardPrintConfig filters unsupported fields and verifies cover is in display controls
const config = rc.getRelationCardPrintConfig(
  {
    coverCid: 'cover_1',
    advancedSetting: { showtype: '1' },
    relationControls: [
      { controlId: 'title_1', type: 2, attribute: 1 },
      { controlId: 'text_1', type: 2 },
      { controlId: 'foreign_att', type: 30, sourceControlType: 14 },
      { controlId: 'foreign_rt', type: 30, sourceControlType: 41 },
      { controlId: 'cover_1', type: 14 },
    ],
  },
  ['title_1', 'text_1', 'foreign_att', 'foreign_rt', 'cover_1'],
);
assert.deepEqual(
  config.showControlsList.map(c => c['controlId']),
  ['text_1'],
);
assert.equal(config.coverControlId, 'cover_1');
assert.equal(config.hasCoverControl, true);

// Cover excluded from showControlsIds -> hasCoverControl is false
const hiddenCover = rc.getRelationCardPrintConfig(
  {
    coverCid: 'cover_1',
    advancedSetting: { showtype: '1' },
    relationControls: [{ controlId: 'cover_1', type: 14 }],
  },
  ['text_1'],
);
assert.equal(hiddenCover.hasCoverControl, false);

// mergeRelationControl preserves foreign-sheet metadata
const merged = rc.mergeRelationControl(
  { type: 30, sourceControlType: 16, sourceControl: { options: [{ key: '1' }], advancedSetting: { showtype: '1' } } },
  { type: 30, controlName: 'DateField' },
);
assert.equal(merged['sourceControlType'], 16);
assert.deepEqual((merged['sourceControl'] as Record<string, unknown>)['options'], [{ key: '1' }]);

console.log('relationControl tests passed');
