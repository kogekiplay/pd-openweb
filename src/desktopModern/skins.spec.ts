import type { ThemeConfig } from 'antd';
import type { ThemeMode } from '../common/theme/palette';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { readFileSync }: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const { createElement }: typeof import('react') = require('react');
const { renderToStaticMarkup }: typeof import('react-dom/server') = require('react-dom/server');
const { readability, TinyColor }: typeof import('@ctrl/tinycolor') = require('@ctrl/tinycolor');
const { ConfigProvider, theme }: typeof import('antd') = require('antd');

require('../../scripts/spec-harness.ts');
const {
  buildThemeVars,
  PLATFORM_PRIMARY,
}: typeof import('../common/theme/palette') = require('../common/theme/palette');
const {
  buildDesktopAntdTheme,
}: {
  buildDesktopAntdTheme: (mode: ThemeMode, seed?: string | null) => ThemeConfig;
} = require('./antdBridge');
const {
  buildDesktopSkinVars,
  DESKTOP_SKIN_VAR_KEYS,
  resolveDesktopSkinId,
}: {
  buildDesktopSkinVars: (mode: ThemeMode, seed?: string | null) => Record<string, string>;
  DESKTOP_SKIN_VAR_KEYS: readonly string[];
  resolveDesktopSkinId: (mode: ThemeMode) => string;
} = require('./skins');

