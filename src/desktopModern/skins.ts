import { readability, TinyColor } from '@ctrl/tinycolor';
import type { ThemeMode } from 'src/common/theme';
import { buildThemeVars, mixWithTransparent } from 'src/common/theme/palette';
import { DEFAULT_DESKTOP_PREFS, resolveEffectiveDesktopSkin } from './preferences';
import type { DesktopAppearancePrefs, DesktopSkinId, DesktopSkinPreference } from './preferences';

export type { DesktopSkinId } from './preferences';
export type DesktopSkinVars = Record<string, string>;

function solid(r: number, g: number, b: number) {
  return new TinyColor({ r, g, b }).toHexString();
}

function overlay(r: number, g: number, b: number, a: number) {
  return mixWithTransparent(new TinyColor({ r, g, b }), a);
}

const PURE_MINIMAL = {
  '--pd-shell-bg': solid(247, 248, 250),
  '--pd-surface-bg': solid(255, 255, 255),
  '--pd-subtle-bg': overlay(15, 23, 42, 0.04),
  '--pd-hover-bg': overlay(15, 23, 42, 0.065),
  '--pd-elevated-bg': solid(255, 255, 255),
  '--pd-border-hairline': overlay(15, 23, 42, 0.07),
  '--pd-border-subtle': overlay(15, 23, 42, 0.11),
  '--pd-border-strong': overlay(15, 23, 42, 0.18),
  '--pd-text-primary': solid(17, 24, 39),
  '--pd-text-secondary': solid(75, 85, 99),
  '--pd-text-tertiary': solid(95, 107, 122),
  '--pd-shadow-card': [
    `0 1px 2px ${overlay(15, 23, 42, 0.04)}`,
    `0 3px 8px ${overlay(15, 23, 42, 0.03)}`,
    `0 0 0 1px ${overlay(15, 23, 42, 0.07)}`,
  ].join(', '),
  '--pd-shadow-card-hover': [
    `0 2px 5px ${overlay(15, 23, 42, 0.06)}`,
    `0 8px 20px ${overlay(15, 23, 42, 0.07)}`,
    `0 0 0 1px ${overlay(15, 23, 42, 0.11)}`,
  ].join(', '),
  '--pd-shadow-float': [
    `0 4px 10px ${overlay(15, 23, 42, 0.08)}`,
    `0 16px 36px ${overlay(15, 23, 42, 0.12)}`,
    `0 0 0 1px ${overlay(15, 23, 42, 0.11)}`,
  ].join(', '),
  '--pd-inset-highlight': `inset 0 1px 0 ${overlay(255, 255, 255, 0.65)}`,
  '--pd-scrollbar-track': overlay(15, 23, 42, 0.045),
  '--pd-scrollbar-thumb': overlay(15, 23, 42, 0.32),
  '--pd-scrollbar-thumb-hover': overlay(15, 23, 42, 0.48),
};

const DEEP_SPACE: typeof PURE_MINIMAL = {
  '--pd-shell-bg': solid(11, 13, 17),
  '--pd-surface-bg': solid(17, 20, 26),
  '--pd-subtle-bg': solid(24, 28, 36),
  '--pd-hover-bg': solid(30, 36, 48),
  '--pd-elevated-bg': solid(31, 36, 47),
  '--pd-border-hairline': overlay(255, 255, 255, 0.08),
  '--pd-border-subtle': overlay(255, 255, 255, 0.12),
  '--pd-border-strong': overlay(255, 255, 255, 0.2),
  '--pd-text-primary': solid(238, 242, 247),
  '--pd-text-secondary': solid(163, 176, 194),
  '--pd-text-tertiary': solid(139, 152, 171),
  '--pd-shadow-card': [
    `inset 0 1px 0 ${overlay(255, 255, 255, 0.06)}`,
    `0 0 0 1px ${overlay(255, 255, 255, 0.08)}`,
    `0 4px 12px ${overlay(0, 0, 0, 0.24)}`,
  ].join(', '),
  '--pd-shadow-card-hover': [
    `inset 0 1px 0 ${overlay(255, 255, 255, 0.08)}`,
    `0 0 0 1px ${overlay(255, 255, 255, 0.12)}`,
    `0 8px 20px ${overlay(0, 0, 0, 0.36)}`,
  ].join(', '),
  '--pd-shadow-float': [
    `inset 0 1px 0 ${overlay(255, 255, 255, 0.08)}`,
    `0 0 0 1px ${overlay(255, 255, 255, 0.12)}`,
    `0 6px 12px ${overlay(0, 0, 0, 0.32)}`,
    `0 18px 40px ${overlay(0, 0, 0, 0.48)}`,
  ].join(', '),
  '--pd-inset-highlight': `inset 0 1px 0 ${overlay(255, 255, 255, 0.08)}`,
  '--pd-scrollbar-track': overlay(255, 255, 255, 0.055),
  '--pd-scrollbar-thumb': overlay(255, 255, 255, 0.3),
  '--pd-scrollbar-thumb-hover': overlay(255, 255, 255, 0.46),
};

