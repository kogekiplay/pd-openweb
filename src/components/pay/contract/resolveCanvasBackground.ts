const DEFAULT_CANVAS_BG = '#ffffff';
const TRANSPARENT_ALPHA_ZERO = /^rgba\(\s*0\s*,\s*0\s*,\s*0\s*,\s*0(?:\.0+)?\s*\)$/;

function isUsableCanvasColor(value: string | null | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  if (lower === 'transparent' || TRANSPARENT_ALPHA_ZERO.test(lower)) {
    return false;
  }
  // html2canvas 1.4.1 parseColor throws on CSS custom properties like var(--color-...)
  if (lower.includes('var(')) {
    return false;
  }
  return true;
}

export interface CanvasBgEnvironment {
  getComputedStyle?: ((el: Element) => { backgroundColor?: string; getPropertyValue: (prop: string) => string }) | undefined;
  documentElement?: Element | null | undefined;
}

/**
 * Resolve a concrete color string for html2canvas backgroundColor (avoiding CSS var()
 * which throws `Attempting to parse an unsupported color function "var"` in html2canvas 1.4.1).
 */
export function resolveCanvasBackgroundColor(
  element: Element | null | undefined,
  fallback: string = DEFAULT_CANVAS_BG,
  env?: CanvasBgEnvironment,
): string {
  const compute =
    env?.getComputedStyle ??
    (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function'
      ? window.getComputedStyle.bind(window)
      : undefined);

  if (compute) {
    try {
      const rootEl =
        env?.documentElement !== undefined
          ? env.documentElement
          : typeof document !== 'undefined'
            ? document.documentElement
            : null;
      if (rootEl) {
        const tokenValue = compute(rootEl).getPropertyValue('--color-background-primary');
        if (isUsableCanvasColor(tokenValue)) {
          return tokenValue.trim();
        }
      }

      if (element) {
        const elementBg = compute(element).backgroundColor;
        if (isUsableCanvasColor(elementBg)) {
          return elementBg.trim();
        }
      }
    } catch {
      // Fall through to concrete fallback color
    }
  }

  return isUsableCanvasColor(fallback) ? fallback.trim() : DEFAULT_CANVAS_BG;
}
