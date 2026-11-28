(() => {
  const assert: typeof import('node:assert/strict') = require('node:assert/strict');
  const fs = require('node:fs') as typeof import('node:fs');
  const path = require('node:path') as typeof import('node:path');
  const test = require('node:test') as typeof import('node:test');
  const { transformFileSync } = require('../../../../../../../scripts/spec-harness.ts') as {
    transformFileSync: (file: string, opts: Record<string, unknown>) => { code: string };
  };

  interface FieldDeclarationUtilModule {
    getReturnFieldColumns: <T extends { controlId: string; controlName?: string; type: number }>(
      columns?: T[],
      hiddenControlIds?: string[],
    ) => T[];
    getDefaultReturnControlIds: (
      columns?: Array<{ controlId: string; controlName?: string; type: number }>,
      hiddenControlIds?: string[],
    ) => string[];
  }

  function loadUtilModule(): FieldDeclarationUtilModule {
    const utilPath = path.join(__dirname, 'util.ts');
    const { code } = transformFileSync(utilPath, {
      babelrc: false,
      plugins: ['@babel/plugin-transform-modules-commonjs'],
    });

    const moduleLike: { exports: Record<string, unknown> } = { exports: {} };
    const customRequire = (specifier: string) => {
      if (specifier === '../../config') {
        return {
          VIEW_CONFIG_EXCLUDED_CONTROL_TYPES_WITH_SECTION: [21, 22, 25, 31, 34, 43, 45, 47, 49, 51, 52, 10010],
        };
      }
      if (specifier === '../../util') {
        return {
          sortControls: <T>(cols: T[]) => cols,
        };
      }
      return require(specifier);
    };

    new Function('module', 'exports', 'require', code)(moduleLike, moduleLike.exports, customRequire);
    return moduleLike.exports as unknown as FieldDeclarationUtilModule;
  }

  test('ViewConfig config and ViewConfig register FieldDeclaration for custom plugin views', () => {
    const configSource = fs.readFileSync(
      path.resolve(process.cwd(), 'src/pages/worksheet/common/ViewConfig/config.ts'),
      'utf8',
    );
    const viewConfigSource = fs.readFileSync(
      path.resolve(process.cwd(), 'src/pages/worksheet/common/ViewConfig/ViewConfig.tsx'),
      'utf8',
    );

    assert.match(configSource, /type:\s*'FieldDeclaration'/);
    assert.match(configSource, /viewTypeCustomList[\s\S]*?'FieldDeclaration'/);
    assert.match(viewConfigSource, /case 'FieldDeclaration':/);
  });

  test('getReturnFieldColumns filters system/hidden/excluded types and defaults to first 50', () => {
    const { getReturnFieldColumns, getDefaultReturnControlIds } = loadUtilModule();
    const id1 = '65f1a2b3c4d5e6f7a8b9c001';
    const id2 = '65f1a2b3c4d5e6f7a8b9c002';
    const id3 = '65f1a2b3c4d5e6f7a8b9c003';
    const id4 = '65f1a2b3c4d5e6f7a8b9c004';
    const id5 = '65f1a2b3c4d5e6f7a8b9c005';

    const controls = [
      { controlId: id1, type: 2, controlName: 'Text' },
      { controlId: id2, type: 22, controlName: 'SplitLine' },
      { controlId: id3, type: 52, controlName: 'Section' },
      { controlId: id4, type: 2, controlName: 'Hidden' },
      { controlId: 'rowid', type: 2, controlName: 'RowId' },
      { controlId: id5, type: 6, controlName: 'Number' },
    ];

    const filtered = getReturnFieldColumns(controls, [id4]);
    assert.deepEqual(
      filtered.map(c => c.controlId),
      [id1, id5],
    );

    const many = Array.from({ length: 65 }, (_, i) => ({
      controlId: `65f1a2b3c4d5e6f7a8b9${String(i).padStart(4, '0')}`,
      type: 2,
      controlName: `Field ${i}`,
    }));

    const defaults = getDefaultReturnControlIds(many);
    assert.equal(defaults.length, 50);
    assert.equal(defaults[0], '65f1a2b3c4d5e6f7a8b90000');
    assert.equal(defaults[49], '65f1a2b3c4d5e6f7a8b90049');
  });
})();