const WARM_PAPER: typeof PURE_MINIMAL = {
  ...PURE_MINIMAL,
  '--pd-shell-bg': solid(245, 242, 236),
  '--pd-surface-bg': solid(252, 251, 248),
  '--pd-subtle-bg': overlay(45, 35, 24, 0.045),
  '--pd-hover-bg': overlay(45, 35, 24, 0.075),
  '--pd-elevated-bg': solid(255, 254, 251),
  '--pd-border-hairline': overlay(71, 48, 29, 0.09),
  '--pd-border-subtle': overlay(71, 48, 29, 0.14),
  '--pd-border-strong': overlay(71, 48, 29, 0.22),
  '--pd-text-primary': solid(47, 36, 27),
  '--pd-text-secondary': solid(89, 71, 56),
  '--pd-text-tertiary': solid(108, 88, 70),
  '--pd-shadow-card': [
    `0 1px 2px ${overlay(71, 48, 29, 0.06)}`,
    `0 4px 10px ${overlay(71, 48, 29, 0.04)}`,
    `0 0 0 1px ${overlay(71, 48, 29, 0.09)}`,
  ].join(', '),
  '--pd-shadow-card-hover': [
    `0 2px 5px ${overlay(71, 48, 29, 0.07)}`,
    `0 8px 20px ${overlay(71, 48, 29, 0.08)}`,
    `0 0 0 1px ${overlay(71, 48, 29, 0.14)}`,
  ].join(', '),
  '--pd-shadow-float': [
    `0 4px 10px ${overlay(71, 48, 29, 0.1)}`,
    `0 16px 36px ${overlay(71, 48, 29, 0.13)}`,
    `0 0 0 1px ${overlay(71, 48, 29, 0.14)}`,
  ].join(', '),
  '--pd-scrollbar-track': overlay(71, 48, 29, 0.055),
  '--pd-scrollbar-thumb': overlay(71, 48, 29, 0.34),
  '--pd-scrollbar-thumb-hover': overlay(71, 48, 29, 0.5),
};

const FROST = {
  light: {
    ...PURE_MINIMAL,
    '--pd-shell-bg': solid(237, 243, 249),
    '--pd-surface-bg': solid(249, 252, 255),
    '--pd-elevated-bg': solid(252, 253, 255),
    '--pd-text-tertiary': solid(90, 101, 116),
  },
  dark: {
    ...DEEP_SPACE,
    '--pd-shell-bg': solid(13, 17, 23),
    '--pd-surface-bg': solid(22, 29, 39),
    '--pd-subtle-bg': solid(27, 34, 45),
    '--pd-hover-bg': solid(32, 41, 55),
    '--pd-elevated-bg': solid(32, 40, 52),
    '--pd-text-tertiary': solid(146, 159, 177),
  },
};

const RADIUS = { sharp: [2, 3, 4, 6, 10], default: [4, 6, 8, 12, 16], rounded: [6, 10, 14, 18, 20] } as const;
const DENSITY = {
  compact: [22, 28, 36, 12, 28, 8, 32],
  default: [24, 32, 40, 16, 34, 12, 40],
  comfortable: [28, 36, 44, 20, 40, 16, 48],
} as const;

function appearanceVars({ radius, density }: DesktopAppearancePrefs) {
  const [xs, sm, md, lg, xl] = RADIUS[radius];
  const [controlSm, control, controlLg, padding, navigation, gap, row] = DENSITY[density];
  return {
    '--pd-radius-xs': `${xs}px`,
    '--pd-radius-sm': `${sm}px`,
    '--pd-radius-md': `${md}px`,
    '--pd-radius-lg': `${lg}px`,
    '--radius-xs': `${xs}px`,
    '--radius-sm': `${sm}px`,
    '--radius-md': `${md}px`,
    '--radius-lg': `${lg}px`,
    '--radius-xl': `${xl}px`,
    '--pd-control-height-sm': `${controlSm}px`,
    '--pd-control-height': `${control}px`,
    '--pd-control-height-lg': `${controlLg}px`,
    '--pd-card-padding': `${padding}px`,
    '--pd-nav-item-height': `${navigation}px`,
    '--pd-form-gap': `${gap}px`,
    '--pd-admin-row-height': `${row}px`,
  };
}

