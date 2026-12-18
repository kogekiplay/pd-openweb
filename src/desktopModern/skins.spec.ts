import type { ThemeConfig } from 'antd';
import type { ThemeMode } from '../common/theme/palette';
import type { DesktopAppearancePrefs } from './preferences';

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
const { DEFAULT_DESKTOP_PREFS }: typeof import('./preferences') = require('./preferences');
const {
  buildDesktopAntdTheme,
}: {
  buildDesktopAntdTheme: (
    mode: ThemeMode,
    seed?: string | null,
    prefs?: DesktopAppearancePrefs,
    systemReducedMotion?: boolean,
  ) => ThemeConfig;
} = require('./antdBridge');
const {
  buildDesktopSkinVars,
  DESKTOP_SKIN_VAR_KEYS,
  resolveCuratedSkinAccent,
  resolveDesktopSkinId,
}: {
  buildDesktopSkinVars: (
    mode: ThemeMode,
    seed?: string | null,
    prefs?: DesktopAppearancePrefs,
  ) => Record<string, string>;
  DESKTOP_SKIN_VAR_KEYS: readonly string[];
  resolveCuratedSkinAccent: (skin: 'pure-minimal' | 'deep-space' | 'warm-paper' | 'translucent-frost', mode: ThemeMode) => string;
  resolveDesktopSkinId: (mode: ThemeMode, skin?: DesktopAppearancePrefs['skin']) => import('./preferences').DesktopSkinId;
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
  '--color-background-disabled': '--pd-subtle-bg',
  '--color-border-primary': '--pd-border-subtle',
  '--color-border-secondary': '--pd-border-hairline',
  '--color-border-hover': '--pd-border-strong',
  '--color-border-strong': '--pd-border-strong',
  '--color-text-primary': '--pd-text-primary',
  '--color-text-secondary': '--pd-text-secondary',
  '--color-text-tertiary': '--pd-text-tertiary',
  '--color-background-tertiary': '--pd-subtle-bg',
  '--color-border-tertiary': '--pd-border-hairline',
  '--color-text-title': '--pd-text-primary',
  '--shadow-sm': '--pd-shadow-sm',
  '--shadow-md': '--pd-shadow-md',
  '--shadow-lg': '--pd-shadow-float',
  '--shadow-xl': '--pd-shadow-float',
} as const;

const tokens = readFileSync(path.join(__dirname, 'styles/tokens.less'), 'utf8');
const fontStack = /--pd-font-sans:\s*([^;]+);/.exec(tokens)?.[1]?.replace(/\s+/g, ' ');
assert.ok(fontStack?.startsWith("'Inter', "));
assert.match(
  tokens,
  /\.os-scrollbar\.os-theme-common,\s*\.os-scrollbar\.os-theme-padding\s*\{[\s\S]*?--os-handle-bg:\s*var\(--pd-scrollbar-thumb\);[\s\S]*?--os-handle-bg-hover:\s*var\(--pd-scrollbar-thumb-hover\);[\s\S]*?--os-handle-bg-active:\s*var\(--pd-scrollbar-thumb-hover\);[\s\S]*?\}/,
  'tokens.less must bind OverlayScrollbars handle tokens to --pd-scrollbar-thumb / --pd-scrollbar-thumb-hover',
);
assert.doesNotMatch(
  tokens,
  /--os-handle-bg:\s*var\(--color-border-tertiary\)/,
  'tokens.less must not fall back to --color-border-tertiary for OverlayScrollbars handles',
);
assert.match(
  tokens,
  /\.scroll-x,\s*\.scroll-y\s*\{[\s\S]*?background-color:\s*var\(--pd-scrollbar-track\);[\s\S]*?>\s*\.os-scrollbar\.os-theme-common\s*\{[\s\S]*?--os-size:\s*8px;[\s\S]*?\}[\s\S]*?\}/,
  'tokens.less must style FixedTable .scroll-x / .scroll-y tracks and set --os-size: 8px',
);
for (const scrollbarKey of ['--pd-scrollbar-track', '--pd-scrollbar-thumb', '--pd-scrollbar-thumb-hover'] as const) {
  assert.ok(
    DESKTOP_SKIN_VAR_KEYS.includes(scrollbarKey),
    `${scrollbarKey} must be registered in DESKTOP_SKIN_VAR_KEYS`,
  );
}

