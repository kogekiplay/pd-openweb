import { readability, TinyColor } from '@ctrl/tinycolor';

interface ChartModeOptions {
  pageStyleType?: string | undefined;
  isThumbnail?: boolean | undefined;
}

interface ChartThemeOptions {
  isDark: boolean;
  widgetBgColor?: string | undefined;
}

const DARK_SCHEME_QUERY = '(prefers-color-scheme: dark)';
const FONT_FAMILY =
  "'Inter', -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'PingFang SC', 'HarmonyOS Sans SC', 'Microsoft YaHei UI', sans-serif";

function hasDarkTheme(element: Element | null | undefined): boolean {
  return element?.getAttribute('data-theme') === 'dark';
}

export function isChartDarkMode(options?: ChartModeOptions): boolean {
  if (typeof document === 'undefined' || typeof window === 'undefined') return false;
  if (options?.pageStyleType === 'dark' && options.isThumbnail) return true;

  return (
    hasDarkTheme(document.documentElement) ||
    hasDarkTheme(document.body) ||
    window.themeMode === 'dark' ||
    (window.themeMode === 'system' && Boolean(window.matchMedia?.(DARK_SCHEME_QUERY)?.matches))
  );
}

function explicitBackground(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed && trimmed.toLowerCase() !== 'transparent' ? value : undefined;
}

export function resolveChartCanvasBackground({ widgetBgColor }: ChartThemeOptions): string {
  return explicitBackground(widgetBgColor) ?? 'transparent';
}

// Neutral sRGB defaults for Canvas when the document theme is unavailable or a thumbnail uses its own mode.
function neutral(level: number): string {
  return new TinyColor({ r: level, g: level, b: level }).toHexString();
}

function compositeColor(value: string, backdrop: TinyColor): TinyColor {
  const color = new TinyColor(value);
  return color.isValid ? color.onBackground(backdrop) : backdrop;
}

function readableText(color: string, background: TinyColor): string {
  if (new TinyColor(color).isValid && readability(color, background) >= 4.5) return color;
  return readability('white', background) >= 4.5 ? 'white' : 'black';
}

export function resolveChartThemeTokens(options: ChartThemeOptions) {
  const { isDark, widgetBgColor } = options;
  const root = typeof document === 'undefined' ? undefined : document.documentElement;
  const body = typeof document === 'undefined' ? undefined : document.body;
  const getStyle = (element: Element | null | undefined) =>
    element && typeof window !== 'undefined' ? window.getComputedStyle?.(element) : undefined;
  const rootStyle = getStyle(root);
  const bodyIsDark = hasDarkTheme(body);
  const rootIsDark = hasDarkTheme(root);
  const documentStyle = bodyIsDark && !rootIsDark ? getStyle(body) : rootStyle;
  const paletteStyle = isDark === (rootIsDark || bodyIsDark) ? documentStyle : undefined;
  const read = (keys: readonly string[], fallback: string) => {
    for (const key of keys) {
      const value = paletteStyle?.getPropertyValue(key).trim();
      if (value) return value;
    }
    return fallback;
  };

  const background = resolveChartCanvasBackground(options);
  const surface = read(['--pd-surface-bg', '--color-background-primary'], neutral(isDark ? 22 : 255));
  const canvasSurface = compositeColor(background, new TinyColor(surface));
  const elevated = read(['--pd-elevated-bg', '--color-background-card'], neutral(isDark ? 34 : 255));
  const tooltipBackground = explicitBackground(widgetBgColor) ?? elevated;
  const tooltipSurface = compositeColor(tooltipBackground, canvasSurface);
  const primary = read(['--color-text-primary'], neutral(isDark ? 230 : 21));
  const secondary = read(['--color-text-secondary'], neutral(isDark ? 179 : 93));
  const textPrimary = readableText(primary, canvasSurface);
  const textSecondary = readableText(secondary, canvasSurface);
  const gridLineColor = read(['--pd-border-hairline', '--color-border-secondary'], neutral(isDark ? 64 : 222));
  const subtleBackground = read(['--pd-subtle-bg', '--color-background-input'], neutral(isDark ? 52 : 240));
  const hoverBackground = read(['--pd-hover-bg', '--color-background-hover'], neutral(isDark ? 47 : 245));
  const fontFamily = rootStyle?.getPropertyValue('--pd-font-sans').trim() || FONT_FAMILY;
  const tooltipText = { color: readableText(primary, tooltipSurface), fontFamily };
  const tooltipDomStyles = {
    'g2-tooltip': {
      ...tooltipText,
      backgroundColor: tooltipBackground,
      border: `1px solid ${gridLineColor}`,
      borderRadius: read(['--radius-md'], 'var(--radius-md, 0)'),
      boxShadow: read(['--shadow-lg'], 'var(--shadow-lg, none)'),
      opacity: 1,
    },
    'g2-tooltip-title': { ...tooltipText },
    'g2-tooltip-list-item': { ...tooltipText },
  };

  return {
    background,
    surfaceColor: canvasSurface.toRgbString(),
    textPrimary,
    textSecondary,
    axisLabelColor: textSecondary,
    gridLineColor,
    legendTextColor: textSecondary,
    subtleBackground,
    hoverBackground,
    fontFamily,
    tooltipDomStyles,
    plotTheme: {
      background,
      styleSheet: {
        backgroundColor: background,
        fontFamily,
        axisLineBorderColor: gridLineColor,
        axisTickLineBorderColor: gridLineColor,
        axisTitleTextFillColor: textSecondary,
        axisLabelFillColor: textSecondary,
        axisGridBorderColor: gridLineColor,
        legendTitleTextFillColor: textSecondary,
        legendItemNameFillColor: textSecondary,
        legendPageNavigatorTextFillColor: textSecondary,
        sliderLabelTextFillColor: textSecondary,
        labelFillColor: textSecondary,
        annotationTextFillColor: textSecondary,
      },
    },
  };
}

export function resolveChartTooltipDomStyles(options: ChartThemeOptions) {
  return resolveChartThemeTokens(options).tooltipDomStyles;
}

const listeners = new Set<() => void>();
let stopWatching: (() => void) | undefined;

function watchChartTheme(): () => void {
  const browser = window;
  let active = true;
  let scheduled = false;
  let frame: number | undefined;
  const notify = () => {
    scheduled = false;
    frame = undefined;
    if (active) listeners.forEach(listener => listener());
  };
  const schedule = () => {
    if (!active || scheduled) return;
    scheduled = true;
    if (typeof browser.requestAnimationFrame === 'function') {
      frame = browser.requestAnimationFrame(notify);
    } else {
      queueMicrotask(notify);
    }
  };

  const observer = typeof MutationObserver === 'undefined' ? undefined : new MutationObserver(schedule);
  if (document.documentElement) {
    observer?.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'data-pd-skin', 'data-pd-desktop'],
    });
  }
  if (document.body) observer?.observe(document.body, { attributes: true, attributeFilter: ['data-theme'] });
  const media = browser.matchMedia?.(DARK_SCHEME_QUERY);
  media?.addEventListener?.('change', schedule);

  return () => {
    active = false;
    observer?.disconnect();
    media?.removeEventListener?.('change', schedule);
    if (frame !== undefined) browser.cancelAnimationFrame?.(frame);
  };
}

export function subscribeChartThemeChange(listener: () => void): () => void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return () => {};

  const subscription = () => listener();
  listeners.add(subscription);
  stopWatching ??= watchChartTheme();
  return () => {
    listeners.delete(subscription);
    if (listeners.size) return;
    stopWatching?.();
    stopWatching = undefined;
  };
}
