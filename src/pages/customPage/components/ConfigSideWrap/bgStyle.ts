export type PageBgStyleValue = '' | 'shape' | 'image' | 'custom';

export interface PageBgConfigLike {
  bgStyleValue?: string | undefined;
  pageBgImage?: string | undefined;
  bgImageIndex?: number | string | undefined;
  fillType?: number | undefined;
}

export function getPageBgStyleValue(config?: PageBgConfigLike | null): PageBgStyleValue {
  if (!config) return '';
  if (typeof config.bgStyleValue === 'undefined') {
    return config.pageBgImage ? 'shape' : '';
  }
  if (config.bgStyleValue === 'shape' || config.bgStyleValue === 'image' || config.bgStyleValue === 'custom') {
    return config.bgStyleValue;
  }
  return '';
}

export function hasCustomPageBackground(
  config?: PageBgConfigLike | null,
  previewUrl?: string | undefined,
  imageUrl?: string | undefined,
): boolean {
  const bgStyleValue = getPageBgStyleValue(config);
  if (bgStyleValue === 'shape') return Boolean(config?.pageBgImage);
  if (bgStyleValue === 'image') return Boolean(config?.bgImageIndex);
  if (bgStyleValue === 'custom') return Boolean(previewUrl || imageUrl);
  return false;
}

export function getCustomBgBackgroundSize(bgStyleValue: PageBgStyleValue, fillType?: number): string {
  return bgStyleValue === 'custom' && fillType === 3 ? '100% 100%' : 'cover';
}
