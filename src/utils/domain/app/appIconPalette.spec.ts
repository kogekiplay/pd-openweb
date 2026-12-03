const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { readFileSync }: typeof import('node:fs') = require('node:fs');
const { resolve }: typeof import('node:path') = require('node:path');
const { readability, TinyColor }: typeof import('@ctrl/tinycolor') = require('@ctrl/tinycolor');

require('../../../../scripts/spec-harness.ts');
const { buildDesktopSkinVars } = require('../../../desktopModern/skins') as {
  buildDesktopSkinVars: (
    mode: 'light' | 'dark',
    seed: null,
    prefs: DesktopAppearancePrefs,
  ) => Record<'--pd-shell-bg' | '--pd-surface-bg' | '--pd-elevated-bg', string>;
};
const {
  DEFAULT_DESKTOP_PREFS,
}: typeof import('../../../desktopModern/preferences') = require('../../../desktopModern/preferences');
const { isPreserveColorIcon, resolveAppIconVisual }: typeof import('./appIconPalette') = require('./appIconPalette.ts');

const adminConfig = readFileSync(resolve(__dirname, '../../../pages/Admin/settings/config.ts'), 'utf8');
const colorList = /export const SYS_COLOR = \[([\s\S]*?)\];/.exec(adminConfig)?.[1] ?? '';
const systemColors = [...colorList.matchAll(/color:\s*'([^']+)'/g)].map(match => match[1]);
assert.equal(systemColors.length, 18);

const hex = (r: number, g: number, b: number, a = 1) => new TinyColor({ r, g, b, a }).toHex8String();
const neutral = [
  undefined,
  null,
  '',
  'invalid',
  hex(0, 0, 0),
  hex(255, 255, 255),
  hex(127, 127, 127),
  hex(7, 8, 11),
  hex(21, 132, 200, 0),
];
const colorCases = [
  ...systemColors,
  ...neutral,
  hex(207, 50, 158, 0.5),
  hex(0, 255, 0),
  hex(255, 255, 0),
  hex(0, 0, 255),
];
const white = new TinyColor({ r: 255, g: 255, b: 255 });

assert.equal(isPreserveColorIcon('sample_preserve'), true);
assert.equal(isPreserveColorIcon(null, '/customIcon/sample_preserve.svg?v=1#source'), true);
assert.equal(isPreserveColorIcon(null, '/customIcon/sample.svg?name=sample_preserve.svg'), false);
assert.equal(isPreserveColorIcon('preserved', '/customIcon/sample_preserve.svg.bak'), false);

for (const skin of ['pure-minimal', 'warm-paper', 'deep-space', 'translucent-frost'] as const) {
  for (const mode of ['light', 'dark'] as const) {
    const vars = buildDesktopSkinVars(mode, null, { ...DEFAULT_DESKTOP_PREFS, skin });
    const canvas = [vars['--pd-shell-bg'], vars['--pd-surface-bg'], vars['--pd-elevated-bg']];
    for (const variant of ['app', 'item'] as const) {
      const fallback = resolveAppIconVisual({ mode, skin, variant });
      for (const iconColor of neutral) {
        assert.deepEqual(resolveAppIconVisual({ mode, skin, variant, iconColor }), fallback);
      }
      for (const iconColor of colorCases) {
        const options = { mode, skin, variant, iconColor };
        const visual = resolveAppIconVisual(options);
        assert.deepEqual(visual, resolveAppIconVisual(options));
        const foreground = new TinyColor(visual.iconFill);
        assert.ok(foreground.isValid);
        if (variant === 'app' && mode === 'light') assert.equal(foreground.toHexString(), white.toHexString());
        const stops = visual.background.match(/rgba?\([^)]*\)/g)?.map(color => new TinyColor(color)) ?? [];
        assert.equal(stops.length, variant === 'app' ? 2 : 1);
        const alpha = stops.map(stop => stop.getAlpha());
        assert.deepEqual(
          alpha,
          variant === 'item' ? [mode === 'dark' ? 0.18 : 0.12] : mode === 'dark' ? [0.28, 0.15] : [1, 1],
        );
        const minimum = mode === 'dark' ? 5 : variant === 'item' ? 4.5 : 3.8;
        for (const background of canvas) {
          for (const stop of stops) {
            const ratio = readability(foreground, stop.onBackground(background));
            assert.ok(ratio >= minimum, `${skin}/${mode}/${variant}/${iconColor}: ${ratio.toFixed(2)} < ${minimum}`);
          }
        }
      }

      const preserved = resolveAppIconVisual({ mode, skin, variant, iconUrl: '/customIcon/example_preserve.svg' });
      assert.equal(preserved.isPreserve, true);
      assert.equal(preserved.iconFill, 'currentColor');
      assert.ok(new TinyColor(preserved.background).isValid);
      assert.equal(new TinyColor(preserved.background).getLuminance() > 0.5, mode === 'light');
      assert.match(preserved.boxShadow, /inset 0 0 0 1px/);
      assert.deepEqual(
        resolveAppIconVisual({ mode, skin, variant, icon: 'example_preserve', iconColor: systemColors[0] }),
        preserved,
      );
    }
  }
}

assert.deepEqual(
  resolveAppIconVisual({ iconColor: hex(207, 50, 158, 0.5) }),
  resolveAppIconVisual({ iconColor: hex(207, 50, 158) }),
);
console.log(
  'PASS app icon palette across 18 system colors, invalid and neutral seeds, SVG preservation, and light/dark contrast',
);
import type { DesktopAppearancePrefs } from '../../../desktopModern/preferences';

