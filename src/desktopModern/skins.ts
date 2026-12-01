import { readability, TinyColor } from '@ctrl/tinycolor';
import type { ThemeMode } from 'src/common/theme';
import { buildThemeVars, mixWithTransparent, PLATFORM_PRIMARY } from 'src/common/theme/palette';

export type DesktopSkinId = 'pure-minimal' | 'deep-space';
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
  '--pd-scrollbar-thumb': overlay(15, 23, 42, 0.2),
  '--pd-scrollbar-thumb-hover': overlay(15, 23, 42, 0.32),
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
  '--pd-scrollbar-thumb': overlay(255, 255, 255, 0.19),
  '--pd-scrollbar-thumb-hover': overlay(255, 255, 255, 0.31),
};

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

const LEGACY_SURFACE_KEYS = {
  '--color-background-primary': '--pd-surface-bg',
  '--color-background-secondary': '--pd-shell-bg',
  '--color-background-card': '--pd-elevated-bg',
  '--color-background-hover': '--pd-hover-bg',
  '--color-border-primary': '--pd-border-subtle',
  '--color-border-secondary': '--pd-border-hairline',
  '--color-text-primary': '--pd-text-primary',
  '--color-text-secondary': '--pd-text-secondary',
  '--color-text-tertiary': '--pd-text-tertiary',
} as const satisfies Record<string, keyof typeof PURE_MINIMAL>;

type DesktopSkinVarKey =
  keyof typeof PURE_MINIMAL | (typeof ACCENT_VAR_KEYS)[number] | keyof typeof LEGACY_SURFACE_KEYS;

export const DESKTOP_SKIN_VAR_KEYS: readonly string[] = Object.freeze([
  ...Object.keys(PURE_MINIMAL),
  ...ACCENT_VAR_KEYS,
  ...Object.keys(LEGACY_SURFACE_KEYS),
]);

export function resolveDesktopSkinId(mode: ThemeMode): DesktopSkinId {
  return mode === 'dark' ? 'deep-space' : 'pure-minimal';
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
): DesktopSkinVars & Record<DesktopSkinVarKey, string> {
  const vars = mode === 'dark' ? DEEP_SPACE : PURE_MINIMAL;
  const palette = buildThemeVars(appSeed ?? PLATFORM_PRIMARY, mode);
  const primary = new TinyColor(palette['--color-primary']);
  const { r, g, b, a } = primary.toRgb();
  const soft = new TinyColor(palette['--color-primary-transparent-light']);
  const softHover = new TinyColor(palette['--color-primary-transparent']);
  const shell = new TinyColor(vars['--pd-shell-bg']);
  const surface = new TinyColor(vars['--pd-surface-bg']);
  const subtle = new TinyColor(vars['--pd-subtle-bg']);
  const hover = new TinyColor(vars['--pd-hover-bg']);
  const surfaces = [
    shell,
    surface,
    new TinyColor(vars['--pd-elevated-bg']),
    subtle.onBackground(shell),
    subtle.onBackground(surface),
    hover.onBackground(shell),
    hover.onBackground(surface),
  ];
  const accentBackgrounds = surfaces.flatMap(layer => [layer, soft.onBackground(layer), softHover.onBackground(layer)]);
  const endpoint = mode === 'dark' ? WHITE : BLACK;
  const solidAccent = accessibleSolidAccent(new TinyColor(palette['--color-primary-solid']));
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
  return { ...vars, ...accents, ...legacy } satisfies DesktopSkinVars;
}
