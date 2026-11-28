(() => {
  const assert: typeof import('node:assert/strict') = require('node:assert/strict');
  const fs = require('node:fs') as typeof import('node:fs');
  const path = require('node:path') as typeof import('node:path');
  const test = require('node:test') as typeof import('node:test');
  const { transformFileSync } = require('../../../../../../../scripts/spec-harness.ts') as {
    transformFileSync: (file: string, opts: Record<string, unknown>) => { code: string };
  };

  interface ValidationModule {
    validateFnExpression: (expression?: string | null, type?: string) => boolean;
  }

  function loadValidation(): ValidationModule {
    const filePath = path.join(__dirname, 'validation.ts');
    const { code } = transformFileSync(filePath, {
      babelrc: false,
      plugins: ['@babel/plugin-transform-modules-commonjs'],
    });
    const moduleLike: { exports: Record<string, unknown> } = { exports: {} };
    new Function('module', 'exports', 'require', code)(moduleLike, moduleLike.exports, require);
    return moduleLike.exports as unknown as ValidationModule;
  }

  const { validateFnExpression } = loadValidation();

  test('validateFnExpression accepts empty and valid single expressions, rejects multi-statement and syntax errors', () => {
    assert.equal(validateFnExpression('', 'mdfunction'), true);
    assert.equal(validateFnExpression('   ', 'mdfunction'), true);
    assert.equal(validateFnExpression('1 + 2', 'mdfunction'), true);
    assert.equal(validateFnExpression('IF(1, $field1$, 0)', 'mdfunction'), true);
    assert.equal(validateFnExpression('1; 2', 'mdfunction'), false);
    assert.equal(validateFnExpression('const x = 1; x + 1', 'mdfunction'), false);
    assert.equal(validateFnExpression('1 +', 'mdfunction'), false);
  });

  test('validateFnExpression validates javascript mode as function body', () => {
    assert.equal(validateFnExpression('const a = 1; return a + 2;', 'javascript'), true);
    assert.equal(validateFnExpression('const a = ;', 'javascript'), false);
  });

  test('validateFnExpression is compile-only and never executes side effects', () => {
    let executed = false;
    (globalThis as Record<string, unknown>)['__p243SideEffectProbe'] = () => {
      executed = true;
      throw new Error('must not execute during validation');
    };

    try {
      assert.equal(validateFnExpression('globalThis.__p243SideEffectProbe()', 'mdfunction'), true);
      assert.equal(executed, false);
      assert.equal(validateFnExpression('globalThis.__p243SideEffectProbe();', 'javascript'), true);
      assert.equal(executed, false);
    } finally {
      delete (globalThis as Record<string, unknown>)['__p243SideEffectProbe'];
    }
  });

  test('src/utils/common.ts validateFnExpression uses compile-only Function validation without eval', () => {
    const commonSource = fs.readFileSync(path.resolve(process.cwd(), 'src/utils/common.ts'), 'utf8');
    const fnMatch = commonSource.match(/export function validateFnExpression[\s\S]*?\n\}/);
    assert.ok(fnMatch);
    assert.doesNotMatch(fnMatch[0], /\beval\s*\(/);
    assert.match(fnMatch[0], /Function\(/);
  });
})();
