(() => {
  const assert: typeof import('node:assert/strict') = require('node:assert/strict');
  const path = require('node:path') as typeof import('node:path');
  const test = require('node:test') as typeof import('node:test');
  const { transformFileSync } = require('../../../../../scripts/spec-harness.ts') as {
    transformFileSync: (file: string, opts: Record<string, unknown>) => { code: string };
  };

  interface BgStyleModule {
    getPageBgStyleValue: (config?: {
      bgStyleValue?: string;
      pageBgImage?: string;
      bgImageIndex?: number | string;
      fillType?: number;
    } | null) => '' | 'shape' | 'image' | 'custom';
    hasCustomPageBackground: (
      config?: {
        bgStyleValue?: string;
        pageBgImage?: string;
        bgImageIndex?: number | string;
        fillType?: number;
      } | null,
      previewUrl?: string,
      imageUrl?: string,
    ) => boolean;
    getCustomBgBackgroundSize: (bgStyleValue: '' | 'shape' | 'image' | 'custom', fillType?: number) => string;
  }

  function loadBgStyle(): BgStyleModule {
    const filePath = path.join(__dirname, 'bgStyle.ts');
    const { code } = transformFileSync(filePath, {
      babelrc: false,
      plugins: ['@babel/plugin-transform-modules-commonjs'],
    });
    const moduleLike: { exports: Record<string, unknown> } = { exports: {} };
    new Function('module', 'exports', 'require', code)(moduleLike, moduleLike.exports, require);
    return moduleLike.exports as unknown as BgStyleModule;
  }

  const { getCustomBgBackgroundSize, getPageBgStyleValue, hasCustomPageBackground } = loadBgStyle();

  test('getPageBgStyleValue preserves legacy pageBgImage as shape mode and respects explicit bgStyleValue', () => {
    assert.equal(getPageBgStyleValue({ pageBgImage: 'bg1' }), 'shape');
    assert.equal(getPageBgStyleValue({}), '');
    assert.equal(getPageBgStyleValue({ bgStyleValue: 'image', bgImageIndex: 3 }), 'image');
    assert.equal(getPageBgStyleValue({ bgStyleValue: 'custom' }), 'custom');
    assert.equal(getPageBgStyleValue({ bgStyleValue: '', pageBgImage: 'bg1' }), '');
  });

  test('hasCustomPageBackground detects active background across shape, image, and custom modes', () => {
    assert.equal(hasCustomPageBackground({ pageBgImage: 'bg1' }), true);
    assert.equal(hasCustomPageBackground({ bgStyleValue: 'shape', pageBgImage: undefined }), false);
    assert.equal(hasCustomPageBackground({ bgStyleValue: 'image', bgImageIndex: 5 }), true);
    assert.equal(hasCustomPageBackground({ bgStyleValue: 'image' }), false);
    assert.equal(hasCustomPageBackground({ bgStyleValue: 'custom' }, 'https://example.com/a.png'), true);
    assert.equal(hasCustomPageBackground({ bgStyleValue: 'custom' }, ''), false);
  });

  test('getCustomBgBackgroundSize stretches only in custom fillType 3 mode', () => {
    assert.equal(getCustomBgBackgroundSize('custom', 3), '100% 100%');
    assert.equal(getCustomBgBackgroundSize('custom', 1), 'cover');
    assert.equal(getCustomBgBackgroundSize('image', 3), 'cover');
  });
})();