const appSeeds = [
  PLATFORM_PRIMARY,
  '#fff8bd',
  '#1fbcd5',
  '#9ca4a6',
  '#d98936',
  '#4caf50',
  '#2296f3',
  '#e91e63',
  '#0b64f6',
  '#3054eb',
  '#4051b6',
  '#732ed1',
  '#455a65',
  '#2d46c4',
  '#3a16af',
  '#f44336',
  '#00b96b',
  '#ff9800',
  '#ffeb3b',
  '#212121',
];
const forbiddenValue = /(?:color-mix|oklch|oklab|color|hsla?)\(|NaN|undefined/i;
const legacySkinKeys = {
  '--color-background-primary': '--pd-surface-bg',
  '--color-background-secondary': '--pd-shell-bg',
  '--color-background-card': '--pd-elevated-bg',
  '--color-background-hover': '--pd-hover-bg',
  '--color-border-primary': '--pd-border-subtle',
  '--color-border-secondary': '--pd-border-hairline',
  '--color-text-primary': '--pd-text-primary',
  '--color-text-secondary': '--pd-text-secondary',
  '--color-text-tertiary': '--pd-text-tertiary',
} as const;

function assertContrast(text: string, bg: string | InstanceType<typeof TinyColor>, minimum: number, label: string) {
  const ratio = readability(text, bg);
  assert.ok(ratio >= minimum, `${label}: ${ratio.toFixed(4)} < ${minimum} (${text} on ${bg})`);
  return ratio;
}

function renderNestedAntdToken(platformTheme: ThemeConfig, appTheme: ThemeConfig) {
  let resolvedToken: ReturnType<typeof theme.useToken>['token'] | undefined;
  function ReadAppToken() {
    resolvedToken = theme.useToken().token;
    return null;
  }
  renderToStaticMarkup(
    createElement(
      ConfigProvider,
      { theme: platformTheme },
      createElement(ConfigProvider, { theme: appTheme }, createElement(ReadAppToken)),
    ),
  );
  assert.ok(resolvedToken, 'nested Antd ConfigProvider must render the token reader');
  return resolvedToken;
}

for (const mode of ['light', 'dark'] satisfies ThemeMode[]) {
  assert.equal(resolveDesktopSkinId(mode), mode === 'light' ? 'pure-minimal' : 'deep-space');
  const platformTheme = buildDesktopAntdTheme(mode, PLATFORM_PRIMARY);
  const lessFile = mode === 'dark' ? 'theme-dark.less' : 'theme-default.less';
  const less = readFileSync(path.join(__dirname, '../common/mdcss/themes', lessFile), 'utf8');
  const statusColors = ['success', 'warning', 'error'].map(status => {
    const variable = `--color-${status}-text`;
    const color = new RegExp(`${variable}:\\s*(#[\\da-fA-F]{6})\\s*;`).exec(less)?.[1];
    assert.ok(color, `${lessFile} must define ${variable}`);
    return { variable, color };
  });

  let minimumText = Infinity;
  let minimumAccent = Infinity;
  let minimumSolid = Infinity;
  let minimumFocus = Infinity;
  const minimumButton = { default: Infinity, hover: Infinity, active: Infinity };
  let minimumStatus = Infinity;
  for (const seed of appSeeds) {
    const skin = buildDesktopSkinVars(mode, seed);
    const label = `${mode} ${seed}`;
    assert.deepEqual(Object.keys(skin), DESKTOP_SKIN_VAR_KEYS, `${label}: scope cleanup keys`);
    for (const [key, value] of Object.entries(skin)) {
      assert.doesNotMatch(value, forbiddenValue, `${label} ${key}`);
      if (key === '--pd-glow-ambient') assert.match(value, /^radial-gradient\(640px circle at 12% 0%, /);
      else if (key.includes('shadow') || key === '--pd-inset-highlight') assert.match(value, /^(?:inset )?0 /);
      else assert.match(value, /^(?:#[\da-f]{6}|rgba\([^)]+\))$/i, `${label} ${key}`);
    }
    if (mode === 'light') assert.equal(new TinyColor(skin['--pd-hover-bg']).getAlpha(), 0.065);
    for (const [legacy, modern] of Object.entries(legacySkinKeys)) {
      assert.equal(skin[legacy], skin[modern], `${label} ${legacy}`);
    }

    const shell = skin['--pd-shell-bg'];
    const surface = skin['--pd-surface-bg'];
    const elevated = skin['--pd-elevated-bg'];
    const subtle = new TinyColor(skin['--pd-subtle-bg']);
    const hover = new TinyColor(skin['--pd-hover-bg']);
    const neutralSurfaces = {
      shell,
      surface,
      subtleOverShell: subtle.onBackground(shell),
      subtleOverSurface: subtle.onBackground(surface),
      elevated,
    };
    for (const textKey of ['--pd-text-primary', '--pd-text-secondary', '--pd-text-tertiary'] as const) {
      for (const [layer, bg] of Object.entries(neutralSurfaces)) {
        minimumText = Math.min(minimumText, assertContrast(skin[textKey], bg, 4.5, `${label} ${textKey} on ${layer}`));
      }
    }

    const soft = new TinyColor(skin['--pd-accent-soft']);
    const softHover = new TinyColor(skin['--pd-accent-soft-hover']);
    const focus = new TinyColor(skin['--pd-focus-ring']);
    for (const [layer, background] of Object.entries({
      ...neutralSurfaces,
      hoverOverShell: hover.onBackground(shell),
      hoverOverSurface: hover.onBackground(surface),
    })) {
      for (const [overlay, composite] of [
        ['plain', background],
        ['soft', soft.onBackground(background)],
        ['softHover', softHover.onBackground(background)],
      ] as const) {
        minimumAccent = Math.min(
          minimumAccent,
          assertContrast(skin['--pd-accent-text'], composite, 4.5, `${label} accent text on ${layer} (${overlay})`),
        );
      }
      minimumFocus = Math.min(
        minimumFocus,
        assertContrast(focus.onBackground(background).toHexString(), background, 3, `${label} focus on ${layer}`),
      );
    }
    minimumSolid = Math.min(
      minimumSolid,
      assertContrast(skin['--pd-accent-on-solid'], skin['--pd-accent-solid'], 4.5, `${label} solid accent`),
    );

    for (const { variable, color } of statusColors) {
      for (const layer of [shell, surface, elevated]) {
        minimumStatus = Math.min(minimumStatus, assertContrast(color, layer, 4.5, `${label} ${variable}`));
      }
    }

    const config = buildDesktopAntdTheme(mode, seed);
    assert.equal(config.algorithm, mode === 'dark' ? theme.darkAlgorithm : theme.defaultAlgorithm);
    const token = theme.getDesignToken(config);
    const expectedPrimary = buildThemeVars(seed, mode)['--color-primary'];
    assert.equal(token.colorPrimary, expectedPrimary, `${label} effective Antd primary`);
    assert.equal(token.colorPrimary, skin['--pd-accent']);
    assert.equal(token.colorBgContainer, surface);
    assert.equal(token.colorBgElevated, elevated);
    assert.equal(token.colorBgLayout, shell);
    assert.equal(token.colorText, skin['--pd-text-primary']);
    assert.deepEqual([token.borderRadius, token.borderRadiusSM, token.borderRadiusLG], [8, 6, 12]);
    assert.equal(config.token?.colorPrimary, seed);

    const appToken = renderNestedAntdToken(platformTheme, config);
    assert.equal(appToken.colorPrimary, expectedPrimary, `${label} nested Antd primary`);
    assert.equal(appToken.colorBgContainer, surface, `${label} nested Antd container`);
    assert.equal(appToken.colorBgElevated, elevated, `${label} nested Antd elevated surface`);
    assert.equal(appToken.colorText, skin['--pd-text-primary'], `${label} nested Antd text`);
    // The public GlobalToken type omits the per-component overrides of alias tokens.
    const button: NonNullable<ThemeConfig['components']>['Button'] = appToken.Button;
    assert.ok(button, `${label} nested Antd Button overrides`);
    assert.equal(button.colorPrimary, skin['--pd-accent-solid']);
    for (const [state, background] of [
      ['default', button.colorPrimary],
      ['hover', button.colorPrimaryHover],
      ['active', button.colorPrimaryActive],
    ] as const) {
      assert.ok(background);
      for (const foreground of [button.primaryColor, button.solidTextColor, appToken.colorTextLightSolid]) {
        assert.ok(foreground);
        assert.equal(foreground, skin['--pd-accent-on-solid']);
        minimumButton[state] = Math.min(
          minimumButton[state],
          assertContrast(foreground, background, 4.5, `${label} nested Antd Button ${state}`),
        );
      }
    }
    assert.doesNotMatch(JSON.stringify(config), forbiddenValue);
  }

  for (const seed of [null, undefined, '', 'not-a-color', 'oklch(0.7 0.2 50)']) {
    assert.deepEqual(buildDesktopSkinVars(mode, seed), buildDesktopSkinVars(mode, PLATFORM_PRIMARY));
    assert.deepEqual(buildDesktopAntdTheme(mode, seed), buildDesktopAntdTheme(mode, PLATFORM_PRIMARY));
  }
  console.log(
    `PASS ${mode} ${appSeeds.length} seeds: minimum text ${minimumText.toFixed(4)}, ` +
      `accent ${minimumAccent.toFixed(4)}, accent on solid ${minimumSolid.toFixed(4)}, ` +
      `focus ${minimumFocus.toFixed(4)}, status ${minimumStatus.toFixed(4)}, ` +
      `nested Antd Button ${Object.entries(minimumButton)
        .map(([state, ratio]) => `${state} ${ratio.toFixed(4)}`)
        .join(', ')}`,
  );
}