const WHITE = solid(255, 255, 255);
const BLACK = solid(0, 0, 0);
const DARK_INK = PURE_MINIMAL['--pd-text-primary'];
const TEXT_CONTRAST = 4.5;
const FOCUS_CONTRAST = 3;

const ACCENT_VAR_KEYS = [
  '--pd-accent',
  '--pd-accent-text',
  '--pd-accent-soft',
  '--pd-accent-soft-hover',
  '--pd-accent-solid',
  '--pd-accent-on-solid',
  '--pd-focus-ring',
  '--pd-glow-ambient',
] as const;

const EXTRA_SURFACE_KEYS = [
  '--pd-frost-surface',
  '--pd-frost-elevated',
  '--pd-frost-border',
  '--pd-input-border',
] as const;

function withShadowLevels(vars: typeof PURE_MINIMAL) {
  return {
    ...vars,
    '--pd-shadow-sm': vars['--pd-shadow-card'],
    '--pd-shadow-md': vars['--pd-shadow-card-hover'],
  };
}

type SurfaceVarKey = keyof ReturnType<typeof withShadowLevels>;
const LEGACY_SURFACE_KEYS = {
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
  '--color-background-input': '--pd-subtle-bg',
  '--color-background-tertiary': '--pd-subtle-bg',
  '--color-border-tertiary': '--pd-border-hairline',
  '--color-text-title': '--pd-text-primary',
  '--shadow-sm': '--pd-shadow-sm',
  '--shadow-md': '--pd-shadow-md',
  '--shadow-lg': '--pd-shadow-float',
  '--shadow-xl': '--pd-shadow-float',
} as const satisfies Record<string, SurfaceVarKey>;

type DesktopSkinVarKey =
  | SurfaceVarKey
  | (typeof ACCENT_VAR_KEYS)[number]
  | (typeof EXTRA_SURFACE_KEYS)[number]
  | keyof ReturnType<typeof appearanceVars>
  | keyof typeof LEGACY_SURFACE_KEYS;

export const DESKTOP_SKIN_VAR_KEYS: readonly string[] = Object.freeze([
  ...Object.keys(withShadowLevels(PURE_MINIMAL)),
  ...EXTRA_SURFACE_KEYS,
  ...Object.keys(appearanceVars(DEFAULT_DESKTOP_PREFS)),
  ...ACCENT_VAR_KEYS,
  ...Object.keys(LEGACY_SURFACE_KEYS),
]);

const CURATED_SKIN_ACCENTS = {
  'warm-paper': solid(154, 82, 34),
  'pure-minimal': solid(37, 99, 235),
  'deep-space': solid(91, 155, 255),
  'translucent-frost-light': solid(14, 116, 144),
  'translucent-frost-dark': solid(56, 189, 248),
} as const;

export function resolveDesktopSkinId(mode: ThemeMode, skinPref?: DesktopSkinPreference): DesktopSkinId {
  return resolveEffectiveDesktopSkin(mode, skinPref);
}

export function resolveCuratedSkinAccent(skinId: DesktopSkinId, mode: ThemeMode): string {
  if (skinId === 'translucent-frost') {
    return mode === 'dark'
      ? CURATED_SKIN_ACCENTS['translucent-frost-dark']
      : CURATED_SKIN_ACCENTS['translucent-frost-light'];
  }
  if (skinId === 'deep-space') return CURATED_SKIN_ACCENTS['deep-space'];
  if (skinId === 'pure-minimal') return CURATED_SKIN_ACCENTS['pure-minimal'];
  return CURATED_SKIN_ACCENTS['warm-paper'];
}

function skinSurfaces(mode: ThemeMode, skin: DesktopSkinId) {
  if (skin === 'translucent-frost') return FROST[mode];
  if (skin === 'warm-paper') return WARM_PAPER;
  return mode === 'dark' ? DEEP_SPACE : PURE_MINIMAL;
}

function accessibleAccent(color: TinyColor, endpoint: string, backgrounds: TinyColor[], minimum: number): string {
  // Mixing toward black or white preserves the hue while improving contrast on the skin's surfaces.
  for (let amount = 0; amount < 100; amount++) {
    const candidate = color.mix(endpoint, amount).toHexString();
    if (backgrounds.every(background => readability(candidate, background) >= minimum)) return candidate;
  }
  return endpoint;
}