const renderStates = [
  ['light', 'pure-minimal'],
  ['light', 'warm-paper'],
  ['dark', 'deep-space'],
  ['light', 'translucent-frost'],
  ['dark', 'translucent-frost'],
] as const satisfies readonly (readonly [ThemeMode, DesktopAppearancePrefs['skin']])[];

const componentFamilies = [
  'Button',
  'Input',
  'InputNumber',
  'Select',
  'DatePicker',
  'Checkbox',
  'Radio',
  'Switch',
  'Tag',
  'Modal',
  'Drawer',
  'Dropdown',
  'Popover',
  'Tooltip',
  'Menu',
  'Tree',
  'Tabs',
  'Table',
  'Pagination',
  'Collapse',
  'Message',
  'Notification',
  'Slider',
] as const satisfies readonly (keyof NonNullable<ThemeConfig['components']>)[];

const densityVars = {
  '--pd-control-height-sm': [22, 24, 28],
  '--pd-control-height': [28, 32, 36],
  '--pd-control-height-lg': [36, 40, 44],
  '--pd-card-padding': [12, 16, 20],
  '--pd-nav-item-height': [28, 34, 40],
  '--pd-form-gap': [8, 12, 16],
  '--pd-admin-row-height': [32, 40, 48],
};
const radiusVars = {
  '--pd-radius-xs': [2, 4, 6],
  '--pd-radius-sm': [3, 6, 10],
  '--pd-radius-md': [4, 8, 14],
  '--pd-radius-lg': [6, 12, 18],
};
const globalRadiusKeys = [
  ['--radius-xs', '--pd-radius-xs'],
  ['--radius-sm', '--pd-radius-sm'],
  ['--radius-md', '--pd-radius-md'],
  ['--radius-lg', '--pd-radius-lg'],
] as const;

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

for (const [mode, skinId] of renderStates) {
  const prefs: DesktopAppearancePrefs = { ...DEFAULT_DESKTOP_PREFS, skin: skinId };
  const frost = skinId === 'translucent-frost';
  assert.equal(resolveDesktopSkinId(mode, prefs.skin), skinId);
  const platformTheme = buildDesktopAntdTheme(mode, PLATFORM_PRIMARY, prefs);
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
  const frostMinimums = {
    white: { text: Infinity, accent: Infinity, focus: Infinity },
    black: { text: Infinity, accent: Infinity, focus: Infinity },
  };
  const curatedSeed = resolveCuratedSkinAccent(skinId, mode);
  {
    const scrollbarVars = buildDesktopSkinVars(mode, curatedSeed, prefs);
    const trackAlpha = new TinyColor(scrollbarVars['--pd-scrollbar-track']).getAlpha();
    const thumbAlpha = new TinyColor(scrollbarVars['--pd-scrollbar-thumb']).getAlpha();
    const thumbHoverAlpha = new TinyColor(scrollbarVars['--pd-scrollbar-thumb-hover']).getAlpha();
    assert.ok(
      trackAlpha > 0.03 && trackAlpha < 0.08,
      `${skinId}/${mode} --pd-scrollbar-track alpha ${trackAlpha} must be in (0.03, 0.08)`,
    );
    assert.ok(
      thumbAlpha >= 0.28,
      `${skinId}/${mode} --pd-scrollbar-thumb alpha ${thumbAlpha} must be >= 0.28`,
    );
    assert.ok(
      thumbHoverAlpha >= 0.44 && thumbHoverAlpha > thumbAlpha,
      `${skinId}/${mode} --pd-scrollbar-thumb-hover alpha ${thumbHoverAlpha} must be >= 0.44 and > thumb (${thumbAlpha})`,
    );
  }
  const seedsToVerify = [curatedSeed, ...appSeeds];
  for (const seed of seedsToVerify) {
    const skin = buildDesktopSkinVars(mode, seed, prefs);
    const label = `${skinId}/${mode} ${seed}`;
    assert.deepEqual(Object.keys(skin), DESKTOP_SKIN_VAR_KEYS, `${label}: scope cleanup keys`);
    for (const [key, value] of Object.entries(skin)) {
      assert.doesNotMatch(value, forbiddenValue, `${label} ${key}`);
      if (key === '--pd-glow-ambient') assert.match(value, /^radial-gradient\(640px circle at 12% 0%, /);
      else if (key.includes('shadow') || key === '--pd-inset-highlight') assert.match(value, /^(?:inset )?0 /);
      else if (key.startsWith('--pd-radius-') || key.startsWith('--radius-') || key in densityVars)
        assert.match(value, /^\d+px$/, `${label} ${key}`);
      else assert.match(value, /^(?:#[\da-f]{6}|rgba\([^)]+\))$/i, `${label} ${key}`);
    }
    if (skinId === 'pure-minimal') assert.equal(new TinyColor(skin['--pd-hover-bg']).getAlpha(), 0.065);
    for (const [legacy, modern] of Object.entries(legacySkinKeys)) {
      assert.ok(DESKTOP_SKIN_VAR_KEYS.includes(legacy), `${label} ${legacy} must be registered for scope cleanup`);
      assert.equal(skin[legacy], skin[modern], `${label} ${legacy}`);
    }
    assert.equal(skin['--pd-shadow-sm'], skin['--pd-shadow-card'], label);
    assert.equal(skin['--pd-shadow-md'], skin['--pd-shadow-card-hover'], label);
    assert.equal(new Set([skin['--shadow-sm'], skin['--shadow-md'], skin['--shadow-lg']]).size, 3, label);

    const shell = skin['--pd-shell-bg'];
    const surface = skin['--pd-surface-bg'];
    const elevated = skin['--pd-elevated-bg'];
    const subtle = new TinyColor(skin['--pd-subtle-bg']);
    const hover = new TinyColor(skin['--pd-hover-bg']);
    const input = skin['--color-background-input'];
    for (const bg of [shell, surface, elevated, input]) assert.equal(new TinyColor(bg).getAlpha(), 1, label);
    assert.equal(input, subtle.onBackground(surface).toHexString(), label);
    assertContrast(skin['--pd-input-border'], input, 3, `${label} input border`);
    const frostSurface = new TinyColor(skin['--pd-frost-surface']);
    const frostElevated = new TinyColor(skin['--pd-frost-elevated']);
    if (frost) {
      assert.equal(shell, mode === 'light' ? '#edf3f9' : '#0d1117', `${label} shell`);
      for (const value of [frostSurface, frostElevated]) {
        assert.ok(value.getAlpha() > 0 && value.getAlpha() < 1, `${label} frost alpha`);
      }
    }
    const neutralSurfaces = {
      shell,
      surface,
      subtleOverShell: subtle.onBackground(shell),
      subtleOverSurface: subtle.onBackground(surface),
      elevated,
      ...(frost
        ? { frostSurface: frostSurface.onBackground(shell), frostElevated: frostElevated.onBackground(shell) }
        : {}),
    };
    for (const textKey of ['--pd-text-primary', '--pd-text-secondary', '--pd-text-tertiary'] as const) {
      for (const [layer, bg] of Object.entries(neutralSurfaces)) {
        minimumText = Math.min(minimumText, assertContrast(skin[textKey], bg, 4.5, `${label} ${textKey} on ${layer}`));
      }
    }

    const soft = new TinyColor(skin['--pd-accent-soft']);
    const softHover = new TinyColor(skin['--pd-accent-soft-hover']);
    const focus = new TinyColor(skin['--pd-focus-ring']);
    if (frost) {
      for (const backdrop of ['white', 'black'] as const) {
        const minimum = frostMinimums[backdrop];
        for (const [layer, glass] of [
          ['surface', frostSurface],
          ['elevated', frostElevated],
        ] as const) {
          const background = glass.onBackground(backdrop);
          const on = `${label} ${layer} on ${backdrop}`;
          for (const key of ['--pd-text-primary', '--pd-text-secondary', '--pd-text-tertiary'] as const) {
            minimum.text = Math.min(minimum.text, assertContrast(skin[key], background, 4.5, `${on} ${key}`));
          }
          for (const accentBg of [background, soft.onBackground(background), softHover.onBackground(background)]) {
            minimum.accent = Math.min(
              minimum.accent,
              assertContrast(skin['--pd-accent-text'], accentBg, 4.5, `${on} accent`),
            );
          }
          minimum.focus = Math.min(
            minimum.focus,
            assertContrast(focus.onBackground(background).toHexString(), background, 3, `${on} focus`),
          );
        }
      }
    }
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

    const config = buildDesktopAntdTheme(mode, seed, prefs);
    assert.equal(config.algorithm, mode === 'dark' ? theme.darkAlgorithm : theme.defaultAlgorithm);
    const token = theme.getDesignToken(config);
    assert.equal(token.fontFamily, fontStack, `${label} Antd and CSS font stack`);
    const expectedPrimary = buildThemeVars(seed, mode)['--color-primary'];
    assert.equal(token.colorPrimary, expectedPrimary, `${label} effective Antd primary`);
    assert.equal(token.colorPrimary, skin['--pd-accent']);
    assert.equal(token.colorBgContainer, surface);
    assert.equal(token.colorBgElevated, elevated);
    assert.equal(token.colorBgLayout, shell);
    assert.equal(token.colorText, skin['--pd-text-primary']);
    assert.deepEqual([token.borderRadius, token.borderRadiusSM, token.borderRadiusLG], [8, 6, 12]);
    assert.equal(config.token?.colorPrimary, seed);
    assert.deepEqual(
      Object.keys(config.components ?? {}).sort(),
      [...componentFamilies].sort(),
      `${label} component mapping`,
    );
    assert.equal(config.components?.Input?.colorBgContainer, input);
    assert.equal(config.components?.Input?.colorBorder, skin['--pd-input-border']);
    assert.equal(config.token?.colorLink, skin['--pd-accent-text'], `${label} Antd colorLink matches skin accent text`);
    assert.equal(config.token?.colorLinkHover, skin['--pd-focus-ring'], `${label} Antd colorLinkHover matches skin focus`);
    assert.equal(config.token?.colorLinkActive, skin['--pd-accent-text'], `${label} Antd colorLinkActive matches skin accent text`);
    assert.equal(token.controlItemBgHover, skin['--pd-hover-bg'], `${label} Antd controlItemBgHover matches skin hover`);
    assert.equal(token.controlItemBgActive, skin['--pd-accent-soft'], `${label} Antd controlItemBgActive matches skin soft`);
    assert.equal(
      token.controlItemBgActiveHover,
      skin['--pd-accent-soft-hover'],
      `${label} Antd controlItemBgActiveHover matches skin soft hover`,
    );
    assert.equal(
      config.components?.Select?.controlItemBgActiveHover,
      skin['--pd-accent-soft-hover'],
      `${label} Select controlItemBgActiveHover matches skin soft hover`,
    );
    assert.equal(config.components?.Tabs?.inkBarColor, skin['--pd-focus-ring'], `${label} Tabs inkBarColor matches skin focus`);
    assert.equal(config.components?.Pagination?.colorPrimary, skin['--pd-focus-ring'], `${label} Pagination active border matches skin focus`);
    assert.equal(config.components?.Pagination?.colorPrimaryHover, skin['--pd-accent-text'], `${label} Pagination hover border matches skin accent text`);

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
    assert.deepEqual(buildDesktopSkinVars(mode, seed, prefs), buildDesktopSkinVars(mode, curatedSeed, prefs));
    assert.deepEqual(buildDesktopAntdTheme(mode, seed, prefs), buildDesktopAntdTheme(mode, curatedSeed, prefs));
  }
  console.log(
    `PASS ${skinId} ${mode} (curated ${curatedSeed}) ${seedsToVerify.length} seeds: minimum text ${minimumText.toFixed(4)}, ` +
      `accent ${minimumAccent.toFixed(4)}, accent on solid ${minimumSolid.toFixed(4)}, ` +
      `focus ${minimumFocus.toFixed(4)}, status ${minimumStatus.toFixed(4)}, ` +
      `nested Antd Button ${Object.entries(minimumButton)
        .map(([state, ratio]) => `${state} ${ratio.toFixed(4)}`)
        .join(', ')}`,
  );
  if (frost) {
    for (const [backdrop, { text, accent, focus }] of Object.entries(frostMinimums)) {
      console.log(
        `PASS Frost ${mode} on ${backdrop}: text ${text.toFixed(4)}, accent ${accent.toFixed(4)}, focus ${focus.toFixed(4)}`,
      );
    }
  }
}

for (const [radiusIndex, radius] of (['sharp', 'default', 'rounded'] as const).entries()) {
  for (const [densityIndex, density] of (['compact', 'default', 'comfortable'] as const).entries()) {
    const prefs: DesktopAppearancePrefs = { ...DEFAULT_DESKTOP_PREFS, radius, density, motion: 'reduced' };
    for (const mode of ['light', 'dark'] as const) {
      const skin = buildDesktopSkinVars(mode, PLATFORM_PRIMARY, prefs);
      assert.equal(skin['--radius-xl'], `${[10, 16, 20][radiusIndex]}px`);
      assert.ok(DESKTOP_SKIN_VAR_KEYS.includes('--radius-xl'));
      for (const [key, levels] of Object.entries(radiusVars)) assert.equal(skin[key], `${levels[radiusIndex]}px`);
      for (const [legacyKey, pdKey] of globalRadiusKeys) {
        assert.equal(skin[legacyKey], skin[pdKey], `${mode} ${radius} ${legacyKey} must match ${pdKey}`);
        assert.ok(DESKTOP_SKIN_VAR_KEYS.includes(legacyKey), `${legacyKey} must be registered in DESKTOP_SKIN_VAR_KEYS`);
      }
      for (const [key, levels] of Object.entries(densityVars)) assert.equal(skin[key], `${levels[densityIndex]}px`);
      const config = buildDesktopAntdTheme(mode, PLATFORM_PRIMARY, prefs);
      assert.equal(config.token?.motion, false);
      assert.deepEqual(
        [config.token?.motionDurationFast, config.token?.motionDurationMid, config.token?.motionDurationSlow],
        ['0s', '0s', '0s'],
      );
      const token = theme.getDesignToken(config);
      assert.deepEqual(
        [token.borderRadiusXS, token.borderRadiusSM, token.borderRadius, token.borderRadiusLG],
        Object.values(radiusVars).map(levels => levels[radiusIndex]),
        `${mode} ${radius} radius tokens`,
      );
      const checkbox = config.components?.Checkbox;
      assert.ok(checkbox, `${mode} ${radius} Checkbox overrides`);
      assert.ok((checkbox.borderRadiusXS ?? Infinity) <= 2, `${mode} ${radius} Checkbox borderRadiusXS <= 2`);
      assert.ok((checkbox.borderRadiusSM ?? Infinity) <= 4, `${mode} ${radius} Checkbox borderRadiusSM <= 4`);
      assert.ok((checkbox.borderRadius ?? Infinity) <= 4, `${mode} ${radius} Checkbox borderRadius <= 4`);
      assert.deepEqual(
        [checkbox.borderRadiusXS, checkbox.borderRadiusSM, checkbox.borderRadius],
        [
          Math.min(radiusVars['--pd-radius-xs'][radiusIndex], 2),
          Math.min(radiusVars['--pd-radius-sm'][radiusIndex], 4),
          Math.min(radiusVars['--pd-radius-md'][radiusIndex], 4),
        ],
        `${mode} ${radius} Checkbox clamped radii`,
      );
      const expectedMenuPopupRadius = Math.min(radiusVars['--pd-radius-lg'][radiusIndex], 12);
      const expectedMenuItemRadius = Math.max(expectedMenuPopupRadius - 4, 2);
      for (const [componentName, componentTokens] of [
        ['Select', config.components?.Select],
        ['Dropdown', config.components?.Dropdown],
      ] as const) {
        assert.ok(componentTokens, `${mode} ${radius} ${componentName} overrides`);
        assert.ok(
          (componentTokens.borderRadiusLG ?? Infinity) <= 12,
          `${mode} ${radius} ${componentName} borderRadiusLG <= 12`,
        );
        assert.equal(
          componentTokens.borderRadiusLG,
          expectedMenuPopupRadius,
          `${mode} ${radius} ${componentName} borderRadiusLG`,
        );
        assert.equal(
          componentTokens.borderRadiusSM,
          Math.max((componentTokens.borderRadiusLG ?? 0) - 4, 2),
          `${mode} ${radius} ${componentName} concentric borderRadiusSM`,
        );
        assert.equal(
          componentTokens.borderRadiusSM,
          expectedMenuItemRadius,
          `${mode} ${radius} ${componentName} expected borderRadiusSM`,
        );
      }
      assert.equal(
        config.components?.Menu?.itemBorderRadius,
        expectedMenuItemRadius,
        `${mode} ${radius} Menu concentric itemBorderRadius`,
      );
      assert.deepEqual(
        [token.controlHeightSM, token.controlHeight, token.controlHeightLG],
        Object.values(densityVars)
          .slice(0, 3)
          .map(levels => levels[densityIndex]),
        `${mode} ${density} control height tokens`,
      );
      assert.equal(token.motion, false);
      assert.deepEqual(
        [token.motionDurationFast, token.motionDurationMid, token.motionDurationSlow],
        ['0s', '0s', '0s'],
      );
    }
  }
}
assert.equal(resolveCuratedSkinAccent('warm-paper', 'light'), '#9a5222');
{
  const warmPaper = buildDesktopSkinVars('light', null, { ...DEFAULT_DESKTOP_PREFS, skin: 'warm-paper' });
  const warmAccent = warmPaper['--pd-accent-solid'] ?? '';
  assertContrast('#ffffff', warmAccent, 5.1, 'warm-paper curated accent vs white');
  assertContrast(warmAccent, warmPaper['--pd-shell-bg'] ?? '', 5.1, 'warm-paper curated accent vs shell');
  assertContrast(warmAccent, warmPaper['--pd-surface-bg'] ?? '', 5.1, 'warm-paper curated accent vs surface');
  assertContrast(warmAccent, warmPaper['--pd-elevated-bg'] ?? '', 5.1, 'warm-paper curated accent vs elevated');
}
assert.equal(resolveCuratedSkinAccent('pure-minimal', 'light'), '#2563eb');
assert.equal(resolveCuratedSkinAccent('deep-space', 'dark'), '#5b9bff');
assert.equal(resolveCuratedSkinAccent('translucent-frost', 'light'), '#0e7490');
assert.equal(resolveCuratedSkinAccent('translucent-frost', 'dark'), '#38bdf8');
for (const [mode, shell] of [['light', '#edf3f9'], ['dark', '#0d1117']] as const) {
  assert.equal(resolveDesktopSkinId(mode), 'translucent-frost');
  assert.equal(resolveDesktopSkinId(mode, DEFAULT_DESKTOP_PREFS.skin), 'translucent-frost');
  const defaultVars = buildDesktopSkinVars(mode);
  assert.equal(defaultVars['--pd-shell-bg'], shell);
  assert.deepEqual(defaultVars, buildDesktopSkinVars(mode, null, DEFAULT_DESKTOP_PREFS));
  const defaultConfig = buildDesktopAntdTheme(mode);
  assert.deepEqual(defaultConfig, buildDesktopAntdTheme(mode, null, DEFAULT_DESKTOP_PREFS));
  assert.equal(defaultConfig.token?.motion, undefined);
  assert.equal(theme.getDesignToken(defaultConfig).motion, true);

  const systemReducedConfig = buildDesktopAntdTheme(mode, null, DEFAULT_DESKTOP_PREFS, true);
  assert.equal(systemReducedConfig.token?.motion, false);
  assert.deepEqual(
    [
      systemReducedConfig.token?.motionDurationFast,
      systemReducedConfig.token?.motionDurationMid,
      systemReducedConfig.token?.motionDurationSlow,
    ],
    ['0s', '0s', '0s'],
  );
  const systemReducedToken = theme.getDesignToken(systemReducedConfig);
  assert.equal(systemReducedToken.motion, false);
  assert.deepEqual(
    [
      systemReducedToken.motionDurationFast,
      systemReducedToken.motionDurationMid,
      systemReducedToken.motionDurationSlow,
    ],
    ['0s', '0s', '0s'],
  );
}

const declarations = new Map<string, string>();
const attributes = new Map([['data-pd-desktop', '1']]);
const target = {
  style: {
    setProperty: (key: string, value: string) => declarations.set(key, value),
    getPropertyValue: (key: string) => declarations.get(key) ?? '',
    removeProperty: (key: string) => declarations.delete(key),
  },
  getAttribute: (name: string) => attributes.get(name) ?? null,
  setAttribute: (name: string, value: string) => attributes.set(name, value),
  removeAttribute: (name: string) => attributes.delete(name),
};
const { applyDesktopSkin, clearDesktopSkin } = require('./skinRuntime') as {
  applyDesktopSkin: (element: typeof target, prefs: DesktopAppearancePrefs) => void;
  clearDesktopSkin: (element: typeof target) => void;
};
const { setDashboardThemeColor } = require('../common/theme/AppThemeScope') as {
  setDashboardThemeColor: (color: string | null) => void;
};
const fakeLocation = { pathname: '/dashboard', search: '' };
const globals = { document: { documentElement: target }, window: { location: fakeLocation }, location: fakeLocation };
const originalGlobals = Object.keys(globals).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
const pink = new TinyColor({ r: 235, g: 47, b: 150 }).toHexString();

try {
  for (const [key, value] of Object.entries(globals)) {
    Object.defineProperty(globalThis, key, { configurable: true, value });
  }
  setDashboardThemeColor(pink);
  for (const mode of ['light', 'dark'] as const) {
    if (mode === 'dark') attributes.set('data-theme', 'dark');
    const organization = buildThemeVars(pink, mode);
    for (const [key, value] of Object.entries(organization)) declarations.set(key, value);
    for (const skin of ['pure-minimal', 'warm-paper', 'deep-space', 'translucent-frost'] as const) {
      const prefs = { ...DEFAULT_DESKTOP_PREFS, skin };
      const seed = resolveCuratedSkinAccent(resolveDesktopSkinId(mode, skin), mode);
      const skinVars = buildDesktopSkinVars(mode, seed, prefs);
      const providerVars = { ...buildThemeVars(seed, mode), ...skinVars };
      applyDesktopSkin(target, prefs);
      for (const [key, value] of Object.entries(providerVars)) assert.equal(declarations.get(key), value, key);
      const activeBg = new TinyColor(skinVars['--color-background-primary'] ?? '');
      assertContrast(skinVars['--pd-accent-text'] ?? '', activeBg, 4.5, `${skin} ${mode} active AI segment`);
      declarations.set('--color-background-disabled', organization['--color-background-disabled'] ?? '');
      applyDesktopSkin(target, prefs);
      assert.equal(declarations.get('--color-background-disabled'), skinVars['--pd-subtle-bg']);
    }
    attributes.delete('data-pd-desktop');
    clearDesktopSkin(target);
    assert.deepEqual(Object.fromEntries(declarations), organization, '退出后恢复原工作台主题和中性色');
    attributes.set('data-pd-desktop', '1');
  }
} finally {
  setDashboardThemeColor(null);
  for (const [key, original] of originalGlobals) {
    if (original) Object.defineProperty(globalThis, key, original);
    else Reflect.deleteProperty(globalThis, key);
  }
}
console.log('PASS CSS/Antd density and radius combinations, motion preference, and default compatibility');