function accessibleSolidAccent(color: TinyColor): { background: string; foreground: string } {
  // Try both foregrounds at each step to keep the shared solid accent as close as possible.
  for (let amount = 0; amount < 100; amount++) {
    const darker = color.mix(BLACK, amount).toHexString();
    if (readability(WHITE, darker) >= TEXT_CONTRAST) return { background: darker, foreground: WHITE };
    const lighter = color.mix(WHITE, amount).toHexString();
    if (readability(DARK_INK, lighter) >= TEXT_CONTRAST) return { background: lighter, foreground: DARK_INK };
  }
  return { background: BLACK, foreground: WHITE };
}

export function buildDesktopSkinVars(
  mode: ThemeMode,
  appSeed?: string | null,
  prefs: DesktopAppearancePrefs = DEFAULT_DESKTOP_PREFS,
): DesktopSkinVars & Record<DesktopSkinVarKey, string> {
  const skin = resolveEffectiveDesktopSkin(mode, prefs.skin);
  const vars = withShadowLevels(skinSurfaces(mode, skin));
  const curatedSeed = resolveCuratedSkinAccent(skin, mode);
  const effectiveSeed = appSeed && new TinyColor(appSeed).isValid ? appSeed : curatedSeed;
  const palette = buildThemeVars(effectiveSeed, mode);
  const primary = new TinyColor(palette['--color-primary']);
  const { r, g, b, a } = primary.toRgb();
  const soft = new TinyColor(palette['--color-primary-transparent-light']);
  const softHover = new TinyColor(palette['--color-primary-transparent']);
  const shell = new TinyColor(vars['--pd-shell-bg']);
  const surface = new TinyColor(vars['--pd-surface-bg']);
  const elevated = new TinyColor(vars['--pd-elevated-bg']);
  const subtle = new TinyColor(vars['--pd-subtle-bg']);
  const hover = new TinyColor(vars['--pd-hover-bg']);
  const frost = skin === 'translucent-frost';
  const frostSurface = frost ? mixWithTransparent(surface, 0.92) : surface.toHexString();
  const frostElevated = frost ? mixWithTransparent(elevated, 0.96) : elevated.toHexString();
  const input = subtle.onBackground(surface);
  const surfaces = [
    shell,
    surface,
    elevated,
    subtle.onBackground(shell),
    input,
    hover.onBackground(shell),
    hover.onBackground(surface),
  ];
  if (frost) {
    for (const glass of [new TinyColor(frostSurface), new TinyColor(frostElevated)]) {
      surfaces.push(glass.onBackground(shell), glass.onBackground(WHITE), glass.onBackground(BLACK));
    }
  }
  const accentBackgrounds = surfaces.flatMap(layer => [layer, soft.onBackground(layer), softHover.onBackground(layer)]);
  const endpoint = mode === 'dark' ? WHITE : BLACK;
  const solidAccent = accessibleSolidAccent(new TinyColor(palette['--color-primary-solid']));
  const extraSurfaces = {
    '--pd-frost-surface': frostSurface,
    '--pd-frost-elevated': frostElevated,
    '--pd-frost-border': frost ? vars['--pd-border-strong'] : vars['--pd-border-subtle'],
    '--pd-input-border': accessibleAccent(
      new TinyColor(vars['--pd-border-strong']).onBackground(input),
      endpoint,
      surfaces,
      FOCUS_CONTRAST,
    ),
  } satisfies Record<(typeof EXTRA_SURFACE_KEYS)[number], string>;
  const accents = {
    '--pd-accent': a === 1 ? primary.toHexString() : overlay(r, g, b, a),
    '--pd-accent-text': accessibleAccent(
      new TinyColor(palette['--color-primary-text']),
      endpoint,
      accentBackgrounds,
      TEXT_CONTRAST,
    ),
    '--pd-accent-soft': soft.toRgbString(),
    '--pd-accent-soft-hover': softHover.toRgbString(),
    '--pd-accent-solid': solidAccent.background,
    '--pd-accent-on-solid': solidAccent.foreground,
    '--pd-focus-ring': accessibleAccent(primary, endpoint, surfaces, FOCUS_CONTRAST),
    '--pd-glow-ambient': `radial-gradient(640px circle at 12% 0%, ${overlay(r, g, b, a * (mode === 'dark' ? 0.11 : 0.07))}, transparent 68%)`,
  } satisfies Record<(typeof ACCENT_VAR_KEYS)[number], string>;

  const legacy = Object.fromEntries(
    Object.entries(LEGACY_SURFACE_KEYS).map(([alias, key]) => [alias, vars[key]]),
  ) as Record<keyof typeof LEGACY_SURFACE_KEYS, string>;
  legacy['--color-background-input'] = input.toHexString();
  return { ...vars, ...extraSurfaces, ...appearanceVars(prefs), ...accents, ...legacy } satisfies DesktopSkinVars;
}
